import { installCandidateBrand } from './productBrand.js';
import { scoreCorrectness } from './productCorrectness.js';
import { logicTest } from './productLogic.js';
import { renderLogicIntro, renderLogicReport, renderLogicVisual } from './productLogicView.js';
import { renderCandidateQuestion, stageBar } from './productView.js';
import { createQuizAttemptLifecycle } from './quizAttemptLifecycle.js';
import { createQuizModal } from './quizModal.js';
import { TestEngine } from './tests.js';

export function mountInternalLogic({ returnToCatalog = () => location.replace('/candidate/') } = {}) {
  const panel = document.getElementById('test-modal');
  const content = document.getElementById('modal-content');
  const modal = createQuizModal(panel, content);
  const attempt = createQuizAttemptLifecycle();
  const engine = new TestEngine();
  const options = ['1', '2', '3', '4'];
  const dialog = document.createElement('dialog');
  dialog.setAttribute('data-internal-logic-exit', '');
  dialog.setAttribute('aria-labelledby', 'internal-logic-exit-heading');
  dialog.innerHTML = `<h2 id="internal-logic-exit-heading">退出这次练习？</h2>
    <p>退出会清除这次作答，下次需要重新开始。</p>
    <div class="mq-actions">
      <button class="mq-button" type="button" data-confirm="cancel" autofocus>继续答题</button>
      <button class="mq-button mq-primary" type="button" data-confirm="exit">确定退出</button>
    </div>`;

  let exitTrigger;
  let lastTouch;
  let touchPress;
  let stage = 0;

  document.body.classList.add('mq-product');
  document.body.replaceChildren(panel, dialog);
  document.title = logicTest.name + ' · MindQuiz 心测';
  installCandidateBrand(document);
  content.setAttribute('data-logic-research', '');

  function clear() {
    attempt.cancel();
    engine.reset();
    modal.hideImmediately();
    if (dialog.open) dialog.close();
    lastTouch = undefined;
    touchPress = undefined;
  }
  function intro() {
    renderLogicIntro(logicTest, content, { stageBar });
    modal.open();
    stage++;
  }
  function leave() {
    clear();
    returnToCatalog();
  }
  function close() {
    if (attempt.current?.phase !== 'answering') return leave();
    if (dialog.open) return;
    exitTrigger = document.activeElement;
    dialog.showModal();
  }
  function question(error = '') {
    renderCandidateQuestion(logicTest, engine.currentIndex, engine.getSelectedOption(engine.currentIndex), content, {
      answeredCount: engine.answers.length, error, renderVisual: renderLogicVisual,
    });
    modal.focusHeading();
    stage++;
  }
  function begin() {
    if (attempt.current?.phase === 'answering') return;
    attempt.start({ phase: 'answering' });
    engine.startTest(logicTest);
    question();
  }
  function select(index) {
    if (attempt.current?.phase !== 'answering' || !engine.selectAnswer(engine.currentIndex, index)) return;
    content.querySelectorAll('.option-btn').forEach((control, number) => {
      const selected = number === index;
      control.classList.toggle('selected', selected);
      control.setAttribute('aria-pressed', String(selected));
    });
    content.querySelector('[data-quiz-answered]').textContent = String(engine.answers.length);
    content.querySelector('#candidate-progress').value = engine.answers.length;
    content.querySelector('#candidate-question-error').hidden = true;
  }
  function next() {
    if (attempt.current?.phase !== 'answering') return;
    if (engine.getSelectedOption(engine.currentIndex) === null) {
      const error = content.querySelector('#candidate-question-error');
      error.textContent = '请先选择一个答案。';
      error.hidden = false;
      return;
    }
    if (engine.goNext()) return question();
    const responses = engine.answers.map(({ questionIndex, optionIndex }) => ({
      questionId: logicTest.questions[questionIndex].id,
      optionId: logicTest.questions[questionIndex].options[optionIndex].id,
    }));
    const report = scoreCorrectness(logicTest, responses);
    if (!report) {
      const missing = engine.firstUnansweredIndex();
      if (missing !== -1) engine.currentIndex = missing;
      return question('请完成所有题目后再查看结果。');
    }
    attempt.current.phase = 'complete';
    engine.reset();
    renderLogicReport(logicTest, report, content, { stageBar });
    modal.focusHeading();
    stage++;
  }
  function back() {
    if (attempt.current?.phase === 'answering' && engine.goBack({ keepAnswer: true })) question();
  }
  const handlers = {
    'close-modal': close,
    'start-test': begin,
    'restart-test': begin,
    'select-option': button => {
      const raw = button.dataset.optionIndex;
      if (raw && /^[0-3]$/.test(raw) && logicTest.questions[engine.currentIndex]?.options[Number(raw)]?.id === button.dataset.optionId) {
        select(Number(raw));
      }
    },
    'next-question': next,
    'go-back': back,
  };

  content.addEventListener('pointerdown', event => {
    touchPress = event.isTrusted && event.pointerType === 'touch' ? { x: event.clientX, y: event.clientY } : undefined;
  });
  content.addEventListener('pointercancel', () => { touchPress = undefined; });
  content.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    const { clientX: x, clientY: y, detail, timeStamp } = event;
    const fromTouch = detail > 0 && touchPress && Math.hypot(touchPress.x - x, touchPress.y - y) <= 6;
    touchPress = undefined;
    if (!button || document.hidden || dialog.open) return;
    const repeated = fromTouch && lastTouch && lastTouch.stage !== stage &&
      Math.hypot(lastTouch.x - x, lastTouch.y - y) <= 6 && timeStamp - lastTouch.at <= 350;
    if (detail > 1 || repeated) {
      event.preventDefault();
      return;
    }
    if (fromTouch) lastTouch = { x, y, stage, at: timeStamp };
    if (Object.hasOwn(handlers, button.dataset.action)) handlers[button.dataset.action](button);
  });
  dialog.addEventListener('click', event => {
    const action = event.target.closest('button[data-confirm]')?.dataset.confirm;
    if (action === 'exit') leave();
    if (action === 'cancel') dialog.close();
  });
  dialog.addEventListener('close', () => exitTrigger?.focus());

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || dialog.open) return;
    const { key } = event;
    if (key === 'Escape') { event.preventDefault(); if (!event.repeat) close(); return; }
    if (key === 'Tab') {
      const controls = [...content.querySelectorAll('button:not([disabled]), a[href], summary')]
        .filter(control => control.getClientRects().length);
      const first = controls[0];
      const last = controls.at(-1);
      if (first && (event.shiftKey ? !controls.includes(document.activeElement) || document.activeElement === first
        : document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    if (attempt.current?.phase !== 'answering') return;
    if (event.repeat && (key === 'Enter' || key === ' ')) event.preventDefault();
    if (options.includes(key) || ['Backspace', 'ArrowLeft'].includes(key)) {
      event.preventDefault();
      if (!event.repeat) (options.includes(key) ? select(options.indexOf(key)) : back());
    }
  });
  window.addEventListener('pagehide', clear);
  window.addEventListener('pageshow', event => { if (event.persisted) intro(); });
  intro();
}
