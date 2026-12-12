import { listCandidateTests } from './productContent.js';
import { renderCandidateResult } from './productView.js';

export function createCandidateReportPresentation(modalContent, focusHeading) {
  function show(attempt, focusSelector = '') {
    attempt.screen = 'report';
    attempt.includeResult = false;
    const relatedTests = listCandidateTests().filter(test => test.id !== attempt.test.id);
    renderCandidateResult(attempt.test, attempt.report, modalContent, {
      saved: Boolean(attempt.saved),
      notice: attempt.reportNotice,
      relatedTests,
    });
    const target = focusSelector && modalContent.querySelector(focusSelector);
    if (target) target.focus();
    else focusHeading();
  }

  function jumpToWinner(attempt, winnerKey) {
    if (attempt.screen !== 'report') return;
    const entries = modalContent.querySelectorAll('[data-result-key]');
    const entry = Array.from(entries).find(item => item.dataset.resultKey === winnerKey);
    const heading = entry?.querySelector('[data-result-heading]');
    if (heading) {
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    }
  }

  function goToTop(attempt) {
    if (attempt.screen !== 'report') return;
    focusHeading();
    modalContent.scrollTop = 0;
  }

  function goToActions(attempt) {
    if (attempt.screen !== 'report') return;
    const action = modalContent.querySelector('.mq-report-tools button, [data-action="restart-test"]');
    action?.focus({ preventScroll: true });
    action?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  return { show, jumpToWinner, goToTop, goToActions };
}
