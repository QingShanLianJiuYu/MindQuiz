import { showQuestionError } from '../../js/quizModal.js';
import { TestEngine } from '../../js/tests.js';
import { createQuizAttemptLifecycle } from '../../js/quizAttemptLifecycle.js';
import { buildCandidateReport } from '../../js/productContent.js';
import { renderCandidateIntro, renderCandidateQuestion } from '../../js/productView.js';
import { createCandidateReportPresentation } from '../../js/productReportPresentation.js';
import { toTest } from './contract.js';

const mounts = new WeakMap();

// Both the editor and the standalone D build run this exact session. No host
// objects, answer state or mutable references escape the validated snapshot.
export function mountPreview(container, draft, onExit) {
  const snapshot = structuredClone(draft);
  const test = toTest(snapshot);
  mounts.get(container)?.();

  const lifecycle = createQuizAttemptLifecycle();
  const engine = new TestEngine();
  const content = document.createElement('div');
  const presentation = createCandidateReportPresentation(content, focusHeading);
  container.classList.add('mq-product', 'mq-session');
  container.replaceChildren(content);
  content.dataset.previewRevision = String(snapshot.revision);

  function focusHeading() {
    const bar = content.querySelector('.mq-sitebar');
    if (!bar.querySelector('.mq-session-version')) {
      const label = document.createElement('span');
      label.className = 'mq-session-version';
      label.textContent = (onExit ? '草稿预览' : '内部候选') + ' · v' + snapshot.revision;
      bar.querySelector('.mq-brand').after(label);
      for (const button of content.querySelectorAll('[data-action="close-modal"]')) {
        if (!onExit && !lifecycle.current) button.remove();
        else button.textContent = onExit ? '退出预览' : '返回介绍';
      }
    }
    if (!content.getClientRects().length) return;
    container.scrollTop = 0;
    bar.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    const heading = content.querySelector('[data-quiz-heading]');
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }

  function clearSession() {
    lifecycle.cancel();
    engine.reset();
    content.replaceChildren();
  }

  // Unload must not start a new cover request. Restore a fresh introduction
  // only when the browser actually brings this document back from its cache.
  function restoreSession(event) {
    if (event.persisted) intro();
  }

  function intro() {
    clearSession();
    renderCandidateIntro(test, content);
    focusHeading();
  }

  function question() {
    lifecycle.invalidateAdvance();
    const responsePrompt = (engine.currentIndex ? '用「上一题」修改。' : '选一项后继续。') +
      '浏览器后退可能丢失本次作答。';
    renderCandidateQuestion({ ...test, responsePrompt }, engine.currentIndex, engine.getSelectedOption(engine.currentIndex), content, {
      answeredCount: engine.answers.length,
    });
    focusHeading();
  }

  function error(message) {
    showQuestionError(content, message);
  }

  function select(button) {
    const index = Number(button.dataset.optionIndex);
    if (String(index) !== button.dataset.optionIndex ||
        engine.getOption(engine.currentIndex, index)?.id !== button.dataset.optionId ||
        !engine.selectAnswer(engine.currentIndex, index)) {
      error('无法识别该选项，请重新选择。');
      return;
    }
    for (const option of content.querySelectorAll('.mq-option')) {
      option.classList.toggle('selected', option === button);
      option.setAttribute('aria-pressed', String(option === button));
    }
    content.querySelector('[data-quiz-answered]').textContent = String(engine.answers.length);
    content.querySelector('#candidate-progress').value = engine.answers.length;
    content.querySelector('#candidate-question-error').hidden = true;
  }

  function advance(attempt) {
    if (engine.getSelectedOption(engine.currentIndex) === null) return error('请先选择一个答案。');
    if (!content.querySelector('#candidate-question-error').hidden) return;
    if (engine.goNext()) return question();
    const result = engine.calculateResult();
    const report = result && buildCandidateReport(test, result, engine.answers);
    if (!report) return error('答卷不完整或无效，请返回核对选择。');
    attempt.phase = 'complete';
    attempt.report = report;
    presentation.show(attempt);
    engine.reset();
  }

  function exit() {
    if (engine.answers.length && !window.confirm('退出会清除这次作答，确定退出吗？')) return;
    if (!onExit) return intro();
    dispose();
    onExit();
  }

  function action(event) {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled || !content.contains(button)) return;
    const name = button.dataset.action;
    const attempt = lifecycle.current;
    if (name === 'close-modal') return exit();
    if ((name === 'start-test' && !attempt) ||
        (name === 'restart-test' && attempt?.phase === 'complete')) {
      lifecycle.start({ test, phase: 'answering' });
      engine.startTest(test);
      return question();
    }
    if (!lifecycle.isCurrent(attempt)) return;
    if (attempt.phase === 'complete') {
      if (name === 'candidate-report-jump') presentation.jumpToWinner(attempt, button.dataset.winnerKey);
      if (name === 'candidate-report-top') presentation.goToTop(attempt);
      if (name === 'candidate-report-actions') presentation.goToActions(attempt);
    } else if (name === 'select-option') select(button);
    else if (event.detail <= 1 && name === 'next-question') advance(attempt);
    else if (event.detail <= 1 && name === 'go-back' && engine.goBack({ keepAnswer: true })) question();
  }

  function shortcut(event) {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
        event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!event.repeat) exit();
    } else if (lifecycle.current?.phase === 'answering') {
      const back = event.key === 'Backspace' || event.key === 'ArrowLeft';
      if (!back && !/^[1-9]$/u.test(event.key)) return;
      event.preventDefault();
      if (!event.repeat) {
        const target = back ? '[data-action="go-back"]' : `[data-option-index="${Number(event.key) - 1}"]`;
        content.querySelector(target)?.click();
      }
    }
  }

  function dispose() {
    if (mounts.get(container) !== dispose) return;
    mounts.delete(container);
    window.removeEventListener('pagehide', clearSession);
    window.removeEventListener('pageshow', restoreSession);
    content.removeEventListener('click', action);
    content.removeEventListener('keydown', shortcut);
    clearSession();
    content.remove();
    container.classList.remove('mq-product', 'mq-session');
  }

  mounts.set(container, dispose);
  content.addEventListener('click', action);
  content.addEventListener('keydown', shortcut);
  window.addEventListener('pagehide', clearSession);
  window.addEventListener('pageshow', restoreSession);
  intro();
  return dispose;
}
