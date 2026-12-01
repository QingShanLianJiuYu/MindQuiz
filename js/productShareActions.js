import { candidatePublicUrl, downloadCandidateCard } from './productShare.js';
import { renderCandidateCopyFeedback, renderCandidateDownloadFeedback, renderCandidateShare } from './productView.js';

export function createCandidateShareActions(modalContent, { isCurrentAttempt, focusHeading, renderReport }) {
  function renderCurrentCandidateShare(attempt) {
    attempt.screen = 'share';
    renderCandidateShare(attempt.test, attempt.report, modalContent, {
      includeResult: Boolean(attempt.includeResult),
    });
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
      case 'candidate-share-toggle':
        attempt.includeResult = target.checked;
        renderCurrentCandidateShare(attempt);
        modalContent.querySelector('[data-action="candidate-share-toggle"]')?.focus();
        break;
      case 'candidate-share-back':
        renderReport(attempt, '[data-action="candidate-share"]');
        break;
      case 'candidate-copy-link': {
        const copyView = modalContent.firstElementChild;
        let copied = false;
        try {
          await navigator.clipboard.writeText(candidatePublicUrl(attempt.test.id));
          copied = true;
        } catch {
          // Manual copying remains available in restricted browser contexts.
        }
        if (!isCurrentShareView(attempt, copyView)) return;
        const focus = renderCandidateCopyFeedback(attempt.test.id, modalContent, copied);
        focus?.focus();
        if (!copied) focus?.select();
        break;
      }
      case 'candidate-download': {
        if (target.disabled) return;
        const includeResult = attempt.includeResult;
        const previewCanvas = modalContent.querySelector('.mq-share-preview canvas');
        const pendingView = modalContent.firstElementChild;
        renderCandidateDownloadFeedback(modalContent, { pending: true });
        const stillSharing = () => isCurrentShareView(attempt, pendingView);
        const downloaded = await downloadCandidateCard(attempt.test, attempt.report, {
          includeResult,
          previewCanvas,
          shouldDownload: stillSharing,
        });
        if (!stillSharing()) return;
        renderCandidateDownloadFeedback(modalContent, { message: downloaded
          ? '图片已交给浏览器下载。' : '这次未能生成图片，可以重试或复制测试链接。' });
        const { activeElement, body } = modalContent.ownerDocument;
        if (activeElement === body || activeElement === target) target.focus();
        break;
      }
    }
  };
}
