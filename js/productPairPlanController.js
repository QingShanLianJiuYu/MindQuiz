import { installCandidateBrand } from './productBrand.js';
import { createPlanSession, getPlanView, reducePlanSession } from './productPairPlan.js';
import { pairPlanningContent } from './productPairPlanContent.js';
import { renderPairPlan } from './productPairPlanView.js';

const terminal = new Set(['expired', 'withdrawn', 'closed']);
const touchRepeatMs = 350;

function samePoint(point, x, y) {
  return point && Math.hypot(x - point.x, y - point.y) <= 6;
}

export function mountPairPlanning({ stageBar }) {
  const root = document.createElement('main');
  root.setAttribute('data-pair-research', '');
  document.title = `${pairPlanningContent.name} · MindQuiz 心测`;
  document.body.classList.add('mq-product');
  document.body.replaceChildren(root);
  installCandidateBrand(document);

  let session;
  let serial = 0;
  let expiry;
  let lastPointer;
  let pendingTouch;

  function schedule(view) {
    clearTimeout(expiry);
    if (!Number.isFinite(view.expiresAt)) return;
    const attempt = view.attemptId;
    expiry = setTimeout(() => {
      if (session?.attemptId === attempt) dispatch('observe');
    }, Math.max(0, view.expiresAt - Date.now()));
  }

  function show(view, previousChoice) {
    renderPairPlan(view, root, { stageBar, definition: pairPlanningContent });
    if (!document.hidden) {
      const focus = previousChoice
        ? [...root.querySelectorAll('[data-action="pair-answer"]')].find(input =>
          input.dataset.questionId === previousChoice.questionId && input.dataset.optionId === previousChoice.optionId)
        : null;
      if (focus) focus.focus({ preventScroll: true });
      else root.querySelector('[data-pair-heading]')?.focus();
    }
    schedule(view);
  }

  function dispatch(type, fields = {}) {
    if (!session) return;
    const prior = session;
    const now = Date.now();
    session = reducePlanSession(prior, {
      type, attemptId: prior.attemptId, revision: prior.revision, phase: prior.phase, seat: prior.seat, ...fields,
    }, now);
    const view = getPlanView(session, now);
    if (session === prior) schedule(view);
    else show(view, type === 'answer' && view.phase === 'answer' ? fields : undefined);
  }

  function reset() {
    session = undefined;
    lastPointer = undefined;
    pendingTouch = undefined;
    show({ phase: 'intro' });
  }

  root.addEventListener('change', event => {
    const input = event.target.closest('input[data-action="pair-answer"]');
    if (!input?.checked || document.hidden) return;
    dispatch('answer', { questionId: input.dataset.questionId, optionId: input.dataset.optionId });
  });

  root.addEventListener('pointerdown', event => {
    pendingTouch = event.isTrusted && event.pointerType === 'touch'
      ? { x: event.clientX, y: event.clientY } : undefined;
  }, { capture: true });
  root.addEventListener('pointercancel', () => { pendingTouch = undefined; }, { capture: true });

  root.addEventListener('click', event => {
    const { clientX: x, clientY: y, detail, timeStamp } = event;
    // WebKit can report a touch-generated click as a mouse click with detail 1.
    const fromTouch = Boolean(event.isTrusted && detail > 0 && samePoint(pendingTouch, x, y));
    pendingTouch = undefined;
    const button = event.target.closest('button[data-action^="pair-"]');
    const answer = event.target.closest('.mq-pair-option');
    if (!button && !answer) return;
    const phase = session?.phase ?? 'intro';
    const repeated = fromTouch ? lastPointer?.touch && timeStamp - lastPointer.at <= touchRepeatMs : detail > 1;
    const relocated = repeated && lastPointer && lastPointer.phase !== phase && samePoint(lastPointer, x, y);
    if (relocated || document.hidden) {
      // Cancel the label's native activation before a spurious radio change can fire.
      event.preventDefault();
      return;
    }
    if (detail > 0) lastPointer = { x, y, phase, touch: fromTouch, at: timeStamp };
    else if (button) lastPointer = undefined;
    if (!button) return;

    const type = button.dataset.action.slice(5);
    if (type === 'home') {
      reset();
      location.assign('/candidate/');
    } else if ((type === 'begin' && phase === 'intro') || (type === 'restart' && terminal.has(phase))) {
      const now = Date.now();
      session = createPlanSession(pairPlanningContent, ++serial, now);
      show(getPlanView(session, now));
    } else if (type === 'lock') {
      dispatch(type, { optionId: button.dataset.optionId ?? null });
    } else {
      dispatch(type);
    }
  }, { capture: true });

  root.addEventListener('keydown', event => {
    if (event.repeat && [' ', 'Enter'].includes(event.key)) event.preventDefault();
  });

  document.addEventListener('visibilitychange', () => dispatch(document.hidden ? 'interrupt' : 'observe'));
  window.addEventListener('focus', () => dispatch('observe'));
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', event => { if (event.persisted) reset(); });
  reset();
}
