import { trackConfirmationPresses, consumeRepeatedClear as consumeRepeat } from './quizModal.js';
import { candidatePublicUrl, downloadCandidateCard } from './productShare.js';
import { renderCandidateCopyFeedback, renderCandidateDownloadFeedback, renderCandidateShare } from './productView.js';

export function createCandidateShareActions(modalContent, { isCurrentAttempt, focusHeading, renderReport }) {
  const previews = new WeakMap();
  let latestCopy;
  let keyboardToggle;

  // A preview can put the consent label or Download under the same finger.
  // Intercept the label itself before it forwards a click to the checkbox.
  const readPress = trackConfirmationPresses(modalContent);
  // On return, the catalog exit can replace Back at the very same point.
  let transition;
  modalContent.addEventListener('keydown', () => { transition = undefined; }, true);
  modalContent.addEventListener('click', event => {
    const point = readPress(event);
    if (transition && modalContent.querySelector(transition.destination) && consumeRepeat(transition.point, point)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      modalContent.querySelector('[data-quiz-heading]')?.focus({ preventScroll: true });
      return;
    }
    const action = event.target.closest('[data-action]')?.dataset.action;
    const destination = action === 'candidate-share' ? '.mq-share-preview'
      : action === 'candidate-share-back' ? '.mq-report-heading' : null;
    transition = point && destination ? { point, destination } : undefined;
  }, true);

  // A checkbox can retain :focus-visible after Tab and then receive a
  // pointer tap. A click forwarded by its label can even have detail=0.
  modalContent.addEventListener('keydown', event => {
    keyboardToggle = event.key === ' ' && event.target.matches('[data-action="candidate-share-toggle"]')
      ? event.target : null;
  });
  modalContent.addEventListener('pointerdown', () => { keyboardToggle = null; }, true);

  // Keep the focused control and its explanation together when they fit.
  // Scroll only the open sheet, with room for the keyboard focus ring.
  function reveal(first, last) {
    if (!first || !last) return false;
    const panel = modalContent.getBoundingClientRect();
    const top = Math.max(0, panel.top) + 7;
    const bottom = Math.min(innerHeight, panel.bottom) - 7;
    const start = first.getBoundingClientRect().top;
    const end = last.getBoundingClientRect().bottom;
    if (end - start > bottom - top) return false;
    if (start < top) modalContent.scrollTop += start - top;
    else if (end > bottom) modalContent.scrollTop += end - bottom;
    return true;
  }

  function renderCurrentCandidateShare(attempt) {
    attempt.screen = 'share';
    const ensurePreview = renderCandidateShare(attempt.test, attempt.report, modalContent, {
      includeResult: Boolean(attempt.includeResult),
    });
    previews.set(modalContent.firstElementChild, ensurePreview);
  }

  function isCurrentShareView(attempt, view) {
    return isCurrentAttempt(attempt) && attempt.screen === 'share' && modalContent.firstElementChild === view;
  }

  return async function handleCandidateShareAction(action, target, attempt) {
    switch (action) {
      case 'candidate-share':
        attempt.includeResult = false;
        renderCurrentCandidateShare(attempt);
        focusHeading();
        break;
      case 'candidate-share-toggle': {
        // Never move the download button under a finger after a tap.
        const keyboard = keyboardToggle === target;
        keyboardToggle = null;
        attempt.includeResult = target.checked;
        renderCurrentCandidateShare(attempt);
        const toggle = modalContent.querySelector('[data-action="candidate-share-toggle"]');
        toggle.focus({ preventScroll: true });
        if (keyboard) {
          const label = toggle.closest('label');
          const button = modalContent.querySelector('[data-action="candidate-download"]');
          const scope = modalContent.querySelector('#mq-share-scope');
          if (!reveal(label, button) && !reveal(label, scope)) toggle.scrollIntoView({ block: 'nearest' });
        }
        break;
      }
      case 'candidate-share-back':
        renderReport(attempt, '[data-action="candidate-share"]');
        break;
      case 'candidate-copy-link': {
        const url = candidatePublicUrl(attempt.test.id);
        if (!url) return;
        const copyView = modalContent.firstElementChild;
        const request = {};
        latestCopy = request;
        let copied = false;
        try {
          await navigator.clipboard.writeText(url);
          copied = true;
        } catch {
          // Manual copying remains available in restricted browser contexts.
        }
        if (latestCopy !== request || !isCurrentShareView(attempt, copyView)) return;
        const focus = renderCandidateCopyFeedback(url, modalContent, copied);
        focus?.focus();
        if (!copied) focus?.select();
        break;
      }
      case 'candidate-download': {
        if (target.disabled) return;
        const includeResult = attempt.includeResult;
        const pendingView = modalContent.firstElementChild;
        renderCandidateDownloadFeedback(modalContent, { pending: true });
        const stillSharing = () => isCurrentShareView(attempt, pendingView);
        const previewCanvas = await previews.get(pendingView)();
        if (!stillSharing()) return;
        const downloaded = previewCanvas && await downloadCandidateCard(attempt.test, attempt.report, {
          includeResult,
          previewCanvas,
          shouldDownload: stillSharing,
        });
        if (!stillSharing()) return;
        renderCandidateDownloadFeedback(modalContent, { message: downloaded
          ? '图片已交给浏览器下载。' : '这次未能生成图片，请重试下载。' });
        const { activeElement, body } = modalContent.ownerDocument;
        if (activeElement === body || activeElement === target) {
          const box = target.getBoundingClientRect();
          target.focus({ preventScroll: true });
          if (box.bottom > 0 && box.top < innerHeight) {
            reveal(target, modalContent.querySelector('[data-candidate-download-feedback] [role="status"]'));
          }
        }
        break;
      }
    }
  };
}
