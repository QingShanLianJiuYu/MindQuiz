import { removeCandidateSummaries, readCandidateHistory } from './productStorage.js';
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
    if (record) openRecord(record);
  });

  return refresh;
}
