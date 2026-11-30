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
import { initWhimsy, burstStardust, playSound, getEncouragement, showWhimsyToast, animateMatchPercent, triggerCombo, resetCombo } from './whimsy.js';
import { shouldShowPaywall, consumeFreeQuota, renderPaywall, renderPaywallModal, consumePointsForTest, renderPointsConfirm, renderInsufficientPoints } from './paywall.js';
import { initAuth, isLoggedIn, getAuthRevision, onAuthChange, setLocalPoints } from './auth.js';
import { initUserCenter } from './userCenter.js';
import { initAuthModal } from './authModal.js';
import { pointsApi, createOperationKey, retryNetwork } from './api.js';

// ===== 全局状态 =====
const engine = new TestEngine();
let currentCategory = 'all';
let currentSort = 'hot';
let currentTestData = null;
let currentAttempt = null;
let isAnswering = false; // 答题状态标记

// ===== DOM 元素引用 =====
const testCardsGrid = document.getElementById('test-cards-grid');
const testModal = document.getElementById('test-modal');
const modalOverlay = document.getElementById('modal-overlay');
const modalContent = document.getElementById('modal-content');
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
  if (filtered.length === 0) {
    renderEmptyState(testCardsGrid);
  } else {
    renderTestCards(filtered, testCardsGrid);
  }
}

/**
 * 打开模态框（带过渡动画）
 */
function openModal() {
  testModal.classList.remove('hidden');
  testModal.classList.add('modal-enter');
  testModal.classList.remove('modal-active', 'modal-leave');
  document.body.style.overflow = 'hidden';

  // 触发重排后添加 active 类以启动动画
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      testModal.classList.remove('modal-enter');
      testModal.classList.add('modal-active');
    });
  });
}

/**
 * 关闭模态框（带二次确认和过渡动画）
 */
function closeModal(force = false) {
  if (isAnswering && !force) {
    showConfirmDialog();
    return;
  }
  // 播放关闭动画
  testModal.classList.remove('modal-active');
  testModal.classList.add('modal-leave');

  setTimeout(() => {
    testModal.classList.add('hidden');
    testModal.classList.remove('modal-leave', 'modal-enter');
    document.body.style.overflow = '';
    engine.reset();
    currentTestData = null;
    isAnswering = false;
  }, 350);
}

/**
 * 强制关闭模态框（跳过确认，带动画）
 */
function forceCloseModal() {
  testModal.classList.remove('modal-active');
  testModal.classList.add('modal-leave');

  setTimeout(() => {
    testModal.classList.add('hidden');
    testModal.classList.remove('modal-leave', 'modal-enter');
    document.body.style.overflow = '';
    engine.reset();
    currentTestData = null;
    isAnswering = false;
  }, 350);
}

/**
 * 显示二次确认弹窗
 */
function showConfirmDialog() {
  // 如果已有确认弹窗则不重复创建
  if (document.querySelector('.confirm-dialog')) return;

  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';
  dialog.innerHTML = `
    <div class="confirm-overlay"></div>
    <div class="confirm-box">
      <div style="font-size: 2.5rem; margin-bottom: 0.75rem;">⚠️</div>
      <h3>确定要退出吗？</h3>
      <p>答题进度将丢失，你需要重新开始测试。</p>
      <div class="confirm-actions">
        <button class="btn-secondary" data-confirm="cancel">继续答题</button>
        <button class="btn-primary" data-confirm="exit">确定退出</button>
      </div>
    </div>
  `;

  document.body.appendChild(dialog);

  // 事件处理
  dialog.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-confirm]');
    if (!btn) return;

    const action = btn.dataset.confirm;
    dialog.remove();

    if (action === 'exit') {
      forceCloseModal();
    }
  });

  // 点击遮罩关闭确认弹窗（回到答题）
  dialog.querySelector('.confirm-overlay').addEventListener('click', () => {
    dialog.remove();
  });
}

/**
 * 根据测试ID查找测试数据
 */
function findTestById(testId) {
  return allTests.find(t => t.id === testId);
}

/**
 * 打开测试介绍页
 */
function openTestIntro(testId) {
  const test = findTestById(testId);
  if (!test) return;
  currentTestData = test;
  currentAttempt = null;
  renderTestIntro(test, modalContent);
  openModal();

  // 触发参与人数滚动动画
  setTimeout(() => {
    const countEl = modalContent.querySelector('.intro-participant-count');
    if (countEl) {
      const target = parseInt(countEl.dataset.target, 10);
      if (!isNaN(target) && target > 0) {
        animateIntroCounter(countEl, target, 800);
      }
    }
  }, 400);
}

/**
 * 开始答题
 */
function startAnswering() {
  if (!currentTestData) return;
  isAnswering = true;
  currentAttempt = { id: createOperationKey(), loading: false };
  playSound('success');
  engine.startTest(currentTestData);
  showCurrentQuestion();
}

/**
 * 显示当前题目
 */
function showCurrentQuestion() {
  if (!currentTestData) return;
  const selected = engine.getSelectedOption(engine.currentIndex);
  renderQuestion(currentTestData, engine.currentIndex, selected, modalContent);
}

/**
 * 处理选项点击
 */
function handleOptionSelect(optionIndex) {
  const attempt = currentAttempt;
  const questionIndex = engine.currentIndex;
  const revision = getAuthRevision();
  const isCurrentQuestion = () => attempt === currentAttempt && revision === getAuthRevision() &&
    testModal.classList.contains('modal-active');
  // 记录答案
  engine.selectAnswer(questionIndex, optionIndex);

  // 高亮选中项 + 涟漪动效 + 星尘爆发
  const options = modalContent.querySelectorAll('.option-btn');
  options.forEach((btn, idx) => {
    btn.classList.toggle('selected', idx === optionIndex);
    if (idx === optionIndex) {
      // 播放选中音效
      playSound('click');

      // 触发答题连击
      triggerCombo();

      // 创建涟漪效果
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (rect.width / 2 - size / 2) + 'px';
      ripple.style.top = (rect.height / 2 - size / 2) + 'px';
      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 500);

      // ✨ 星尘爆发效果
      burstStardust(
        rect.left + rect.width - 30,
        rect.top + rect.height / 2,
        { count: 8, spread: 40 }
      );
    }
  });

  // 延迟后跳转
  setTimeout(() => {
    if (!isCurrentQuestion() || engine.currentIndex !== questionIndex) return;
    if (engine.currentIndex < engine.getTotalQuestions() - 1) {
      engine.currentIndex++;

      // 进度条庆祝动画（25%、50%、75% 节点）
      const progress = (engine.currentIndex + 1) / engine.getTotalQuestions();
      if ([0.25, 0.5, 0.75].some(p => Math.abs(progress - p) < 0.01 || (engine.currentIndex > 0 && (engine.currentIndex / engine.getTotalQuestions()) < p && progress >= p))) {
        setTimeout(() => {
          const progressBar = modalContent.querySelector('.progress-bar-fill');
          if (progressBar) {
            progressBar.classList.add('celebrating');
            playSound('success');
            setTimeout(() => progressBar.classList.remove('celebrating'), 600);
          }
        }, 100);
      }

      // 播放划过音效
      playSound('whoosh');
      showCurrentQuestion();
    } else {
      // 所有题目已完成，显示"分析中"过渡页
      resetCombo();
      showAnalyzingOverlay();
    }
  }, 600);
}

/**
 * 显示"分析中"过渡页
 */
function showAnalyzingOverlay() {
  const attempt = currentAttempt;
  const funnyTexts = [
    '正在窥探你的灵魂深处...',
    '正在用量子算法解读你的选择...',
    '正在和宇宙确认你的答案...',
    '正在翻阅你的人生剧本...',
    '正在对比10万份测试数据...'
  ];
  const randomText = funnyTexts[Math.floor(Math.random() * funnyTexts.length)];

  modalContent.innerHTML = `
    <div class="analyzing-overlay">
      <div class="analyzing-spinner"></div>
      <div class="analyzing-text">${randomText}</div>
      <p style="color: #9ca3af; font-size: 0.85rem; margin-top: 0.75rem;">即将揭晓你的测试结果 ✨</p>
    </div>
  `;

  playSound('whoosh');

  // 延迟后显示结果
  setTimeout(() => {
    if (currentAttempt === attempt && isAnswering) showResult();
  }, 1800);
}

/**
 * 渲染付费墙版本的结果页（未登录用户走这里）
 */
function renderPaywallVersion(result, recommended) {
  renderPaywall(modalContent, currentTestData, result, recommended);

  if (currentTestData) {
    saveTestResult(currentTestData.id, result.key, result.emoji, result.name);
    refreshCards();
    refreshHistory();
  }

  playSound('celebrate');
  setTimeout(() => {
    const emojiEl = modalContent.querySelector('.result-emoji');
    if (emojiEl) {
      emojiEl.classList.add('explode-in');
      const rect = emojiEl.getBoundingClientRect();
      burstStardust(rect.left + rect.width / 2, rect.top + rect.height / 2, {
        count: 15, spread: 60, colors: ['#7c3aed', '#ec4899', '#fbbf24']
      });
    }
  }, 100);
  setTimeout(() => {
    const ringValue = modalContent.querySelector('.ring-value');
    if (ringValue) animateMatchPercent(ringValue, result.matchPercent || 0, 1800);
  }, 400);
}

/**
 * 渲染完整结果（含所有动效和推荐）
 */
function renderFullResult(result, recommended) {
  const revision = getAuthRevision();
  renderResult(result, modalContent, recommended);

    // ✨ 播放庆祝音效
    playSound('celebrate');

    // ✨ Emoji 爆炸入场动画
    setTimeout(() => {
      const emojiEl = modalContent.querySelector('.result-emoji');
      if (emojiEl) {
        emojiEl.classList.add('explode-in');
        // 从 emoji 位置爆发星尘
        const rect = emojiEl.getBoundingClientRect();
        burstStardust(rect.left + rect.width / 2, rect.top + rect.height / 2, {
          count: 20,
          spread: 80,
          colors: ['#7c3aed', '#ec4899', '#fbbf24', '#10b981', '#3b82f6']
        });
      }
    }, 100);

    // ✨ 匹配度数字弹性滚动
    setTimeout(() => {
      if (revision !== getAuthRevision()) return;
      const ringValue = modalContent.querySelector('.ring-value');
      if (ringValue) {
        animateMatchPercent(ringValue, result.matchPercent || 0, 1800);
      }
    }, 400);

    // 保存历史记录
    if (currentTestData) {
      saveTestResult(currentTestData.id, result.key, result.emoji, result.name);
      // 刷新首页卡片（显示已完成标记）和历史面板
      refreshCards();
      refreshHistory();
    }

    // 触发彩纸庆祝动画
    setTimeout(() => {
      const canvas = document.getElementById('confetti-canvas');
      if (canvas) {
        const confetti = new ConfettiAnimation(canvas);
        confetti.start();
      }
    }, 300);

    // 延迟显示推荐区域（淡入动画）
    setTimeout(() => {
      const recommendSection = document.getElementById('recommend-section');
      if (recommendSection) {
        recommendSection.classList.add('visible');
      }
    }, 800);

    // ✨ 显示趣味 Toast 祝贺
    const celebrateMessages = [
      `🎉 恭喜！你是 ${result.name}！`,
      `✨ 结果揭晓！${result.emoji} ${result.name}！`,
      `🌟 ${result.name} —— 这就是你！`
    ];
    setTimeout(() => {
      if (revision === getAuthRevision()) {
        showWhimsyToast(celebrateMessages[Math.floor(Math.random() * celebrateMessages.length)], 3000);
      }
    }, 1500);
}

/**
 * 显示测试结果（新版：已登录走积分，未登录走原付费墙）
 */
async function showResult() {
  const attempt = currentAttempt;
  if (!attempt || attempt.loading || !testModal.classList.contains('modal-active')) return;
  attempt.loading = true;
  try {
    await finishResult(attempt);
  } finally {
    attempt.loading = false;
  }
}

async function finishResult(attempt) {
  const test = currentTestData;
  const isCurrentAttempt = () => currentAttempt === attempt && currentTestData === test &&
    testModal.classList.contains('modal-active');
  await initAuth();
  if (!isCurrentAttempt()) return;
  isAnswering = false;
  const result = engine.calculateResult();
  if (!result) return;

  const recommended = currentTestData
    ? getRecommendedTests(currentTestData.id, currentTestData.category, allTests)
    : [];
  const testId = currentTestData ? currentTestData.id : null;

  // ===== 已登录用户：走积分系统 =====
  if (isLoggedIn() && testId) {
    const authRevision = getAuthRevision();
    const stillViewing = () => isCurrentAttempt() && getAuthRevision() === authRevision;
    let res = await consumePointsForTest(testId, { maxCharge: 0 }, `${attempt.id}-free`);
    if (!stillViewing()) return;
    while (res.confirmationRequired) {
      const accepted = await new Promise(resolve => renderPointsConfirm({
        testName: test.name,
        points: res.points,
        required: res.required,
        onConfirm: () => resolve(true),
        onCancel: () => resolve(false),
      }));
      if (!stillViewing()) return;
      if (!accepted) {
        isAnswering = true;
        showCurrentQuestion();
        return;
      }
      res = await consumePointsForTest(testId, {
        maxCharge: res.required,
        attemptId: `${attempt.id}-paid-${res.required}`,
      });
      if (!stillViewing()) return;
    }
    if (res.ok) {
      renderFullResult(result, recommended);
      if (currentTestData) {
        saveTestResult(currentTestData.id, result.key, result.emoji, result.name);
        refreshCards();
        refreshHistory();
      }
      // 播放扣分飘字（如果实际扣了分）
      if (res.charged > 0) {
        window.dispatchEvent(new CustomEvent('points-delta', {
          detail: { delta: -res.charged, points: res.points }
        }));
      } else if (res.firstFree) {
        showWhimsyToast('🎁 首次体验，免费查看完整结果', 2500);
      } else if (res.unlockedPermanent) {
        showWhimsyToast('🔓 已永久解锁，免费查看', 2500);
      }
      return;
    }
    if (res.insufficient) {
      // 渲染带基础信息+遮罩（复用付费墙视觉），顶部展示积分不足提示
      renderPaywallVersion(result, recommended);
      setTimeout(() => {
        if (!stillViewing()) return;
        renderInsufficientPoints({
          required: res.required,
          current: res.current,
          onGoEarn: () => {
            // 打开个人中心抽屉（任务 6 会接入）
            window.dispatchEvent(new CustomEvent('open-user-center', { detail: { tab: 'earn' } }));
          }
        });
      }, 300);
      return;
    }
    // 保留服务不可用时的既有降级展示。
    console.error('[showResult] 积分消耗失败:', res.error);
    renderFullResult(result, recommended);
    if (currentTestData) {
      saveTestResult(currentTestData.id, result.key, result.emoji, result.name);
      refreshCards();
      refreshHistory();
    }
    return;
  }

  // ===== 未登录用户：走原付费墙逻辑 =====
  if (testId && shouldShowPaywall(testId)) {
    renderPaywallVersion(result, recommended);
    return;
  }

  if (testId) consumeFreeQuota(testId);
  renderFullResult(result, recommended);
  if (currentTestData) {
    saveTestResult(currentTestData.id, result.key, result.emoji, result.name);
    refreshCards();
    refreshHistory();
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

/**
 * 刷新历史记录面板
 */
function refreshHistory() {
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
        openTestIntro(testId);
      }
    }
  });
}

// 10. 模态框内容 - 事件委托
if (modalContent) {
  modalContent.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const action = target.dataset.action;

    switch (action) {
      case 'close-modal':
        closeModal();
        break;

      case 'start-test':
        startAnswering();
        break;

      case 'select-option': {
        const optionIndex = parseInt(target.dataset.optionIndex, 10);
        if (!isNaN(optionIndex)) {
          handleOptionSelect(optionIndex);
        }
        break;
      }

      case 'go-back':
        if (engine.goBack()) {
          showCurrentQuestion();
        }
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
            closeModal();
            setTimeout(() => openTestIntro(next.id), 220);
          }
        }
        break;

      case 'go-home':
        forceCloseModal();
        break;

      case 'generate-share': {
        const result = engine.calculateResult();
        if (result && currentTestData) {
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
          // 重置当前状态后打开推荐测试
          engine.reset();
          isAnswering = false;
          openTestIntro(testId);
        }
        break;
      }

      case 'unlock-test': {
        // 打开付费引导弹窗
        if (currentTestData) {
          renderPaywallModal(currentTestData, (unlockedTestId) => {
            // 解锁成功后重新显示完整结果
            showResult();
            // 刷新首页卡片标签
            refreshCards();
          });
        }
        break;
      }
    }
  });
}

// 11. 历史记录面板 - 事件委托
const historyContainer = document.getElementById('history-container');
if (historyContainer) {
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
function animateIntroCounter(element, target, duration = 800) {
  const startTime = performance.now();

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function formatNum(n) {
    return n >= 10000 ? (n / 10000).toFixed(1) + '万' : n.toLocaleString();
  }

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easedProgress = easeOut(progress);
    const currentValue = Math.round(easedProgress * target);

    element.textContent = formatNum(currentValue);

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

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
  document.addEventListener('keydown', (e) => {
    // 仅在模态框打开时生效
    const modalHidden = testModal.classList.contains('hidden');
    if (modalHidden) return;

    const pointsDialog = document.querySelector('.points-confirm-modal');
    if (pointsDialog) {
      if (e.key === 'Escape') pointsDialog.querySelector('[data-act="cancel"]').click();
      return;
    }

    // 如果有确认弹窗打开，不处理快捷键
    if (document.querySelector('.confirm-dialog')) return;

    // Escape - 关闭模态框
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }

    // 以下快捷键仅在答题状态时生效
    if (!isAnswering) return;

    // 数字键 1-4 选择选项
    if (['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      const optionIndex = parseInt(e.key, 10) - 1;
      const options = modalContent.querySelectorAll('.option-btn');
      if (options.length > optionIndex) {
        handleOptionSelect(optionIndex);
      }
      return;
    }

    // Backspace 或 左方向键 - 上一题
    if (e.key === 'Backspace' || e.key === 'ArrowLeft') {
      e.preventDefault();
      if (engine.goBack()) {
        showCurrentQuestion();
      }
      return;
    }
  });
}

// ===== 页面初始化 =====
function init() {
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
      document.querySelector('.points-confirm-modal [data-act="cancel"]')?.click();
      document.querySelectorAll('.confirm-dialog, .points-confirm-modal, .points-insufficient-modal, .paywall-modal')
        .forEach((dialog) => dialog.remove());
      testModal.classList.remove('modal-active', 'modal-enter', 'modal-leave');
      testModal.classList.add('hidden');
      modalContent.replaceChildren();
      document.body.style.overflow = '';
      engine.reset();
      currentTestData = null;
      currentAttempt = null;
      isAnswering = false;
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

init();
