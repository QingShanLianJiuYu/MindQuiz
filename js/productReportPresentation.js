import { reportJumpTarget } from './quizModal.js';
import { listCandidateTests } from './productContent.js';
import { renderCandidateResult } from './productView.js';

export function createCandidateReportPresentation(modalContent, focusHeading, revealLookup = () => {}) {
  // Recommendation previews reuse the same report object. Keep only section
  // names for its lifetime, separate from summaries, answers and card consent.
  const reading = new WeakMap();
  // The warning belongs to this report, independent of summary receipts.
  // Keep no draft bytes when the user previews a recommended test.
  const clearWarnings = new WeakMap();

  // Keep the chosen line only for the life of this report. Each change
  // gets a distinct identity, even if the reader switches away and back.
  const practice = new WeakMap();

  function preparePractice(winner, lines) {
    const entry = [...modalContent.querySelectorAll('[data-result-key]')]
      .find(node => node.dataset.resultKey === winner.key);
    const picker = entry.querySelector(winner.steps ? '.mq-team-step' : winner.breaks ? '.mq-break-choice' : '.mq-conversation');
    if (!picker) return;
    function display(line) {
      const cue = entry.querySelector('[data-practice-choice]');
      const shown = winner.evidence.some(item => item.optionId === line.optionId);
      const choice = winner.basis.contributions.find(row => row.optionId === line.optionId);
      cue.hidden = shown;
      cue.textContent = shown ? '' : `第 ${line.questionNumber} 题你选了「${choice.text.replace(/。$/, '')}」。`;
      for (const field of ['example', 'action', 'strength', 'limitation']) {
        if (Object.hasOwn(line, field)) entry.querySelector(`[data-report-block="${field}"] p`).textContent = line[field];
      }
      entry.querySelector('.mq-copy-action [role="status"]').textContent = '';
    }
    const previous = practice.get(winner);
    if (previous) {
      picker.value = previous.line.optionId;
      display(previous.line);
    }
    picker.addEventListener('change', () => {
      const line = lines.find(row => row.optionId === picker.value);
      if (!line) return;
      practice.set(winner, { line });
      display(line);
    });
  }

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
    for (const winner of attempt.report.winners) {
      const lines = winner.openings ?? winner.breaks ?? winner.steps;
      if (lines) preparePractice(winner, lines);
    }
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
    const choice = practice.get(winner);
    const sameLine = () => current() && choice === practice.get(winner);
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
      await navigator.clipboard.writeText(choice?.line.action ?? winner.action);
      if (sameLine()) message.textContent = '已复制';
    } catch {
      if (!sameLine()) return;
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

  function goToActions(attempt, winnerKey) {
    if (attempt.screen !== 'report') return;
    const target = reportJumpTarget(modalContent, winnerKey);
    if (!target) return;
    // Focus the current sentence, leaving copying for a separate action.
    if (winnerKey !== undefined) target.tabIndex = -1;
    target.focus({ preventScroll: true });
    const block = target.offsetHeight > modalContent.clientHeight ? 'start' : 'center';
    target.scrollIntoView({ block, behavior: 'instant' });
  }

  return { show, remember, jumpToWinner, copyAction, goToTop, goToActions };
}
