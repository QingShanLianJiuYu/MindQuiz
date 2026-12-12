// A resize can leave keyboard focus on an invisible answer. Limit recovery
// to orientation changes, with one listener per document and no panel references.
globalThis.matchMedia?.('(orientation: landscape)')?.addEventListener?.('change', () => {
  const option = document.activeElement;
  if (!option?.matches('.mq-product .mq-option:focus-visible')) return;
  const { top, bottom } = option.getBoundingClientRect();
  if (top < 0 || bottom > innerHeight) {
    option.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }
});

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
  let pointerDown;
  let previousMove;
  content.addEventListener('keydown', event => {
    if (event.repeat && event.key === 'Enter' && content.querySelector('[data-action="candidate-report-actions"]')) {
      event.preventDefault();
    }
  });

  content.addEventListener('pointerdown', event => {
    pointerDown = event.isTrusted ? event : undefined;
  }, { capture: true });
  content.addEventListener('pointercancel', () => { pointerDown = undefined; }, { capture: true });
  content.addEventListener('click', event => {
    const down = pointerDown;
    pointerDown = undefined;
    const trustedTouch = event.isTrusted && down?.pointerType === 'touch' && (event.pointerType === 'touch'
      ? down.pointerId === event.pointerId : sameTouchPoint(down, event));
    const trustedPointer = trustedTouch || (event.isTrusted && down && down.pointerType !== 'touch' &&
      event.detail > 0 && sameTouchPoint(down, event));
    if (!trustedPointer) {
      previousMove = undefined;
      return;
    }

    const action = event.target.closest('[data-action]')?.dataset.action;
    const question = content.querySelector('[data-quiz-current]')?.textContent;
    // A question redraw or a long report jump can put another control under
    // the pointer. Match physical presses, not the browser-adjusted click.
    const moved = previousMove?.jump || (trustedTouch && question && previousMove && previousMove.question !== question);
    if (moved
        && event.timeStamp - previousMove.timeStamp <= repeatWindowMs && sameTouchPoint(previousMove, down)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      previousMove.jump?.focus({ preventScroll: true });
      return;
    }

    const jump = action === 'candidate-report-actions'
      ? content.querySelector('.mq-report-tools button, [data-action="restart-test"]') : null;
    // At entry there is no prior question number. Only suppress a repeat
    // once a question actually replaced the intro or report, so a stale
    // draft notice that keeps the user on the intro remains operable.
    const entersQuiz = !question && (action === 'start-test' || action === 'resume-test' ||
      action === 'restart-test' || action === 'retry-test');
    const movesQuiz = question && (action === 'next-question' || action === 'go-back');
    previousMove = jump || (trustedTouch && (entersQuiz || movesQuiz))
      ? { question, jump, timeStamp: event.timeStamp, clientX: down.clientX, clientY: down.clientY }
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
      // Native history can restore a topic anchor or the top of the catalog.
      // Leave a visible opener in place, including after a change in orientation.
      if (trigger?.matches('.mq-product .mq-test[data-test-id]')) {
        const { top, bottom, height } = trigger.getBoundingClientRect();
        const available = panel.ownerDocument.documentElement.clientHeight;
        if (top < 0 || bottom > available) {
          trigger.scrollIntoView({ block: height > available ? 'start' : 'center', behavior: 'instant' });
        }
      }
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
