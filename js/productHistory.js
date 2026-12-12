import { hasCandidateSummary, observeCandidateHistory, removeCandidateSummaries, readCandidateHistory } from './productStorage.js';
import { renderCandidateHistory } from './productView.js';

// Update just the save receipt. A background tab must not reset scroll, keyboard
// focus, an open explanation or the user's choice on the share screen.
function reconcileSavedReport(attempt, modalContent, history) {
  if (!attempt?.saved || hasCandidateSummary(attempt.report, history)) return;
  attempt.saved = false;
  attempt.reportNotice = '其他页面已更新本机历史。这份结果可以重新保存。';
  if (attempt.screen !== 'report') return;
  const save = modalContent.querySelector('[data-action="candidate-save"]');
  if (save) {
    save.disabled = false;
    save.textContent = '保存结果摘要';
  }
  const status = modalContent.querySelector('.mq-report-tools [role="status"]');
  if (status) status.textContent = attempt.reportNotice;
}

// A legacy or conflicting list may contain more than one row for the same
// test. Preserve the order that was actually displayed, including duplicates.
function historyRows(records) {
  const counts = new Map();
  const rows = records.map(record => {
    const ordinal = counts.get(record.testId) ?? 0;
    counts.set(record.testId, ordinal + 1);
    return { record, ordinal };
  });
  return rows.map(row => ({ ...row, count: counts.get(row.record.testId) }));
}

function sameRow(matches, row) {
  return matches.length === row.count &&
    JSON.stringify(matches[row.ordinal]) === JSON.stringify(row.record);
}

export function mountCandidateHistory(container, openRecord, lifecycle, modalContent) {
  if (!container) return () => {};
  let notice = '';
  let observing = false;
  const readers = new WeakMap();
  const entries = new WeakMap();
  let displayedHistory = null;

  function reconcileReader({ records, readable, partial }) {
    const reader = modalContent.querySelector('.mq-history-reader');
    const previous = readers.get(reader);
    if (!previous) return;
    const matches = records.filter(row => row.testId === previous.record.testId);
    if (readable && !!partial === previous.partial && sameRow(matches, previous)) return previous;
    readers.delete(reader);
    const focused = reader.contains(document.activeElement);
    const heading = reader.querySelector('h2');
    heading.textContent = !readable ? '暂时无法读取摘要，请返回本机历史后重试。'
      : matches.length ? '这条摘要已在其他页面更新' : '这条摘要已在其他页面清除';
    heading.setAttribute('role', 'status');
    reader.replaceChildren(heading);
    if (focused) heading.focus({ preventScroll: true });
  }

  function refresh() {
    if (!observing) {
      observing = true;
      observeCandidateHistory(refresh);
    }
    const focused = container.contains(document.activeElement) ? document.activeElement : null;
    const history = readCandidateHistory({ forClear: true });
    const { records, readable, partial } = history;
    displayedHistory = history.raw ?? null;
    if (readable) reconcileSavedReport(lifecycle.current, modalContent, history);
    reconcileReader(history);
    const rows = historyRows(records);
    renderCandidateHistory(rows, container, {
      partial,
      notice: [notice, partial ? '有摘要无法识别，当前只显示能读取的记录，暂时不能保存或清除。'
        : readable ? '' : '当前浏览器无法读取本机历史。'].filter(Boolean).join(''),
    });
    container.querySelectorAll('[data-action="candidate-history"]').forEach((entry, i) =>
      entries.set(entry, { ...rows[i], partial: !!partial }));
    notice = '';
    if (focused) {
      const replacement = Array.from(container.querySelectorAll('button')).find(button =>
        button.dataset.action === focused.dataset.action && button.id === focused.id);
      (replacement ?? container.querySelector('h2'))?.focus({ preventScroll: true });
    }
  }

  container.addEventListener('click', async (event) => {
    const clear = event.target.closest('[data-action="candidate-clear-history"]');
    if (clear && !clear.disabled) {
      clear.disabled = true;
      notice = await removeCandidateSummaries(displayedHistory) ? '已清除本机历史。'
        : '未能清除。请核对当前列表后重试。';
      refresh();
      const heading = container.querySelector('h2');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus();
      }
      return;
    }
    const saved = event.target.closest('[data-action="candidate-history"]');
    if (!saved) return;
    const row = entries.get(saved);
    const { records, readable, partial } = readCandidateHistory();
    if (!row || !readable || !!partial !== row.partial ||
        !sameRow(records.filter(item => item.testId === row.record.testId), row)) {
      if (readable) notice = '本机历史已有变化，请核对后重新打开。';
      return refresh();
    }
    saved.focus({ preventScroll: true });
    const practices = openRecord(row.record, row.count === 1 && !partial);
    const reader = modalContent.querySelector('.mq-history-reader');
    if (reader) readers.set(reader, { ...row, practices });
  });

  modalContent.addEventListener('click', event => {
    const button = event.target.closest('[data-history-practice]');
    if (!button) return;
    // Recheck on activation, even when the other tab's event hasn't arrived.
    const current = reconcileReader(readCandidateHistory());
    if (!current) return;
    const reader = button.closest('.mq-history-reader');
    const opening = button.getAttribute('aria-expanded') === 'false';
    reader.querySelectorAll('[data-history-practice]').forEach((toggle, index) => {
      const show = opening && toggle === button;
      const body = toggle.nextElementSibling;
      toggle.setAttribute('aria-expanded', String(show));
      body.hidden = !show;
      body.textContent = show ? current.practices[index].action : '';
    });
    button.focus({ preventScroll: true });
    button.parentElement.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  });

  return refresh;
}
