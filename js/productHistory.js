import { clearCandidateHistory, readCandidateHistory } from './productStorage.js';
import { renderCandidateHistory } from './productView.js';

export function mountCandidateHistory(container, openRecord) {
  if (!container) return () => {};
  let notice = '';

  function refresh() {
    const { records, readable } = readCandidateHistory();
    renderCandidateHistory(records, container, {
      notice: notice || (readable ? '' : '当前浏览器无法读取本机历史。'),
    });
    notice = '';
  }

  container.addEventListener('click', (event) => {
    if (event.target.closest('[data-action="candidate-clear-history"]')) {
      notice = clearCandidateHistory() ? '已清除本机历史。' : '浏览器未允许清除本机历史。';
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
    if (record) openRecord(record);
  });

  return refresh;
}
