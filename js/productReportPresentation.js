import { listCandidateTests } from './productContent.js';
import { renderCandidateResult } from './productView.js';

export function createCandidateReportPresentation(modalContent, focusHeading, revealLookup = () => {}) {
  // Recommendation previews reuse the same report object. Keep only section
  // names for its lifetime, separate from summaries, answers and card consent.
  const reading = new WeakMap();
  // The warning belongs to this report, independent of summary receipts.
  // Keep no draft bytes when the user previews a recommended test.
  const clearWarnings = new WeakMap();

  function sectionKey(section) {
    const entry = section.closest('[data-result-key], [data-near-key]');
    const direction = entry?.dataset.resultKey ?? entry?.dataset.nearKey ?? '';
    return direction + ':' + section.className;
  }

  function remember(attempt) {
    if (attempt?.screen !== 'report' || !attempt.report) return;
    const expanded = [...modalContent.querySelectorAll('details[open]')].map(sectionKey);
    if (expanded.length) reading.set(attempt.report, new Set(expanded));
    else reading.delete(attempt.report);
  }

  function show(attempt, focusSelector = '') {
    remember(attempt);
    attempt.screen = 'report';
    attempt.includeResult = false;
    const relatedTests = listCandidateTests().filter(test => test.id !== attempt.test.id);
    renderCandidateResult(attempt.test, attempt.report, modalContent, {
      saved: Boolean(attempt.saved),
      notice: attempt.reportNotice,
      relatedTests,
    });
    if (attempt.draftClearWarning) clearWarnings.set(attempt.report, attempt.draftClearWarning);
    const warning = clearWarnings.get(attempt.report);
    if (warning) {
      const note = document.createElement('p');
      note.className = 'mq-notice';
      note.dataset.draftClearWarning = '';
      note.setAttribute('role', 'status');
      note.textContent = warning;
      modalContent.querySelector('.mq-report-heading').after(note);
    }
    revealLookup();
    const expanded = reading.get(attempt.report);
    if (expanded) {
      for (const section of modalContent.querySelectorAll('details')) {
        if (expanded.has(sectionKey(section))) section.open = true;
      }
    }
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

  async function copyAction(attempt, button, isCurrentAttempt) {
    const current = () => isCurrentAttempt(attempt) && attempt.screen === 'report' && modalContent.contains(button);
    if (!current()) return;
    const key = button.closest('[data-result-key]')?.dataset.resultKey;
    const winner = attempt.report.winners.find(row => row.key === key);
    if (!winner?.personalAction) return;
    const block = button.closest('.mq-action-note');
    const message = block.querySelector('[role="status"]');
    // Serialize writes even across tied characters. A new render has its own controls.
    const buttons = modalContent.querySelectorAll('[data-action="candidate-copy-action"]');
    if (button.hasAttribute('aria-disabled')) return;
    for (const control of buttons) {
      control.setAttribute('aria-disabled', 'true');
      control.nextElementSibling.textContent = '';
    }
    button.focus({ preventScroll: true });
    const selection = window.getSelection();
    const initial = selection?.toString();
    message.textContent = '复制中';
    try {
      await navigator.clipboard.writeText(winner.action);
      if (current()) message.textContent = '已复制';
    } catch {
      if (!current()) return;
      message.textContent = '请手动复制';
      // A late permission response must not change another selection.
      if (document.activeElement === button && selection && selection.toString() === initial) {
        const range = document.createRange();
        range.selectNodeContents(block.querySelector('p'));
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } finally {
      for (const control of buttons) control.removeAttribute('aria-disabled');
    }
  }

  function goToTop(attempt) {
    if (attempt.screen !== 'report') return;
    focusHeading();
    modalContent.scrollTop = 0;
  }

  function goToActions(attempt) {
    if (attempt.screen !== 'report') return;
    const action = modalContent.querySelector('.mq-report-tools .mq-actions button, [data-action="restart-test"]');
    action?.focus({ preventScroll: true });
    action?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  return { show, remember, jumpToWinner, copyAction, goToTop, goToActions };
}
