import { observeCandidateHistory, removeCandidateSummaries, readCandidateHistory } from './productStorage.js';
import { renderCandidateHistory } from './productView.js';

// Update just the save receipt. A background tab must not reset scroll, keyboard
// focus, an open explanation or the user's choice on the share screen.
function reconcileSavedReport(attempt, modalContent, records) {
  if (!attempt?.saved) return;
  const row = records.find(record => record.testId === attempt.test.id);
  const { winners, version } = attempt.report;
  if (row && row.winners.length === winners.length &&
      row.winners.every(({ key, name }, i) => key === winners[i].key && name === winners[i].name) &&
      Object.keys(version).every(key => row.version[key] === version[key])) return;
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

export function mountCandidateHistory(container, openRecord, lifecycle, modalContent) {
  if (!container) return () => {};
  let notice = '';
  let observing = false;
  const readers = new WeakMap();

  function reconcileReader(records) {
    const reader = modalContent.querySelector('.mq-history-reader');
    const previous = readers.get(reader);
    if (!previous) return;
    const current = records.find(row => row.testId === previous.testId);
    if (JSON.stringify(current) === JSON.stringify(previous)) return;
    readers.delete(reader);
    const focused = reader.contains(document.activeElement);
    const heading = reader.querySelector('h2');
    heading.textContent = current ? '这条摘要已在其他页面更新' : '这条摘要已在其他页面清除';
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
    const { records, readable } = readCandidateHistory();
    if (readable) {
      reconcileSavedReport(lifecycle.current, modalContent, records);
      reconcileReader(records);
    }
    renderCandidateHistory(records, container, {
      notice: notice || (readable ? '' : '当前浏览器无法读取本机历史。'),
    });
    notice = '';
    if (focused) {
      const replacement = Array.from(container.querySelectorAll('button')).find(button =>
        button.dataset.action === focused.dataset.action && button.dataset.recordId === focused.dataset.recordId);
      (replacement ?? container.querySelector('h2'))?.focus({ preventScroll: true });
    }
  }

  container.addEventListener('click', async (event) => {
    const clear = event.target.closest('[data-action="candidate-clear-history"]');
    if (clear && !clear.disabled) {
      clear.disabled = true;
      notice = await removeCandidateSummaries() ? '已清除本机历史。' : '暂时无法清除本机历史，请稍后重试。';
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
    const { records } = readCandidateHistory();
    const record = records.find(item => item.testId === saved.dataset.recordId);
    if (!record) return refresh();
    saved.focus({ preventScroll: true });
    openRecord(record);
    const reader = modalContent.querySelector('.mq-history-reader');
    if (reader) readers.set(reader, record);
  });

  return refresh;
}
