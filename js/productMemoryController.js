import { installCandidateBrand } from './productBrand.js';
import { createMemoryAttempt, getMemoryReport, reduceMemoryAttempt } from './productMemory.js';
import { memoryTest } from './productMemoryContent.js';
import { renderMemoryIntro, renderMemoryReport, renderMemoryStage, updateMemoryRecall } from './productMemoryView.js';

const catalog = '/candidate/';
const prefix = 'memory-';
const controls = new Map([
  ['cover', 'cover'], ['resume', 'resume'], ['digit', 'choose'], ['backspace', 'backspace'],
  ['clear', 'clear'], ['submit', 'submit'], ['next', 'next'],
]);

export function mountMemoryPractice({ stageBar, returnToCatalog = () => location.assign(catalog) }) {
  const root = document.createElement('main');
  root.setAttribute('data-memory-research', '');
  const exit = document.createElement('dialog');
  exit.setAttribute('data-memory-exit-dialog', '');
  exit.setAttribute('aria-labelledby', 'memory-exit-heading');
  exit.innerHTML = `
    <h2 id="memory-exit-heading">退出这次练习？</h2>
    <p>这次的输入、进度和报告会清除。</p>
    <div class="mq-actions">
      <button type="button" class="mq-button" autofocus>继续练习</button>
      <button type="button" class="mq-button mq-primary">退出并清除</button>
    </div>`;

  document.title = `${memoryTest.name} · MindQuiz 心测`;
  document.body.classList.add('mq-product');
  installCandidateBrand(document);
  document.body.replaceChildren(root, exit);

  const context = { stageBar };
  let state = null;
  let serial = 0;
  let lastPointer;
  let exitTrigger = null;

  function focusHeading() {
    if (!document.hidden && !exit.open) root.querySelector('[data-memory-heading]')?.focus();
  }

  function view(message) {
    const round = memoryTest.rounds[state.roundIndex];
    const visible = {
      phase: state.phase, roundIndex: state.roundIndex, roundCount: memoryTest.rounds.length,
      length: round.sequence.length, entered: state.input, tokens: memoryTest.tokens, message,
    };
    if (state.phase === 'study') visible.studySequence = round.sequence;
    if (state.phase === 'feedback') visible.feedback = state.roundResults.at(-1);
    return visible;
  }

  function render() {
    if (!state) renderMemoryIntro(memoryTest, root, context);
    else if (state.phase === 'summary') renderMemoryReport(memoryTest, getMemoryReport(state), root, context);
    else renderMemoryStage(view(), root, context);
    focusHeading();
  }

  function dispatch(type, tokenId) {
    if (!state) return;
    const previous = state;
    state = reduceMemoryAttempt(previous, {
      type, tokenId, attemptId: previous.attemptId, revision: previous.revision,
    });
    if (state === previous && type === 'submit' && state.phase === 'recall') {
      updateMemoryRecall(view('填满本轮的所有位置后再核对。'), root);
    } else if (state !== previous && previous.phase === 'recall' && state?.phase === 'recall') {
      updateMemoryRecall(view(), root);
    } else if (state !== previous) {
      render();
    }
  }

  function clearPage() {
    if (exit.open) exit.close();
    exitTrigger = null;
    lastPointer = undefined;
    state = null;
    render();
  }

  function leave() {
    clearPage();
    returnToCatalog();
  }

  function askToLeave(trigger) {
    if (!state || state.phase === 'summary') {
      leave();
      return;
    }
    exitTrigger = trigger;
    exit.showModal();
  }

  function cancelExit() {
    exit.close();
    if (exitTrigger?.isConnected) exitTrigger.focus();
    else focusHeading();
    exitTrigger = null;
  }

  function handle(name, token, trigger) {
    if (document.hidden || exit.open) return;
    if (name === 'begin' || name === 'restart') {
      if (name === 'begin' ? state !== null : state?.phase !== 'summary') return;
      state = createMemoryAttempt(memoryTest, ++serial);
      render();
      return;
    }
    if (name === 'exit') {
      askToLeave(trigger);
      return;
    }
    const type = controls.get(name);
    if (type) dispatch(type, token);
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-action^="memory-"]');
    if (!button) return;
    const name = button.dataset.action.slice(prefix.length);
    const phase = state?.phase ?? 'intro';
    // Chromium can cluster different nearby touch targets into the same click count.
    // Only suppress a repeat near the point of the previous phase's activation.
    const { clientX: x, clientY: y, detail } = event;
    if (detail > 1 && lastPointer && lastPointer.phase !== phase &&
        Math.hypot(x - lastPointer.x, y - lastPointer.y) <= 6) return;
    lastPointer = detail > 0 ? { x, y, phase } : undefined;
    handle(name, button.dataset.digit, button);
  });

  document.addEventListener('keydown', event => {
    if (exit.open || document.hidden || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!event.repeat) askToLeave(document.activeElement);
      return;
    }
    if (event.repeat && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      return;
    }
    if (state?.phase !== 'recall') return;
    if (/^[1-9]$/.test(event.key)) {
      event.preventDefault();
      if (!event.repeat) handle('digit', event.key);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      if (!event.repeat) handle('backspace');
    }
  });

  const [cancel, confirm] = exit.querySelectorAll('button');
  cancel.addEventListener('click', cancelExit);
  confirm.addEventListener('click', leave);
  exit.addEventListener('cancel', event => {
    event.preventDefault();
    if (!document.hidden) cancelExit();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state?.phase === 'study') dispatch('hide');
    if (!document.hidden && state?.phase === 'covered') focusHeading();
  });
  window.addEventListener('pagehide', clearPage);
  window.addEventListener('pageshow', event => {
    if (event.persisted) clearPage();
  });
  render();
}
