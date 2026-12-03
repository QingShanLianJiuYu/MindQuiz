const touchGuardedPanels = new WeakSet();
const repeatWindowMs = 350;
const repeatRadiusPx = 6;

function sameTouchPoint(first, second) {
  return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY) <= repeatRadiusPx;
}

// Safari and WebKit may report a trusted touch click as mouse with detail 1.
// Match it to the preceding pointerdown, then check whether Next replaced the question.
export function guardQuizAdvanceTap(content) {
  if (touchGuardedPanels.has(content)) return;
  touchGuardedPanels.add(content);
  let touchDown;
  let previousAdvance;

  content.addEventListener('pointerdown', event => {
    touchDown = event.isTrusted && event.pointerType === 'touch' ? event : undefined;
  }, { capture: true });
  content.addEventListener('pointercancel', () => { touchDown = undefined; }, { capture: true });
  content.addEventListener('click', event => {
    const trustedTouch = event.isTrusted && touchDown && sameTouchPoint(touchDown, event);
    touchDown = undefined;
    if (!trustedTouch) {
      previousAdvance = undefined;
      return;
    }

    const action = event.target.closest('[data-action]')?.dataset.action;
    const question = content.querySelector('[data-quiz-current]')?.textContent;
    if (action === 'select-option' && question && previousAdvance && previousAdvance.question !== question
        && event.timeStamp - previousAdvance.timeStamp <= repeatWindowMs && sameTouchPoint(previousAdvance, event)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    previousAdvance = action === 'next-question' && question
      ? { question, timeStamp: event.timeStamp, clientX: event.clientX, clientY: event.clientY }
      : undefined;
  }, { capture: true });
}

/** The shared quiz panel's focus, animation and visibility state. */
export function createQuizModal(panel, content) {
  let closeTimer;
  let revision = 0;
  let returnFocus;

  function focusHeading() {
    const heading = content.querySelector('[data-quiz-heading]') ?? content.querySelector('h1, h2, h3');
    content.scrollTop = 0;
    if (heading) {
      heading.id = 'test-modal-title';
      heading.tabIndex = -1;
      panel.setAttribute('aria-labelledby', heading.id);
      heading.focus({ preventScroll: true });
    } else {
      panel.removeAttribute('aria-labelledby');
      panel.focus({ preventScroll: true });
    }
  }

  function open() {
    clearTimeout(closeTimer);
    if (panel.classList.contains('hidden') || panel.classList.contains('modal-leave')) {
      if (!panel.contains(document.activeElement)) returnFocus = document.activeElement;
    }
    const view = ++revision;
    panel.classList.remove('hidden', 'modal-active', 'modal-leave');
    panel.classList.add('modal-enter');
    document.body.style.overflow = 'hidden';
    focusHeading();

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (view !== revision) return;
        panel.classList.remove('modal-enter');
        panel.classList.add('modal-active');
      });
    });
  }

  function close(prepare, focusFallback) {
    const view = ++revision;
    prepare?.();
    panel.classList.remove('modal-active', 'modal-enter');
    panel.classList.add('modal-leave');

    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      if (view !== revision) return;
      panel.classList.add('hidden');
      panel.classList.remove('modal-leave');
      document.body.style.overflow = '';
      content.replaceChildren();
      const trigger = returnFocus?.isConnected
        ? returnFocus : panel.ownerDocument.getElementById(returnFocus?.id || '');
      trigger?.focus({ preventScroll: true });
      if (panel.ownerDocument.activeElement === panel.ownerDocument.body) focusFallback?.();
      returnFocus = null;
    }, 350);
  }

  function hideImmediately(prepare) {
    clearTimeout(closeTimer);
    prepare?.();
    panel.classList.remove('modal-active', 'modal-enter', 'modal-leave');
    panel.classList.add('hidden');
    content.replaceChildren();
    document.body.style.overflow = '';
    ++revision;
  }

  return { open, close, hideImmediately, focusHeading, get revision() { return revision; } };
}
