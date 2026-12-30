// A resize can leave keyboard focus on an invisible answer or action. Limit recovery
// to orientation changes, with one listener per document and no panel references.
globalThis.matchMedia?.('(orientation: landscape)')?.addEventListener?.('change', () => {
  const control = document.activeElement;
  if (!control?.matches('.mq-product :focus-visible')) return;
  const reportAction = control.matches(
    '[data-action="candidate-share"], [data-action="candidate-save"], ' +
    '[data-action="candidate-share-toggle"], [data-action="candidate-download"]'
  );
  if (!reportAction && !control.matches('.mq-option, .mq-quiz-actions button, [data-action="candidate-draft"]')) return;
  // Bring the checkbox description into view with the input.
  const target = control.closest('label') ?? control;
  const { top, bottom } = target.getBoundingClientRect();
  if (top < 0 || bottom > innerHeight) {
    // Leave room for the focus ring even when a fractional edge rounds down.
    target.scrollIntoView({ block: reportAction ? 'center' : 'nearest', inline: 'nearest', behavior: 'instant' });
  }
});

const touchGuardedPanels = new WeakSet();
export const repeatWindowMs = 350;
const repeatRadiusPx = 6;
// Two touch clicks 406 ms apart reached Clear after opening an introduction
// in WebKit. Use the same margin for a jump that can put Copy or Save
// under the original press.
const sensitivePressMs = 500;

function sameTouchPoint(first, second) {
  return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY) <= repeatRadiusPx;
}

function trustedPress(down, event) {
  if (!event.isTrusted || !down) return false;
  if (down.pointerType !== 'touch') return event.detail > 0 && sameTouchPoint(down, event);
  return event.pointerType === 'touch'
    ? down.pointerId === event.pointerId : sameTouchPoint(down, event);
}

// Chromium can deliver both touch releases before either click. Keep only
// coordinates and IDs, never nodes from a previous question. Some presses
// (for example on disabled controls) have no click, so bound the pending set.
function trackPointerDowns(container, selector) {
  const pending = new Map();
  container.addEventListener('pointerdown', event => {
    if (!event.isTrusted) return;
    const { clientX, clientY, pointerId, pointerType } = event;
    if (pointerType !== 'touch') pending.clear();
    pending.delete(pointerId);
    if (selector && !event.target.closest(selector)) return;
    pending.set(pointerId, { clientX, clientY, pointerId, pointerType });
    if (pending.size > 16) pending.delete(pending.keys().next().value);
  }, true);
  container.addEventListener('pointercancel', event => {
    if (event?.pointerId == null) pending.clear();
    else pending.delete(event.pointerId);
  }, true);
  container.addEventListener('keydown', () => pending.clear(), true);
  return event => {
    if (event.pointerType === 'touch') {
      const point = pending.get(event.pointerId);
      pending.delete(event.pointerId);
      return point;
    }
    // WebKit may follow a touch with a compatibility mouse click.
    const point = Array.from(pending.values()).at(-1);
    pending.clear();
    return point;
  };
}

export function trackConfirmationPresses(container) {
  const takeDown = trackPointerDowns(container);
  return event => {
    const point = takeDown(event);
    if (trustedPress(point, event)) {
      return { clientX: point.clientX, clientY: point.clientY, timeStamp: event.timeStamp, detail: event.detail };
    }
  };
}

function consumeRepeatedPress(opening, point, click = point) {
  if (!opening || !point || !sameTouchPoint(opening, point)) return false;
  if (!(click.detail > 1 || click.timeStamp - opening.timeStamp <= sensitivePressMs)) return false;
  // WebKit reports taps in a series as separate single clicks. Extend time
  // after each blocked tap but never follow the finger to a new position.
  opening.timeStamp = click.timeStamp;
  return true;
}

export { consumeRepeatedPress as consumeRepeatedClear };

// The guard and the keyboard jump must agree on where focus belongs.
// The first control in the footer can also be a lookup or a suggestion.
export function reportJumpTarget(content, winnerKey) {
  if (winnerKey === undefined) {
    return content.querySelector('.mq-report-tools .mq-actions button, [data-action="restart-test"]');
  }
  const entry = [...content.querySelectorAll('[data-result-key]')].find(row => row.dataset.resultKey === winnerKey);
  return entry?.querySelector('[data-action="candidate-copy-action"]') && entry.querySelector('.mq-action-note > p');
}

// Chromium can snap a touch click to a nearby button. Pair by pointer ID
// and compare the original presses. WebKit may emit a mouse click instead.
export function guardQuizAdvanceTap(content, openerSelector) {
  if (touchGuardedPanels.has(content)) return;
  touchGuardedPanels.add(content);
  const takeDown = trackPointerDowns(content);
  const retargeted = new WeakMap();
  let previousMove;
  // A catalog control and the new introduction can occupy the same pixels.
  // The opener is outside this panel. Remember just the raw point, never
  // the element or test, and only after an actual activation.
  if (openerSelector) {
    const root = content.ownerDocument;
    const takeOpening = trackPointerDowns(root, openerSelector);
    root.addEventListener('click', event => {
      const point = takeOpening(event);
      if (!trustedPress(point, event)) return;
      // Both downs may belong to the catalog, yet the second click lands
      // on Clear inside the newly opened panel. Match only that same event.
      if (!event.target.closest(openerSelector)) {
        if (previousMove?.opener) retargeted.set(event, point);
        return;
      }
      previousMove = { ...point, entry: true, opener: true, timeStamp: event.timeStamp };
    }, true);
  }
  content.addEventListener('keydown', event => {
    if (previousMove?.opener) previousMove = undefined;
    if (event.repeat && event.key === 'Enter' && content.querySelector('[data-action="candidate-report-actions"]')) {
      event.preventDefault();
    }
  });

  content.addEventListener('click', event => {
    const down = takeDown(event) ?? retargeted.get(event);
    if (!trustedPress(down, event)) {
      previousMove = undefined;
      return;
    }

    const trustedTouch = down.pointerType === 'touch';
    const control = event.target.closest('[data-action]');
    const action = control?.dataset.action;
    if (previousMove?.suggestion && consumeRepeatedPress(previousMove, down, event)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      // The second pointerdown can already have focused Copy or Save.
      previousMove.jump.focus({ preventScroll: true });
      return;
    }
    // Both the report and a saved summary can open a different test with
    // an existing draft. Their buttons are already inside this panel.
    if (action === 'open-recommend') {
      previousMove = { entry: true, opener: true, timeStamp: event.timeStamp,
        clientX: down.clientX, clientY: down.clientY };
      return;
    }
    const question = content.querySelector('[data-quiz-current]')?.textContent;
    // A stale Start can repaint the intro with "clear and restart" under
    // the same finger or mouse. No question number changes on that path.
    const entry = !question && (action === 'start-test' || action === 'resume-test' ||
      action === 'restart-test' || action === 'retry-test');
    // Only group native mouse multi-clicks. Two quick independent clicks
    // can be deliberate, even when the next answer occupies the same spot.
    const multiClick = down.pointerType === 'mouse' && event.detail > 1;
    const changedQuestion = (trustedTouch || multiClick) && question && previousMove &&
      !previousMove.opener && previousMove.question !== question;
    const moved = previousMove?.jump || (previousMove?.entry && entry) || changedQuestion;
    // A system double-click may span more than the touch window.
    const repeatedOpener = previousMove?.opener && event.detail > 1;
    const repeated = moved && (previousMove?.opener && action === 'restart-test'
      ? consumeRepeatedPress(previousMove, down, event)
      : (repeatedOpener || (changedQuestion && multiClick) || event.timeStamp - previousMove.timeStamp <= repeatWindowMs)
          && sameTouchPoint(previousMove, down));
    if (repeated) {
      event.preventDefault();
      event.stopImmediatePropagation();
      // Pointerdown may already have focused Clear. Do not leave the next
      // Enter on an action that the user has never deliberately selected.
      // Compare each tap to the last blocked one, but keep the original
      // coordinates. A slow drift must not swallow a deliberate answer.
      if (changedQuestion) previousMove.timeStamp = event.timeStamp;
      if (previousMove.opener || changedQuestion) content.querySelector('[data-quiz-heading]')?.focus({ preventScroll: true });
      previousMove.jump?.focus({ preventScroll: true });
      return;
    }

    const suggestion = action === 'candidate-find-action';
    const jump = suggestion || action === 'candidate-report-actions'
      ? reportJumpTarget(content, suggestion ? control.dataset.winnerKey : undefined) : null;
    const movesQuiz = question && (action === 'next-question' || action === 'go-back');
    previousMove = jump || entry || movesQuiz
      ? { question, entry, jump, suggestion, timeStamp: event.timeStamp, clientX: down.clientX, clientY: down.clientY }
      : undefined;
  }, { capture: true });
}

// The validation message sits above Next. Inserting it can move the focused
// button below the viewport. Keep both in sight without moving focus.
export function showQuestionError(content, message) {
  const notice = content.querySelector('#candidate-question-error');
  if (!notice) return;
  notice.textContent = message;
  notice.hidden = false;
  notice.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  content.querySelector('[data-action="next-question"]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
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
      // Keep context above questions and long saved titles if it fits.
      if (heading.closest('.mq-question-body, .mq-history-reader')) {
        const block = heading.offsetHeight > content.clientHeight ? 'start' : 'nearest';
        heading.scrollIntoView({ block, behavior: 'instant' });
      }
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
    // A direct link replaces the startup panel. Starting transparent would
    // briefly expose the underlying catalog and local history before paint.
    const initial = panel.ownerDocument.getElementById('mq-candidate-boot');
    panel.classList.add(initial ? 'modal-active' : 'modal-enter');
    document.body.style.overflow = 'hidden';
    focusHeading();
    if (initial) return;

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
      // The draft lookup and saved history move with the catalog grid too.
      if (trigger?.matches('.mq-product :is(.mq-test[data-test-id], #mq-find-drafts, [data-action="candidate-history"])')) {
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
