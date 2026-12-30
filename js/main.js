/**
 * 主入口文件 - 处理所有页面交互逻辑
 */

import { allTests, categoryConfig } from './data.js';
import { TestEngine, simulateDistribution, auditAllTests, auditReportToMarkdown } from './tests.js';
import { renderTestCards, renderTestIntro, renderQuestion, renderResult, renderEmptyState, renderHistoryPanel, getRecommendedTests } from './components.js';

// 暴露自检工具到 window，便于 Console 手工触发：
//   __quizAudit.auditAllTests()          // 跑完 19 个测试
//   __quizAudit.simulateDistribution('mbti-simple', 1000)
//   __quizAudit.report                   // 最近一次审计结果
//   __quizAudit.toMarkdown()             // 生成 Markdown
// 仅在本地开发环境暴露，生产环境（非 localhost）不挂载，避免被外部调用刷接口/泄漏数据
if (typeof window !== 'undefined' &&
    (location.hostname === 'localhost' ||
     location.hostname === '127.0.0.1' ||
     location.hostname === '0.0.0.0')) {
  window.__quizAudit = {
    allTests,
    report: null,
    simulateDistribution(testId, rounds = 1000) {
      const t = allTests.find(x => x.id === testId);
      if (!t) { console.warn('[QA-Audit] 未找到测试:', testId); return null; }
      const result = simulateDistribution(t, rounds);
      console.log(`[QA-Audit] ${testId} 分布：`, result.distribution);
      return result;
    },
    auditAllTests(rounds = 1000) {
      const report = auditAllTests(allTests, rounds);
      window.__quizAudit.report = report;
      return report;
    },
    toMarkdown() {
      const report = window.__quizAudit.report;
      if (!report) { console.warn('[QA-Audit] 请先运行 auditAllTests()'); return ''; }
      const md = auditReportToMarkdown(report);
      console.log(md);
      return md;
    },
    /**
     * 端到端冒烟：用 TestEngine 完整跑 19 个测试（每题选第二项），
     * 加 4 个深度验证（MBTI 反向应不同 / E-I 极性应正确 / 九型返回 9 种之一 / 前世返回 4 种之一）
     * 不依赖 DOM，纯逻辑层端到端。
     */
    runE2E() {
      const errors = [];
      const oldErr = console.error;
      console.error = function (...args) { errors.push(args.map(a => String(a)).join(' ')); oldErr.apply(console, args); };
      const onErr = e => errors.push('window.error: ' + e.message);
      window.addEventListener('error', onErr);

      const eng = new TestEngine();
      const t0 = Date.now();
      const perTest = [];

      allTests.forEach(test => {
        const start = Date.now();
        let ok = true, err = null, finalResult = null, allScores = null, match = null;
        try {
          eng.startTest(test);
          for (let qi = 0; qi < test.questions.length; qi++) {
            const q = test.questions[qi];
            eng.selectAnswer(qi, Math.min(1, q.options.length - 1));
          }
          if (!eng.isComplete()) { ok = false; err = 'incomplete'; }
          finalResult = eng.calculateResult();
          if (!finalResult || !finalResult.key) { ok = false; err = 'no result'; }
          else if (!finalResult.name || !finalResult.description) { ok = false; err = 'missing name/desc'; }
          allScores = eng.getAllScores();
          match = eng.getMatchPercent();
          if (typeof match !== 'number' || match < 45 || match > 98) { ok = false; err = 'bad match%: ' + match; }
        } catch (e) { ok = false; err = e.message; }
        perTest.push({
          id: test.id, name: test.name, ok, err,
          elapsedMs: Date.now() - start,
          resultKey: finalResult && finalResult.key,
          resultName: finalResult && finalResult.name,
          matchPercent: match,
          descLen: finalResult && finalResult.description ? finalResult.description.length : 0,
          profileLen: finalResult && finalResult.profile ? finalResult.profile.length : 0,
          allScoresLen: allScores ? allScores.length : 0
        });
      });

      // —— 深度验证 ——
      function runWith(test, picker) {
        eng.startTest(test);
        for (let qi = 0; qi < test.questions.length; qi++) eng.selectAnswer(qi, picker(qi, test.questions[qi]));
        return eng.calculateResult();
      }
      const findOptForKey = (q, key) => {
        let best = 0, bestVal = -Infinity;
        q.options.forEach((opt, idx) => {
          const s = (opt.scores && opt.scores[key]) || 0;
          if (s > bestVal) { bestVal = s; best = idx; }
        });
        return best;
      };
      const mbti = allTests.find(t => t.id === 'mbti-simple');
      const ei   = allTests.find(t => t.id === 'ei-person');
      const enn  = allTests.find(t => t.id === 'enneagram-simple');
      const past = allTests.find(t => t.id === 'past-life');
      const mbtiA = mbti ? runWith(mbti, () => 0) : null;
      const mbtiD = mbti ? runWith(mbti, (qi, q) => q.options.length - 1) : null;
      const eiE = ei ? runWith(ei, (qi, q) => findOptForKey(q, 'extrovert')) : null;
      const eiI = ei ? runWith(ei, (qi, q) => findOptForKey(q, 'introvert')) : null;
      const ennR = enn ? runWith(enn, () => 0) : null;
      const pastR = past ? runWith(past, () => 0) : null;

      window.removeEventListener('error', onErr);
      console.error = oldErr;

      const summary = {
        durationMs: Date.now() - t0,
        totalTests: perTest.length,
        okCount: perTest.filter(r => r.ok).length,
        failCount: perTest.filter(r => !r.ok).length,
        consoleErrors: errors,
        perTest,
        deep: {
          mbti: { allA: mbtiA && mbtiA.key, allLast: mbtiD && mbtiD.key, different: mbtiA && mbtiD ? mbtiA.key !== mbtiD.key : false },
          ei:   { extroSelected: eiE && eiE.key, introSelected: eiI && eiI.key, extroOk: eiE && eiE.key === 'extrovert', introOk: eiI && eiI.key === 'introvert' },
          enn:  { key: ennR && ennR.key, ok: !!(ennR && /^type[1-9]$/.test(ennR.key)) },
          past: { key: pastR && pastR.key, ok: !!(pastR && ['warrior','artist','healer','scholar'].includes(pastR.key)) }
        }
      };
      window.__quizAudit.e2e = summary;
      console.log(`[QA-Audit-E2E] ${summary.okCount}/${summary.totalTests} ok，控制台错误 ${errors.length} 条，耗时 ${summary.durationMs}ms`);
      return summary;
    }
  };
}
import { saveTestResult, getTestHistory, hasHistory, clearHistory } from './history.js';
import { ConfettiAnimation } from './confetti.js';
import { generateShareCard, downloadShareCard } from './share.js';
import { initWhimsy, burstStardust, playSound, showWhimsyToast, resetCombo } from './whimsy.js';
import { shouldShowPaywall, consumeFreeQuota, renderPaywall, renderPaywallModal, consumePointsForTest, renderPointsConfirm, renderInsufficientPoints } from './paywall.js';
import { initAuth, isLoggedIn, getAuthRevision, onAuthChange, setLocalPoints } from './auth.js';
import { initUserCenter } from './userCenter.js';
import { initAuthModal } from './authModal.js';
import { pointsApi, createOperationKey, retryNetwork } from './api.js';
import { createQuizAttemptLifecycle } from './quizAttemptLifecycle.js';
import { createQuizModal, repeatWindowMs, showQuestionError } from './quizModal.js';

// ===== 全局状态 =====
const engine = new TestEngine();
const attemptLifecycle = createQuizAttemptLifecycle();
const reviewedDrafts = new WeakMap();
const candidateIntroPath = '/candidate/tests/';
const scaleResearchPath = '/candidate/research/big-five/';
const careerResearchPath = '/candidate/research/career-interests/';
const logicResearchPath = '/candidate/research/logic-challenge/';
const memoryResearchPath = '/candidate/research/sequence-memory/';
const pairPlanResearchPath = '/candidate/research/pair-planning/';
const decisionChecklistResearchPath = '/candidate/research/decision-checklist/';
const candidateHost = location.hostname === '127.0.0.1' &&
  document.querySelector('meta[name="mindquiz-product-candidate"]')?.content === 'isolated-guest-v1';
const researchMarker = document.querySelector('meta[name="mindquiz-product-research"]')?.content;
const memoryRequested = candidateHost && location.pathname === memoryResearchPath && researchMarker === 'sequence-memory-v1';
const pairPlanRequested = candidateHost && location.pathname === pairPlanResearchPath && researchMarker === 'pair-planning-v1';
const decisionChecklistRequested = candidateHost && location.pathname === decisionChecklistResearchPath &&
  researchMarker === 'decision-checklist-v1';
const researchPath = candidateHost && (
  (location.pathname === scaleResearchPath && researchMarker === 'big-five-v1') ||
  (location.pathname === careerResearchPath && researchMarker === 'career-interests-v1') ||
  (location.pathname === logicResearchPath && researchMarker === 'logic-challenge-v1')
) ? location.pathname : null;
const candidateRequested = candidateHost && (
  location.pathname === '/candidate/' || location.pathname.startsWith(candidateIntroPath) ||
  researchPath !== null || memoryRequested || pairPlanRequested || decisionChecklistRequested
);
let product;
let currentCategory = 'all';
let currentSort = 'hot';
let currentTestData = null;

// ===== DOM 元素引用 =====
const testCardsGrid = document.getElementById('test-cards-grid');
const testModal = document.getElementById('test-modal');
const modalOverlay = document.getElementById('modal-overlay');
const modalContent = document.getElementById('modal-content');
const quizModal = createQuizModal(testModal, modalContent);
const { open: openModal, focusHeading: focusModalHeading } = quizModal;
const sortSelect = document.getElementById('sort-select');
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const mobileMenu = document.getElementById('mobile-menu');
const navLogo = document.getElementById('nav-logo');
const startRandomBtn = document.getElementById('start-random-test');
const scrollToTestsBtn = document.getElementById('scroll-to-tests');

// ===== 工具函数 =====

/**
 * 根据分类和排序筛选测试数据
 */
function getFilteredTests() {
  if (product) return product.content.listCandidateTests();
  let filtered = [...allTests];

  // 分类筛选
  if (currentCategory !== 'all') {
    filtered = filtered.filter(t => t.category === currentCategory);
  }

  // 排序
  switch (currentSort) {
    case 'hot':
      filtered.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
      break;
    case 'new':
      filtered.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
      break;
    case 'quick':
      filtered.sort((a, b) => (a.duration || 0) - (b.duration || 0));
      break;
  }

  return filtered;
}

/**
 * 刷新卡片网格
 */
function refreshCards() {
  const filtered = getFilteredTests();
  if (product) {
    product.view.renderCandidateCatalog(filtered, testCardsGrid);
  } else if (filtered.length === 0) {
    renderEmptyState(testCardsGrid);
  } else {
    renderTestCards(filtered, testCardsGrid);
  }
}

function cancelAttempt() {
  attemptLifecycle.cancel();
  engine.reset();
}

function isResearchTest(test) {
  return Boolean(product?.research && test === product.research.test);
}

function closeModal(force = false, returnToCatalog = true) {
  if (attemptLifecycle.current?.phase === 'answering' && !force) {
    showConfirmDialog();
    return;
  }

  product?.routes.endPreview();
  const clearingResearch = isResearchTest(currentTestData);
  const returnsFromHistory = product && modalContent.querySelector('.mq-history-reader');
  const returnsFromCandidateDetail = product && returnToCatalog && location.pathname.startsWith(candidateIntroPath);
  quizModal.close(() => {
    cancelAttempt();
    currentTestData = null;
    if (clearingResearch) {
      document.querySelector('.confirm-dialog')?.remove();
      modalContent.replaceChildren();
      modalContent.removeAttribute(product.research.attribute);
    }
    resetCombo();
  }, returnsFromHistory || returnsFromCandidateDetail ? () => {
    const heading = returnsFromHistory ? historyContainer.querySelector('h2') : document.querySelector('#tests-section h2');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus();
  } : undefined);
  if (product && returnToCatalog && product.routes.returnToCatalog() && clearingResearch) refreshHistory();
}

function forceCloseModal() {
  closeModal(true);
}

function draftExitNotice(attempt) {
  const changed = { changed: true, message: '无法确认本机进度与本页一致。本页未保存的选择会在退出后丢失。' };
  if (attempt?.draftInterrupted) return changed;
  const checking = pending => ({ pending, message: '正在核对本机进度…' });
  if (attempt?.draftExpiry) return checking(attempt.draftExpiry);
  if (attempt?.draftWrite && !attempt.draftEnabled) {
    return { message: '正在清除本机进度。请稍后再退出。' };
  }
  if (attempt?.draftClearFailed) {
    return { discard: true, message: '未能清除旧进度。可继续答题并重试清除。未保存的选择会在退出后丢失。' };
  }
  if (!attempt?.draftEnabled) {
    const previous = attempt?.draftCursor?.raw ? '如有已保存的进度，可在测试介绍页查看。' : '';
    return { message: '本次答题未保存的选择会在退出后丢失。' + previous };
  }
  if (attempt.draftWrite) return { message: '正在保存本机进度。请稍后再退出。' };
  const { draft, cleanup } = product.storage.readCandidateDraft(attempt.test, attempt.draftCursor.raw);
  if (cleanup) {
    // Continue and Escape stay available while the lock is checked. Never
    // renew the expired record from an edit made during that check.
    stopDraftSaving(attempt, '正在核对本机进度…');
    const input = modalContent.querySelector('[data-action="candidate-draft"]');
    if (input) input.disabled = true;
    attempt.draftExpiry = cleanup().then(result => {
      attempt.draftExpiry = null;
      attempt.draftClearFailed = Boolean(result.failed);
      if (!isCurrentAttempt(attempt) || attempt.phase !== 'answering') return changed;
      const current = modalContent.querySelector('[data-action="candidate-draft"]');
      if (current) current.disabled = false;
      if (result.failed) {
        attempt.draftNotice = '旧进度未能清除。本页已停止保存。';
        showDraftNotice(attempt.draftNotice, false, true);
        return draftExitNotice(attempt);
      }
      if (!result.expiredHere) {
        stopDraftSaving(attempt, '无法确认本机进度。本页已停止保存，仍可继续答题。');
        return changed;
      }
      attempt.draftCursor.raw = null;
      stopDraftSaving(attempt, '本机进度已过期。要保留当前选择，请重新勾选。');
      return { discard: true, message: '本机进度已过期。退出会丢失本次选择。可继续答题，再勾选保留进度。' };
    });
    return checking(attempt.draftExpiry);
  }
  return draft && draft.raw === attempt.draftCursor.raw
    ? { resumable: true, message: '已保存的本机进度若未改变，可以在测试介绍页继续。退出前会再次核对。' }
    : changed;
}

function showConfirmDialog() {
  if (document.querySelector('.confirm-dialog')) return;
  const previousFocus = document.activeElement;
  const attempt = attemptLifecycle.current;
  let notice = isResearchTest(currentTestData) ? { message: '退出会清除这次作答，下次需要重新开始。' } : draftExitNotice(attempt);
  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'quiz-exit-title');
  dialog.setAttribute('aria-describedby', 'quiz-exit-message');
  dialog.innerHTML = `
    <div class="confirm-overlay"></div>
    <div class="confirm-box">
      <h3 id="quiz-exit-title">确定要退出吗？</h3>
      <p id="quiz-exit-message" aria-live="polite"></p>
      <div class="confirm-actions">
        <button class="btn-secondary" data-confirm="cancel">继续答题</button>
        <button class="btn-primary" data-confirm="exit">确定退出</button>
      </div>
    </div>
  `;

  const stay = dialog.querySelector('[data-confirm="cancel"]');
  const exit = dialog.querySelector('[data-confirm="exit"]');
  function updateNotice() {
    dialog.querySelector('p').textContent = notice.message;
    exit.disabled = Boolean(notice.pending);
    if (notice.pending) {
      notice.pending.then(result => {
        if (!dialog.isConnected || !isCurrentAttempt(attempt)) return;
        notice = result;
        updateNotice();
      });
    } else if (notice.discard) {
      exit.textContent = '放弃并退出';
    } else if (notice.changed) {
      stopDraftSaving(attempt, '无法确认本机进度。本页已停止保存，仍可继续答题。');
      exit.textContent = '放弃并退出';
    }
  }
  updateNotice();
  document.body.appendChild(dialog);
  if (attempt?.draftWrite) {
    exit.disabled = true;
    Promise.resolve(attempt.draftWrite).then(() => {
      if (!dialog.isConnected || !isCurrentAttempt(attempt)) return;
      notice = draftExitNotice(attempt);
      updateNotice();
    });
  }
  stay.focus();
  let revisedAt;
  dialog.addEventListener('click', (event) => {
    const button = event.target.closest('[data-confirm]');
    const isBackdrop = event.target.classList.contains('confirm-overlay');
    if (!button && !isBackdrop) return;
    // Focus protects keyboard users. A double tap can still land on the
    // newly relabelled button. Require a separate pointer decision.
    if (button === exit && revisedAt !== undefined && event.detail > 0 &&
        event.timeStamp - revisedAt <= repeatWindowMs) {
      stay.focus();
      return;
    }
    // An open prompt is not a lease on the draft. Another tab may have
    // replaced or removed it before its storage event reaches this tab.
    if (button === exit && notice.resumable) {
      notice = draftExitNotice(attempt);
      if (!notice.resumable) {
        revisedAt = event.timeStamp;
        updateNotice();
        stay.focus();
        return;
      }
    }
    dialog.remove();
    if (button?.dataset.confirm === 'exit') forceCloseModal();
    else if (previousFocus?.disabled) {
      modalContent.querySelector('[data-candidate-draft-status]')?.focus({ preventScroll: true });
    } else previousFocus?.focus({ preventScroll: true });
  });
}

/**
 * 根据测试ID查找测试数据
 */
function findTestById(testId) {
  const research = product?.research;
  if (research && location.pathname === research.path && testId === research.test.id) {
    return research.test;
  }
  return product ? product.content.getCandidateTest(testId)
    : allTests.find(test => test.id === testId);
}

/**
 * 打开测试介绍页
 */
function openTestIntro(testId, updateRoute = true, message = '', previous = null) {
  if (candidateRequested && !product) return false;
  const test = findTestById(testId);
  if (!test) return false;
  cancelAttempt();
  currentTestData = test;
  if (product && previous) {
    const { report, target } = previous;
    const saved = previous.saved && product.storage.hasCandidateSummary(report);
    const attempt = attemptLifecycle.start({
      phase: 'complete', test, report, saved,
      authRevision: getAuthRevision(),
      reportNotice: previous.saved && !saved ? '本机摘要已有变化或暂时无法读取。完整报告只在当前页面保留。' : '',
    });
    product.reportPresentation.show(attempt, `[data-action="open-recommend"][data-test-id="${target}"]`);
    return true;
  }
  if (product) {
    const research = product.research;
    const openingResearch = isResearchTest(test);
    if (research) modalContent.toggleAttribute(research.attribute, openingResearch);
    if (openingResearch) {
      research.renderIntro(test, modalContent, { stageBar: product.view.stageBar });
    } else {
      const { draft, notice, cleanup } = product.storage.readCandidateDraft(test);
      const progress = draft ? { count: draft.answers.length, question: draft.index + 1 } : null;
      product.view.renderCandidateIntro(test, modalContent, { progress, notice: message || notice });
      if (cleanup) {
        const start = modalContent.querySelector('[data-action="start-test"]');
        const status = modalContent.querySelector('.mq-intro-main .mq-notice');
        start.disabled = true;
        cleanup().then(result => {
          // A later route or report owns a different set of controls.
          if (!modalContent.contains(start)) return;
          start.disabled = false;
          status.textContent = result.notice;
          if (result.retained) {
            // An explicit decision to continue without this invalid draft
            // must not get stuck re-opening the same introduction.
            reviewedDrafts.set(start, result.retained);
            start.textContent = '仅本次答题';
          }
        });
      }
      if (draft) {
        for (const button of modalContent.querySelectorAll('[data-action="resume-test"], [data-action="restart-test"]')) {
          reviewedDrafts.set(button, draft.raw);
        }
      }
      product.routes.attachReturn(testId, back => product.view.showReportReturn(modalContent, back));
      if (updateRoute) product.routes.pushIntro(testId);
    }
  } else {
    renderTestIntro(test, modalContent);
  }
  openModal();
  return true;
}

function startAnswering(draft = null) {
  if (!currentTestData || ['answering', 'submitting'].includes(attemptLifecycle.current?.phase)) return;
  const research = isResearchTest(currentTestData);
  let sessionOnly = false;
  if (product && !research && !draft) {
    const review = product.storage.readCandidateDraft(currentTestData);
    const start = modalContent.querySelector('[data-action="start-test"]');
    if (review.draft || (review.cleanup && reviewedDrafts.get(start) !== review.staleRaw)) {
      openTestIntro(currentTestData.id, false);
      return;
    }
    sessionOnly = Boolean(review.cleanup);
  }
  product?.routes.endPreview();
  const attempt = attemptLifecycle.start({
    id: createOperationKey(),
    phase: 'answering',
    test: currentTestData,
    authRevision: getAuthRevision(),
    draftEnabled: !research && Boolean(draft),
    draftCursor: { raw: draft?.raw ?? null },
    sessionOnly,
  });
  if (!product) playSound('success');
  engine.startTest(currentTestData);
  if (product && !research && draft) {
    draft.answers.forEach(({ questionIndex, optionIndex }) => engine.selectAnswer(questionIndex, optionIndex));
    engine.currentIndex = draft.index;
  }
  showCurrentQuestion();
}

function isCurrentAttempt(attempt) {
  return attemptLifecycle.isCurrent(attempt) && currentTestData === attempt.test &&
    getAuthRevision() === attempt.authRevision && !testModal.classList.contains('hidden') &&
    !testModal.classList.contains('modal-leave');
}

function showCurrentQuestion(message = '') {
  const attempt = attemptLifecycle.current;
  if (!isCurrentAttempt(attempt) || attempt.phase !== 'answering') return;
  attemptLifecycle.invalidateAdvance();
  const selected = engine.getSelectedOption(engine.currentIndex);
  if (product) {
    const research = isResearchTest(attempt.test) ? product.research : null;
    product.view.renderCandidateQuestion(currentTestData, engine.currentIndex, selected, modalContent, {
      answeredCount: engine.answers.length,
      error: message,
      draftEnabled: attempt.draftEnabled,
      showDraftControl: !research && !attempt.sessionOnly,
      notice: attempt.draftNotice,
      renderVisual: research?.renderVisual,
    });
    if (attempt.draftExpiry) modalContent.querySelector('[data-action="candidate-draft"]').disabled = true;
    if (attempt.draftWrite) modalContent.querySelector('.mq-draft')?.setAttribute('aria-busy', 'true');
    if (attempt.draftClearFailed) showDraftNotice(attempt.draftNotice, false, true);
  } else {
    renderQuestion(currentTestData, engine.currentIndex, selected, modalContent);
  }
  if (message && !product) {
    const notice = document.createElement('p');
    notice.className = 'quiz-validation';
    notice.setAttribute('role', 'status');
    notice.textContent = message;
    modalContent.appendChild(notice);
  }
  focusModalHeading();
}

function handleOptionSelect(optionIndex) {
  const attempt = attemptLifecycle.current;
  if (!isCurrentAttempt(attempt) || attempt.phase !== 'answering') return;
  const questionIndex = engine.currentIndex;
  if (product && engine.getSelectedOption(questionIndex) === optionIndex) return;
  if (!engine.selectAnswer(questionIndex, optionIndex)) return;

  modalContent.querySelectorAll('.option-btn').forEach((button, index) => {
    const selected = index === optionIndex;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  if (product) {
    const next = modalContent.querySelector('[data-action="next-question"]');
    if (next) next.disabled = false;
    const answered = modalContent.querySelector('[data-quiz-answered]');
    if (answered) answered.textContent = String(engine.answers.length);
    const progress = modalContent.querySelector('#candidate-progress');
    if (progress) progress.value = engine.answers.length;
    const error = modalContent.querySelector('#candidate-question-error');
    if (error) error.hidden = true;
    persistCandidateDraft(attempt);
    return;
  }
  playSound('click');

  attemptLifecycle.scheduleAdvance(attempt, 600, () => {
    if (!isCurrentAttempt(attempt) || engine.currentIndex !== questionIndex) return;
    advanceQuestion();
  });
}

function advanceQuestion() {
  const attempt = attemptLifecycle.current;
  if (!isCurrentAttempt(attempt) || attempt.phase !== 'answering') return;
  if (engine.getSelectedOption(engine.currentIndex) === null) {
    if (product) {
      showQuestionError(modalContent, '请先选择一个答案。');
    }
    return;
  }
  attemptLifecycle.invalidateAdvance();
  if (engine.goNext()) {
    if (product) persistCandidateDraft(attempt);
    else playSound('whoosh');
    showCurrentQuestion();
  } else {
    void showResult();
  }
}

function goBack() {
  const attempt = attemptLifecycle.current;
  if (!isCurrentAttempt(attempt) || attempt.phase !== 'answering') return;
  if (engine.goBack({ keepAnswer: Boolean(product) })) {
    if (product) persistCandidateDraft(attempt);
    showCurrentQuestion();
  }
}

/**
 * 渲染付费墙版本的结果页（未登录用户走这里）
 */
function renderPaywallVersion(result, recommended) {
  renderPaywall(modalContent, currentTestData, result, recommended);
  focusModalHeading();
  animateResult(false);
}

function renderFullResult(result, recommended) {
  renderResult(result, modalContent, recommended);
  focusModalHeading();
  animateResult(true);
}

function animateResult(fullReport) {
  const attempt = attemptLifecycle.current;
  const reportView = modalContent.firstElementChild;
  const stillViewing = () => isCurrentAttempt(attempt) && modalContent.firstElementChild === reportView;
  playSound('celebrate');
  setTimeout(() => {
    if (!stillViewing()) return;
    const emoji = modalContent.querySelector('.result-emoji');
    if (emoji) {
      emoji.classList.add('explode-in');
      const box = emoji.getBoundingClientRect();
      burstStardust(box.left + box.width / 2, box.top + box.height / 2, {
        count: 15, spread: 60, colors: ['#7c3aed', '#ec4899', '#fbbf24'],
      });
    }
  }, 100);
  if (!fullReport) return;

  setTimeout(() => {
    if (!stillViewing()) return;
    const canvas = modalContent.querySelector('#confetti-canvas');
    if (canvas) new ConfettiAnimation(canvas).start();
  }, 300);
  setTimeout(() => {
    if (stillViewing()) modalContent.querySelector('#recommend-section')?.classList.add('visible');
  }, 800);
}

function publishResult(attempt, result, recommended, locked = false) {
  if (!isCurrentAttempt(attempt) || attempt.phase !== 'submitting') return;
  attempt.phase = 'complete';
  attempt.result = result;
  attempt.recommended = recommended;
  if (locked) renderPaywallVersion(result, recommended);
  else renderFullResult(result, recommended);
  if (!attempt.historyWritten) {
    attempt.historyWritten = true;
    saveTestResult(attempt.test.id, result.key, result.emoji, result.name);
    refreshCards();
    refreshHistory();
  }
}

async function showResult() {
  const attempt = attemptLifecycle.current;
  if (!isCurrentAttempt(attempt) || attempt.phase !== 'answering') return;
  attemptLifecycle.invalidateAdvance();
  const research = isResearchTest(attempt.test);
  const result = research ? scoreResearchAttempt(attempt.test) : engine.calculateResult();
  if (!result) {
    const missing = engine.firstUnansweredIndex();
    if (missing !== -1) engine.currentIndex = missing;
    showCurrentQuestion('请完成所有题目后再查看结果。');
    return;
  }

  if (research) {
    attempt.phase = 'complete';
    engine.reset();
    product.research.renderReport(attempt.test, result, modalContent, { stageBar: product.view.stageBar });
    focusModalHeading();
    return;
  }

  attempt.phase = 'submitting';
  resetCombo();
  modalContent.innerHTML = `
    <div class="analyzing-overlay">
      <button class="close-btn" data-action="close-modal" aria-label="关闭"><i class="fas fa-times" aria-hidden="true"></i></button>
      <h2 class="analyzing-text" role="status">正在生成本次结果</h2>
    </div>
  `;
  focusModalHeading();
  try {
    await finishResult(attempt, result);
  } catch (error) {
    if (!isCurrentAttempt(attempt) || attempt.phase !== 'submitting') return;
    console.error('[showResult] 未能完成本次提交', error?.code ?? '');
    attempt.phase = 'answering';
    showCurrentQuestion('本次未能显示结果，可以重试。');
  }
}

function scoreResearchAttempt(test) {
  if (!engine.isComplete()) return null;
  const responses = engine.answers.map(({ questionIndex, optionIndex }) => ({
    questionId: test.questions[questionIndex].id,
    optionId: test.questions[questionIndex].options[optionIndex].id,
  }));
  return product.research.score(test, responses);
}

async function finishResult(attempt, result) {
  if (product) {
    publishCandidateReport(attempt, result);
    return;
  }
  const test = attempt.test;
  const stillViewing = () => isCurrentAttempt(attempt);
  await initAuth();
  if (!stillViewing()) return;
  const recommended = getRecommendedTests(test.id, test.category, allTests);

  if (isLoggedIn()) {
    let response = await consumePointsForTest(test.id, { maxCharge: 0 }, `${attempt.id}-free`);
    if (!stillViewing()) return;
    while (response.confirmationRequired) {
      const accepted = await new Promise(resolve => renderPointsConfirm({
        testName: test.name,
        points: response.points,
        required: response.required,
        onConfirm: () => resolve(true),
        onCancel: () => resolve(false),
      }));
      if (!stillViewing()) return;
      if (!accepted) {
        attempt.phase = 'answering';
        showCurrentQuestion();
        return;
      }
      response = await consumePointsForTest(test.id, {
        maxCharge: response.required,
        attemptId: `${attempt.id}-paid-${response.required}`,
      });
      if (!stillViewing()) return;
    }
    if (response.ok) {
      publishResult(attempt, result, recommended);
      if (response.charged > 0) {
        window.dispatchEvent(new CustomEvent('points-delta', {
          detail: { delta: -response.charged, points: response.points },
        }));
      } else if (response.firstFree) {
        showWhimsyToast('🎁 首次体验，免费查看完整结果', 2500);
      } else if (response.unlockedPermanent) {
        showWhimsyToast('🔓 已永久解锁，免费查看', 2500);
      }
      return;
    }
    if (response.insufficient) {
      publishResult(attempt, result, recommended, true);
      setTimeout(() => {
        if (!stillViewing()) return;
        renderInsufficientPoints({
          required: response.required,
          current: response.current,
          onGoEarn: () => {
            window.dispatchEvent(new CustomEvent('open-user-center', { detail: { tab: 'earn' } }));
          },
        });
      }, 300);
      return;
    }
    // Keep the existing result-display fallback when the points service is unavailable.
    console.error('[showResult] 积分消耗失败:', response.error);
    publishResult(attempt, result, recommended);
    return;
  }

  const locked = shouldShowPaywall(test.id);
  if (!locked) consumeFreeQuota(test.id);
  publishResult(attempt, result, recommended, locked);
}

async function persistCandidateDraft(attempt, announce = false) {
  if (!attempt.draftEnabled) return;
  const write = product.storage.writeCandidateDraft(attempt.test, engine, attempt.draftCursor);
  attempt.draftWrite = write;
  modalContent.querySelector('.mq-draft')?.setAttribute('aria-busy', 'true');
  // A visible receipt belongs to the previous answer until this write settles.
  const receipt = modalContent.querySelector('[data-candidate-draft-status]');
  if (receipt && receipt.textContent !== '正在保存本机进度…') receipt.textContent = '正在保存本机进度…';
  const saved = await write;
  // Changing an answer and opting out can share one lock and one promise.
  // Once saving is off, leave that promise for the removal's receipt.
  if (write !== attempt.draftWrite || !attempt.draftEnabled) return;
  attempt.draftWrite = null;
  if (!isCurrentAttempt(attempt) || attempt.phase !== 'answering') return;
  modalContent.querySelector('.mq-draft')?.removeAttribute('aria-busy');
  if (saved === true) {
    if (announce || modalContent.querySelector('[data-candidate-draft-status]')) {
      showDraftNotice('本机已保存进度。同一地址可续答 24 小时。');
    }
    return;
  }
  if (saved === 'busy') {
    stopDraftSaving(attempt, '本机进度正忙，未保存这次选择。请稍后重新勾选。');
    return;
  }
  stopDraftSaving(attempt, saved === 'changed'
    ? '本机进度已在别处更改。本页已停止保存，仍可继续答题。'
    : '无法确认最新进度。本页不能保存后续选择。请回到测试介绍页核对。');
}

function stopDraftSaving(attempt, message) {
  attempt.draftEnabled = false;
  attempt.draftNotice = message;
  const control = modalContent.querySelector('[data-action="candidate-draft"]');
  if (control) control.checked = false;
  showDraftNotice(attempt.draftNotice, !attempt.draftInterrupted);
}

function showDraftNotice(message, reveal = true, retryClear = false) {
  const control = modalContent.querySelector('[data-action="candidate-draft"]');
  if (!control) return;
  const label = control.closest('label');
  let status = modalContent.querySelector('[data-candidate-draft-status]');
  if (!status) {
    status = document.createElement('p');
    status.dataset.candidateDraftStatus = '';
    status.tabIndex = -1;
    status.className = 'mq-notice';
    status.setAttribute('role', 'status');
  }
  // A notice carried over from the preceding question can be below the help text.
  if (label.nextElementSibling !== status) label.after(status);
  status.textContent = message;
  label.parentElement.querySelector('[data-action="retry-draft-clear"]')?.remove();
  let retry;
  if (retryClear) {
    retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'mq-button';
    retry.dataset.action = 'retry-draft-clear';
    retry.textContent = '重试清除进度';
    status.after(retry);
  }
  // A late receipt must not pull a reader back from the question or an exit decision.
  if (!reveal || (document.activeElement !== control && document.activeElement !== status)) return;
  if (document.activeElement === status) {
    status.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    return;
  }
  const box = control.getBoundingClientRect();
  const bottom = (retry ?? status).getBoundingClientRect().bottom;
  if (box.top >= 0 && box.bottom <= innerHeight && bottom > innerHeight) {
    modalContent.scrollTop += Math.max(0, Math.min(box.top - 7, bottom - innerHeight + 7));
  }
}

async function setCandidateDraft(enabled, retry = false) {
  const attempt = attemptLifecycle.current;
  if (!isCurrentAttempt(attempt) || attempt.phase !== 'answering' || isResearchTest(attempt.test)) return;
  if (attempt.draftExpiry || attempt.sessionOnly) return;
  if (retry && (!attempt.draftClearFailed || attempt.draftEnabled)) return;
  attempt.draftInterrupted = false;
  attempt.draftClearFailed = false;
  attempt.draftEnabled = enabled;
  if (enabled) {
    attempt.draftNotice = '';
    showDraftNotice('正在保存本机进度…');
    await persistCandidateDraft(attempt, true);
  } else {
    // Retry the same reviewed bytes. Do not re-enable saving or read a
    // newer draft into this page's cursor just to retry its removal.
    attempt.draftNotice = '正在清除本机草稿…';
    showDraftNotice(attempt.draftNotice);
    const removal = product.storage.clearCandidateDraft(attempt.test, attempt.draftCursor);
    attempt.draftWrite = removal;
    modalContent.querySelector('.mq-draft')?.setAttribute('aria-busy', 'true');
    const cleared = await removal;
    if (!isCurrentAttempt(attempt) || attempt.draftWrite !== removal || attempt.draftEnabled) return;
    attempt.draftWrite = null;
    attempt.draftClearFailed = cleared === false || cleared === 'busy';
    attempt.draftNotice = cleared === true ? '已清除本机草稿，仅限当前地址。'
      : cleared === 'changed' ? '进度已在其他页面更改或清除。本页已停止保存。'
        : cleared === 'busy' ? '本机进度正忙，未能清除。本页已停止保存，请稍后重试。'
          : '旧进度未能清除。本页已停止保存。';
    if (attempt.phase !== 'answering') return;
    modalContent.querySelector('.mq-draft')?.removeAttribute('aria-busy');
    showDraftNotice(attempt.draftNotice, true, attempt.draftClearFailed);
  }
}

async function restartCandidate(target) {
  if (reviewedDrafts.has(target)) {
    // The reviewed draft can only be resumed or cleared once. Success and
    // conflict both replace this introduction with fresh controls.
    if (target.disabled) return;
    target.disabled = true;
    const resume = modalContent.querySelector('[data-action="resume-test"]');
    if (resume) resume.disabled = true;
    const cursor = { raw: reviewedDrafts.get(target) };
    const cleared = await product.storage.clearCandidateDraft(currentTestData, cursor);
    if (!modalContent.contains(target)) return;
    if (cleared !== true) {
      openTestIntro(currentTestData.id, false, cleared === 'changed'
        ? '本机进度已改变，请确认后再操作。' : '暂时无法清除进度。请稍后重试。');
      return;
    }
  }
  startAnswering();
}

async function publishCandidateReport(attempt, result) {
  const report = product.content.buildCandidateReport(attempt.test, result, engine.answers);
  if (!report) {
    attempt.phase = 'answering';
    showCurrentQuestion('这次结果无法生成，可以返回核对选择或重新开始。');
    return;
  }
  // A user may finish before the last removal has settled. Wait for
  // that decision without issuing another write or retrying implicitly.
  if (attempt.draftExpiry) await attempt.draftExpiry;
  let cleared = !attempt.draftClearFailed;
  if (attempt.draftEnabled) {
    cleared = await product.storage.clearCandidateDraft(attempt.test, attempt.draftCursor,
      () => isCurrentAttempt(attempt) && attempt.phase === 'submitting');
  } else if (attempt.draftWrite) cleared = await attempt.draftWrite;
  if (!isCurrentAttempt(attempt)) return;
  attempt.phase = 'complete';
  attempt.report = report;
  if (cleared === 'changed' || attempt.draftCursor.conflict) {
    // The competing operation could also have deleted the record.
    attempt.draftClearWarning = '本机进度与本页记录不一致。可回到这项测试的介绍页核对。';
  } else if (cleared === false || cleared === 'busy') {
    attempt.draftClearWarning = attempt.draftCursor.raw === null
      ? '无法确认本机进度。可回到这项测试的介绍页核对。'
      : '未能清除本机进度。请回到这项测试的介绍页核对，仍有进度时可选「清除进度并重答」。';
  } else if (!attempt.draftEnabled && attempt.draftCursor.raw !== null) {
    // An interrupted write leaves a snapshot behind unless another page
    // has removed it. A read alone never clears or renews a draft.
    const { draft, notice } = product.storage.readCandidateDraft(attempt.test);
    if (draft || notice) {
      attempt.draftClearWarning = '本页已停止保存。之前的进度可能仍在本机，和这份报告的选择不一定相同。可回到这项测试的介绍页核对。';
    }
  }
  product.reportPresentation.show(attempt);
}

async function handleCandidateCompleteAction(action, target) {
  const attempt = attemptLifecycle.current;
  if (!isCurrentAttempt(attempt) || attempt.phase !== 'complete' || !attempt.report) return;
  switch (action) {
    case 'candidate-copy-action':
      return product.reportPresentation.copyAction(attempt, target, isCurrentAttempt);
    case 'candidate-find-action':
      product.reportPresentation.goToActions(attempt, target.dataset.winnerKey);
      break;
    case 'candidate-report-jump':
      product.reportPresentation.jumpToWinner(attempt, target.dataset.winnerKey);
      break;
    case 'candidate-report-actions':
      product.reportPresentation.goToActions(attempt);
      break;
    case 'candidate-report-top':
      product.reportPresentation.goToTop(attempt);
      break;
    case 'candidate-save':
      if (!attempt.saved && !target.disabled) {
        const previous = product.storage.candidateSummarySnapshot(attempt.test.id);
        if (typeof previous === 'string' && !window.confirm('本机只保留这项测试最近一次保存的摘要。用本次结果替换上次摘要吗？')) {
          target.focus({ preventScroll: true });
          return;
        }
        target.disabled = true;
        const active = () => isCurrentAttempt(attempt) && attempt.phase === 'complete' &&
          attempt.screen === 'report' && !attempt.saved && modalContent.contains(target);
        const status = await product.storage.saveCandidateSummary(attempt.test, attempt.report, previous, active);
        if (!active()) return;
        attempt.saved = status === 'saved';
        attempt.reportNotice = {
          saved: attempt.report.winners.some(winner => winner.personalAction)
            ? '已保存结果摘要到本机历史。用同一浏览器和地址打开，可查看通用建议。'
            : '已保存结果摘要到本机历史。用同一浏览器和地址打开，可查看同版小行动。',
          ambiguous: '本机历史里有这项测试的多条摘要。为保留原记录，本次没有保存。',
          partial: '部分摘要无法识别。为保留原记录，本次没有保存。',
          full: '本机历史已满。现有记录都已保留，本次没有保存。',
          conflict: '本机摘要已有变化，本次没有保存。请核对后再保存。',
          busy: '其他页面正在更新摘要，请稍后再保存。',
        }[status] || '当前浏览器无法保存，仍可阅读和分享本次报告。';
        product.reportPresentation.show(attempt, '.mq-report-tools [role="status"]');
        refreshHistory();
      }
      break;
    default:
      if (action === 'candidate-share') {
        product.reportPresentation.remember(attempt);
        product.routes.previewShare(attempt.test.id, () => {
          if (!isCurrentAttempt(attempt) || attempt.screen !== 'share') return false;
          product.handleShareAction('candidate-share-back', null, attempt);
          return true;
        });
      }
      if (action === 'candidate-share-back' && product.routes.returnFromShare()) return;
      return product.handleShareAction(action, target, attempt);
  }
}

/**
 * 更新导航栏激活状态
 */
function updateNavActive(category) {
  // 桌面端导航
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.category === category);
  });
  // 移动端导航
  document.querySelectorAll('.mobile-nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.category === category);
  });
}

function openCandidateHistoryRecord(record, practices) {
  product.routes.endPreview();
  cancelAttempt();
  currentTestData = findTestById(record.testId);
  product.view.renderCandidateHistoryRecord(record, modalContent, practices);
  openModal();
}

/**
 * 刷新历史记录面板
 */
function refreshHistory() {
  if (product) {
    product.refreshHistory();
    return;
  }
  const historyContainer = document.getElementById('history-container');
  if (historyContainer && hasHistory()) {
    renderHistoryPanel(getTestHistory(), allTests, historyContainer);
  } else if (historyContainer) {
    historyContainer.innerHTML = '';
  }
}

// ===== 事件绑定 =====

// 1. 桌面端分类导航点击
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    currentCategory = link.dataset.category;
    updateNavActive(currentCategory);
    refreshCards();
    // 滚动到测试区域
    document.getElementById('tests-section').scrollIntoView({ behavior: 'smooth' });
  });
});

// 2. 移动端分类导航点击
document.querySelectorAll('.mobile-nav-link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    currentCategory = link.dataset.category;
    updateNavActive(currentCategory);
    refreshCards();
    // 收起移动端菜单
    mobileMenu.classList.add('hidden');
  });
});

// 3. 排序下拉框
if (sortSelect) {
  sortSelect.addEventListener('change', () => {
    currentSort = sortSelect.value;
    refreshCards();
  });
}

// 4. 移动端汉堡菜单
if (mobileMenuBtn) {
  mobileMenuBtn.addEventListener('click', () => {
    mobileMenu.classList.toggle('hidden');
  });
}

// 5. Logo点击 - 回到顶部
if (navLogo) {
  navLogo.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// 6. 随机开始测试
if (startRandomBtn) {
  startRandomBtn.addEventListener('click', () => {
    playSound('pop');
    const randomIndex = Math.floor(Math.random() * allTests.length);
    openTestIntro(allTests[randomIndex].id);
  });
}

// 7. 浏览全部测试
if (scrollToTestsBtn) {
  scrollToTestsBtn.addEventListener('click', () => {
    document.getElementById('tests-section').scrollIntoView({ behavior: 'smooth' });
  });
}

// 8. 模态框overlay点击关闭
if (modalOverlay) {
  modalOverlay.addEventListener('click', () => {
    closeModal();
  });
}

// 9. 测试卡片网格 - 事件委托
if (testCardsGrid) {
  testCardsGrid.addEventListener('click', (e) => {
    // 处理空状态"查看全部测试"按钮
    const viewAllBtn = e.target.closest('[data-action="view-all-tests"]');
    if (viewAllBtn) {
      currentCategory = 'all';
      updateNavActive('all');
      refreshCards();
      return;
    }

    // 查找最近的卡片或开始按钮
    const card = e.target.closest('.test-card');
    if (card) {
      const testId = card.dataset.testId;
      if (testId) {
        // Tapping a button does not always focus it in WebKit.
        if (product) card.focus({ preventScroll: true });
        openTestIntro(testId);
      }
    }
  });
}

// 10. 模态框内容 - 事件委托
if (modalContent) {
  modalContent.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target || !modalContent.contains(target)) return;
    // The second tap can land on an entirely different control after a logic stage redraws.
    if (e.detail > 1 && isResearchTest(currentTestData) && product.research.path === logicResearchPath) return;

    const action = target.dataset.action;
    if (product && action.startsWith('candidate-') && action !== 'candidate-draft') {
      void handleCandidateCompleteAction(action, target);
      return;
    }

    switch (action) {
      case 'close-modal':
        closeModal();
        break;

      case 'start-test':
        startAnswering();
        break;

      case 'select-option': {
        const index = target.dataset.optionIndex;
        // A repeated touch may land on an option after the question redraws on a short screen.
        const allowsRepeatedClick = product && !isResearchTest(attemptLifecycle.current?.test);
        if (index !== undefined && /^\d+$/.test(index) && (allowsRepeatedClick || e.detail <= 1)) {
          handleOptionSelect(Number(index));
        }
        break;
      }

      case 'go-back':
        if (e.detail <= 1) goBack();
        break;

      case 'next-question':
        if (product && e.detail <= 1) advanceQuestion();
        break;

      case 'candidate-draft':
        if (product) setCandidateDraft(target.checked);
        break;

      case 'retry-draft-clear': {
        if (target === document.activeElement) {
          // The retry disappears. Keep a second activation away from the
          // opt-in checkbox, including when the user presses Space twice.
          const receipt = modalContent.querySelector('[data-candidate-draft-status]');
          if (receipt) {
            receipt.tabIndex = -1;
            receipt.focus({ preventScroll: true });
          }
        }
        setCandidateDraft(false, true);
        break;
      }

      case 'resume-test': {
        if (!product || !currentTestData || isResearchTest(currentTestData)) break;
        const { draft, notice } = product.storage.readCandidateDraft(currentTestData);
        if (draft && draft.raw === reviewedDrafts.get(target)) startAnswering(draft);
        else openTestIntro(currentTestData.id, false, notice || '本机进度已改变，请核对后再继续。');
        break;
      }

      case 'restart-test':
        if (product) restartCandidate(target);
        break;

      case 'retry-test':
        startAnswering();
        break;

      case 'take-another':
        // 从所有测试中随机挑一个（不与当前相同）直接打开
        {
          const candidates = allTests.filter(t => t.id !== (currentTestData?.id));
          if (candidates.length > 0) {
            const next = candidates[Math.floor(Math.random() * candidates.length)];
            // 关闭当前 → 打开新测试
            const revision = getAuthRevision();
            closeModal();
            const view = quizModal.revision;
            setTimeout(() => {
              if (revision === getAuthRevision() && view === quizModal.revision) openTestIntro(next.id);
            }, 220);
          }
        }
        break;

      case 'go-home':
        forceCloseModal();
        break;

      case 'generate-share': {
        const attempt = attemptLifecycle.current;
        const result = attempt?.result;
        if (result && currentTestData && attempt.phase === 'complete') {
          const shareArea = document.getElementById('share-card-area');
          if (shareArea) {
            const canvas = generateShareCard(result, currentTestData.name);
            shareArea.innerHTML = '';
            shareArea.appendChild(canvas);
            const downloadBtn = document.createElement('button');
            downloadBtn.className = 'btn-primary';
            downloadBtn.style.cssText = 'margin-top: 1rem; padding: 0.6rem 1.5rem; border-radius: 0.75rem; font-size: 0.85rem; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem;';
            downloadBtn.innerHTML = '<i class="fas fa-download"></i> 保存图片';
            const sharedTestId = currentTestData.id;
            downloadBtn.addEventListener('click', async () => {
              downloadShareCard(canvas);
              if (!isLoggedIn()) {
                showWhimsyToast('登录后分享可获得积分 +5', 2200);
                return;
              }
              downloadBtn.disabled = true;
              const authRevision = getAuthRevision();
              const stillCurrent = () => getAuthRevision() === authRevision;
              const key = createOperationKey();
              try {
                const data = await retryNetwork(() => pointsApi.shareReward({
                  testId: sharedTestId, channel: 'image-download',
                }, key), stillCurrent);
                if (!stillCurrent()) return;
                setLocalPoints(data.points);
                window.dispatchEvent(new CustomEvent('points-delta', {
                  detail: { delta: data.delta, points: data.points }
                }));
              } catch (e) {
                if (stillCurrent() && e.code === 'SHARE_LIMIT_REACHED') {
                  showWhimsyToast('今日分享积分已领完，明天再来', 2200);
                }
              } finally {
                downloadBtn.disabled = false;
              }
            });
            shareArea.appendChild(downloadBtn);
          }
        }
        break;
      }

      case 'open-recommend': {
        const testId = target.dataset.testId;
        if (testId) {
          product?.reportPresentation.remember(attemptLifecycle.current);
          product?.routes.previewIntro(attemptLifecycle.current, testId);
          openTestIntro(testId);
        }
        break;
      }

      case 'unlock-test': {
        const attempt = attemptLifecycle.current;
        if (attempt?.phase === 'complete' && isCurrentAttempt(attempt)) {
          renderPaywallModal(attempt.test, () => {
            if (!isCurrentAttempt(attempt)) return;
            if (isLoggedIn()) {
              attempt.phase = 'answering';
              void showResult();
            } else if (!shouldShowPaywall(attempt.test.id)) {
              renderFullResult(attempt.result, attempt.recommended);
              refreshCards();
            }
          });
        }
        break;
      }
    }
  });
}

// 11. 历史记录面板 - 事件委托
const historyContainer = document.getElementById('history-container');
if (historyContainer && !candidateRequested) {
  historyContainer.addEventListener('click', (e) => {
    // 清除历史记录
    const clearBtn = e.target.closest('[data-action="clear-history"]');
    if (clearBtn) {
      clearHistory();
      refreshHistory();
      refreshCards();
      return;
    }

    // 点击历史记录项 - 打开对应测试
    const historyItem = e.target.closest('.history-item');
    if (historyItem) {
      const testId = historyItem.dataset.testId;
      if (testId) {
        openTestIntro(testId);
      }
    }
  });
}

// 12. 页脚分类链接点击
document.querySelectorAll('.footer-cat-link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    currentCategory = link.dataset.category;
    updateNavActive(currentCategory);
    refreshCards();
    document.getElementById('tests-section').scrollIntoView({ behavior: 'smooth' });
  });
});

// ===== 骨架屏 =====

/**
 * 显示骨架屏占位卡片
 */
function showSkeletonCards() {
  if (!testCardsGrid) return;
  const skeletonCount = 8;
  let html = '';
  for (let i = 0; i < skeletonCount; i++) {
    html += `
      <div class="skeleton-card">
        <div class="skeleton-icon"></div>
        <div class="skeleton-body">
          <div class="skeleton-line short"></div>
          <div class="skeleton-line medium"></div>
          <div class="skeleton-line long"></div>
          <div class="skeleton-line medium"></div>
        </div>
        <div class="skeleton-footer">
          <div class="skeleton-line short" style="margin-bottom: 0;"></div>
          <div class="skeleton-btn"></div>
        </div>
      </div>
    `;
  }
  testCardsGrid.innerHTML = html;
}

// ===== Hero 浮动 emoji =====
function initHeroEmojis() {
  const container = document.getElementById('hero-emojis');
  if (!container) return;

  const emojis = ['🦊', '🧠', '💕', '🎨', '🦋', '🐬', '🔮', '✨', '🌟', '🎭'];
  const animations = ['emoji-float-1', 'emoji-float-2', 'emoji-float-3'];

  emojis.forEach((emoji, i) => {
    const el = document.createElement('span');
    el.className = 'hero-emoji-float';
    el.textContent = emoji;

    // 随机分配位置（右半区域）
    const top = 10 + Math.random() * 75;
    const right = 5 + Math.random() * 40;
    const size = 1.5 + Math.random() * 1.5;
    const opacity = 0.3 + Math.random() * 0.5;
    const anim = animations[i % animations.length];
    const duration = 3 + Math.random() * 3;
    const delay = Math.random() * 3;

    el.style.cssText = `
      top: ${top}%;
      right: ${right}%;
      font-size: ${size}rem;
      opacity: ${opacity};
      animation: ${anim} ${duration}s ease-in-out ${delay}s infinite;
    `;

    container.appendChild(el);
  });
}

// ===== 统计数字滚动动画 =====

/**
 * 数字滚动动画
 * @param {HTMLElement} element - 目标元素
 * @param {number} target - 目标数值
 * @param {number} duration - 动画持续时间（ms）
 */
function animateCounter(element, target, duration = 1500) {
  const suffix = element.dataset.suffix || '';
  const startTime = performance.now();

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easedProgress = easeOut(progress);
    const currentValue = Math.round(easedProgress * target);

    element.textContent = currentValue + suffix;

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

/**
 * 介绍页参与人数滚动动画（格式化为"X万"）
 */

/**
 * 初始化统计数字滚动动画（Intersection Observer）
 */
function initStatsAnimation() {
  const statsSection = document.getElementById('stats-section');
  if (!statsSection) return;

  let hasAnimated = false;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !hasAnimated) {
        hasAnimated = true;

        const statNumbers = statsSection.querySelectorAll('.stat-number');
        statNumbers.forEach(el => {
          const target = parseInt(el.dataset.target, 10);
          if (!isNaN(target) && target > 0) {
            animateCounter(el, target, 1500);
          }
        });

        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  observer.observe(statsSection);
}

// ===== 回到顶部按钮 =====
function initBackToTop() {
  const backToTopBtn = document.getElementById('back-to-top');
  if (!backToTopBtn) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 300) {
      backToTopBtn.classList.add('visible');
    } else {
      backToTopBtn.classList.remove('visible');
    }
  }, { passive: true });

  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ===== 键盘快捷键 =====
function initKeyboardShortcuts() {
  const keys = ['1', '2', '3', '4', '5'];
  document.addEventListener('keydown', (event) => {
    // Browser shortcuts and IME candidate selection must not modify saved answers.
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
        event.ctrlKey || event.altKey || event.metaKey) return;
    if (testModal.classList.contains('hidden') || testModal.classList.contains('modal-leave')) return;
    // A held Enter may auto-activate a newly focused confirmation or a
    // download button that was re-enabled while the key was still down.
    // A disclosure can also be retracted by a storage event. Require a
    // fresh press before revealing the updated local result.
    if (event.repeat && event.key === 'Enter' &&
        event.target?.closest?.('.confirm-dialog button, button[data-action], #modal-content button[aria-expanded], details > summary')) {
      event.preventDefault();
      return;
    }
    const dialog = document.querySelector('.points-confirm-modal, .points-insufficient-modal, .paywall-modal, .confirm-dialog');
    if (event.key === 'Tab' && (!dialog || dialog.classList.contains('confirm-dialog'))) {
      const scope = dialog ?? modalContent;
      const controls = 'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),details > summary';
      const focusable = [...scope.querySelectorAll(controls)]
        .filter(element => element.getClientRects().length && !element.closest('details:not([open]) > :not(summary)'));
      const first = focusable[0];
      const last = focusable.at(-1);
      const active = document.activeElement;
      // Revoking a history entry can leave focus on a status heading
      // after the only control. Wrap at either edge, even from tabindex=-1.
      const boundary = event.shiftKey ? first : last;
      const direction = event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
      const hasNext = boundary && scope.contains(active) &&
        (active.compareDocumentPosition(boundary) & direction);
      if (boundary && !hasNext) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }

    if (dialog) {
      // The initial Escape can open this prompt. A repeat from that same
      // press is not a decision to return to the question.
      if (product && event.key === 'Escape' && event.repeat && dialog.classList.contains('confirm-dialog')) {
        event.preventDefault();
        return;
      }
      if (event.key === 'Escape') dialog.querySelector('[data-act="cancel"], [data-confirm="cancel"]')?.click();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (event.repeat) return;
      // Dismiss only the preview. Its own return control restores the report and focus.
      const back = product && modalContent.querySelector('[data-action="candidate-share-back"], [data-report-return]');
      if (back) back.click();
      else closeModal();
      return;
    }
    const attempt = attemptLifecycle.current;
    if (!isCurrentAttempt(attempt) || attempt.phase !== 'answering') return;
    if (event.target?.isContentEditable || event.target?.closest?.('textarea,select,input:not([type="checkbox"])')) return;
    const optionKeys = keys.slice(0, product ? attempt.test.questions[engine.currentIndex].options.length : 4);
    if (event.repeat && (event.key === 'Enter' || event.key === ' ' || optionKeys.includes(event.key) ||
        event.key === 'Backspace' || event.key === 'ArrowLeft')) {
      event.preventDefault();
      return;
    }
    if (optionKeys.includes(event.key)) {
      event.preventDefault();
      handleOptionSelect(optionKeys.indexOf(event.key));
    } else if (event.key === 'Backspace' || event.key === 'ArrowLeft') {
      event.preventDefault();
      goBack();
    }
  });
}

function showMissingCandidateIntro() {
  cancelAttempt();
  currentTestData = null;
  modalContent.innerHTML = '<div class="mq-shell mq-stage"><h2 data-quiz-heading>没有找到这个测试</h2><p>请返回目录选择已开放的体验。</p><button class="mq-button" data-action="close-modal">返回目录</button></div>';
  openModal();
}

// ===== 页面初始化 =====
function init() {
  if (product) {
    product.view.activateCandidateView();
    refreshCards();
    if (!researchPath) refreshHistory();
    window.addEventListener('storage', event => {
      const attempt = attemptLifecycle.current;
      if (!attempt?.draftEnabled || attempt.phase !== 'answering' || attempt.draftWrite ||
          !isCurrentAttempt(attempt) || !product.storage.candidateDraftChanged(event, attempt.test, attempt.draftCursor)) return;
      attempt.draftInterrupted = true;
      stopDraftSaving(attempt, '无法核对本机进度。本页已停止保存。');
      // Keep the open prompt's second-decision guard. Its first Exit still
      // rechecks the draft and returns focus to Continue before any discard.
      const message = document.getElementById('quiz-exit-message');
      if (message) message.textContent = draftExitNotice(attempt).message;
    });
    initKeyboardShortcuts();
    const research = product.research;
    product.routes.mount({
      beforeNavigation() { document.querySelector('.confirm-dialog')?.remove(); },
      openIntro: openTestIntro,
      showMissing: showMissingCandidateIntro,
      showCatalog() {
        if (!testModal.classList.contains('hidden') && !testModal.classList.contains('modal-leave')) closeModal(true, false);
      },
      research: research && {
        path: research.path,
        testId: research.test.id,
        onHide() {
          if (isResearchTest(currentTestData)) closeModal(true, false);
        },
      },
    });
    return;
  }

  // 先显示骨架屏
  showSkeletonCards();

  // 切换账号时移除上一个会话的报告和提示。
  let authRevision = getAuthRevision();
  onAuthChange(() => {
    const currentRevision = getAuthRevision();
    if (authRevision !== currentRevision) {
      document.querySelectorAll('.whimsy-toast').forEach((toast) => toast.remove());
    }
    if (authRevision !== currentRevision && currentTestData) {
      quizModal.hideImmediately(() => {
        document.querySelector('.points-confirm-modal [data-act="cancel"]')?.click();
        document.querySelectorAll('.confirm-dialog, .points-confirm-modal, .points-insufficient-modal, .paywall-modal')
          .forEach((dialog) => dialog.remove());
      });
      cancelAttempt();
      currentTestData = null;
    }
    authRevision = currentRevision;
    refreshCards();
    refreshHistory();
  });
  initAuth();

  // 短暂延迟后渲染真实卡片（模拟加载效果）
  setTimeout(() => {
    refreshCards();
    refreshHistory();
  }, 600);

  initHeroEmojis();

  // ✨ 初始化愉悦体验系统
  initWhimsy();

  // 💎 初始化个人中心（积分徽章 + 抽屉 + 飘字）
  initUserCenter();

  // 🔐 初始化登录/注册弹窗
  initAuthModal();

  // 计算并设置统计数据的目标值
  const statTests = document.getElementById('stat-tests');
  const statCategories = document.getElementById('stat-categories');
  const statQuestions = document.getElementById('stat-questions');
  const statResults = document.getElementById('stat-results');

  if (statTests) {
    statTests.dataset.target = allTests.length;
    statTests.textContent = '0';
  }
  if (statCategories) {
    // data-target 已在 HTML 中设置为 5
    statCategories.textContent = '0';
  }
  if (statQuestions) {
    const totalQ = allTests.reduce((sum, t) => sum + (t.questionCount || 0), 0);
    statQuestions.dataset.target = totalQ;
    statQuestions.textContent = '0';
  }
  if (statResults) {
    const totalR = allTests.reduce((sum, t) => sum + (t.results ? Object.keys(t.results).length : 0), 0);
    statResults.dataset.target = totalR;
    statResults.textContent = '0';
  }

  // 初始化统计数字滚动动画
  initStatsAnimation();

  // 初始化回到顶部按钮
  initBackToTop();

  // 初始化键盘快捷键
  initKeyboardShortcuts();
}

function loadCandidateResearch() {
  if (researchPath === scaleResearchPath || researchPath === careerResearchPath) {
    const bank = researchPath === careerResearchPath
      ? import('./productCareerInterests.js').then(({ interestTest }) => interestTest)
      : import('./productBigFive.js').then(({ bigFiveTest }) => bigFiveTest);
    return Promise.all([
      bank, import('./productScale.js'), import('./productScaleView.js'),
    ]).then(([test, { scoreScale }, { renderScaleIntro, renderScaleReport }]) => ({
      path: researchPath, attribute: 'data-scale-research', test,
      score: scoreScale, renderIntro: renderScaleIntro, renderReport: renderScaleReport,
    }));
  }
  if (researchPath === logicResearchPath) {
    return Promise.all([
      import('./productLogic.js'), import('./productCorrectness.js'), import('./productLogicView.js'),
    ]).then(([{ logicTest }, { scoreCorrectness }, { renderLogicIntro, renderLogicReport, renderLogicVisual }]) => ({
      path: logicResearchPath, attribute: 'data-logic-research', test: logicTest,
      score: scoreCorrectness, renderIntro: renderLogicIntro, renderReport: renderLogicReport,
      renderVisual: renderLogicVisual,
    }));
  }
  return null;
}

function showCandidateLoadFailure() {
  const recovery = document.createElement('main');
  recovery.className = 'mq-shell mq-candidate-failure';
  recovery.innerHTML = `
    <div role="alert">
      <h1 tabindex="-1">候选体验未能加载</h1>
      <p>可以刷新重试，或确认本地候选服务正在运行。</p>
    </div>
    <div class="mq-actions">
      <button type="button" class="mq-button mq-primary">刷新页面</button>
      ${location.pathname === '/candidate/' ? '' : '<a class="mq-button" href="/candidate/">返回测试目录</a>'}
    </div>`;
  recovery.querySelector('button').addEventListener('click', () => location.reload());
  document.body.style.overflow = '';
  document.body.classList.add('mq-product');
  document.body.replaceChildren(recovery);
  recovery.querySelector('h1').focus();
}

function mountStandaloneCandidate(controller) {
  Promise.all([controller, import('./productView.js')])
    .then(([mount, { stageBar }]) => mount({ stageBar }))
    .catch(showCandidateLoadFailure);
}

if (decisionChecklistRequested) {
  mountStandaloneCandidate(
    import('./productDecisionChecklist.js').then(({ mountDecisionChecklist }) => mountDecisionChecklist),
  );
} else if (pairPlanRequested) {
  mountStandaloneCandidate(
    import('./productPairPlanController.js').then(({ mountPairPlanning }) => mountPairPlanning),
  );
} else if (memoryRequested) {
  mountStandaloneCandidate(
    import('./productMemoryController.js').then(({ mountMemoryPractice }) => mountMemoryPractice),
  );
} else if (candidateRequested) {
  Promise.all([
    import('./productContent.js'), import('./productView.js'),
    import('./productShareActions.js'), import('./productStorage.js'),
    import('./productRoutes.js'), import('./productHistory.js'), import('./productReportPresentation.js'),
    loadCandidateResearch(),
  ]).then(([content, view, { createCandidateShareActions }, storage, { createCandidateRoutes },
    { mountCandidateHistory }, { createCandidateReportPresentation }, research]) => {
    const candidateHistory = mountCandidateHistory(historyContainer, openCandidateHistoryRecord, attemptLifecycle, modalContent, openTestIntro);
    const reportPresentation = createCandidateReportPresentation(modalContent, focusModalHeading, candidateHistory.revealLookup);
    product = {
      content, view, storage, research, reportPresentation,
      handleShareAction: createCandidateShareActions(modalContent, {
        isCurrentAttempt, focusHeading: focusModalHeading, renderReport: reportPresentation.show,
      }),
      routes: createCandidateRoutes(candidateIntroPath),
      refreshHistory: candidateHistory.refresh,
    };
    init();
  }).catch(showCandidateLoadFailure);
} else {
  init();
}
