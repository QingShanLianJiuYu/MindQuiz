const touchGuardedPanels = new WeakSet();
const repeatWindowMs = 350;
const repeatRadiusPx = 6;

function sameTouchPoint(first, second) {
  return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY) <= repeatRadiusPx;
}

// Chromium can snap a touch click to a nearby button. Pair by pointer ID
// and compare the original presses. WebKit may emit a mouse click instead.
export function guardQuizAdvanceTap(content) {
  if (touchGuardedPanels.has(content)) return;
  touchGuardedPanels.add(content);
  let touchDown;
  let previousMove;

  content.addEventListener('pointerdown', event => {
    touchDown = event.isTrusted && event.pointerType === 'touch' ? event : undefined;
  }, { capture: true });
  content.addEventListener('pointercancel', () => { touchDown = undefined; }, { capture: true });
  content.addEventListener('click', event => {
    const down = touchDown;
    touchDown = undefined;
    const trustedTouch = event.isTrusted && down && (event.pointerType === 'touch'
      ? down.pointerId === event.pointerId : sameTouchPoint(down, event));
    if (!trustedTouch) {
      previousMove = undefined;
      return;
    }

    const action = event.target.closest('[data-action]')?.dataset.action;
    const question = content.querySelector('[data-quiz-current]')?.textContent;
    // A redraw can put any control (even a label with a default action)
    // under the same finger. Cancel only the repeat on a different question.
    if (question && previousMove && previousMove.question !== question
        && event.timeStamp - previousMove.timeStamp <= repeatWindowMs && sameTouchPoint(previousMove, down)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    previousMove = (action === 'next-question' || action === 'go-back') && question
      ? { question, timeStamp: event.timeStamp, clientX: down.clientX, clientY: down.clientY }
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
