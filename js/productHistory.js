import { trackConfirmationPresses, consumeRepeatedClear } from './quizModal.js';
import { readCandidateDraft, observeCandidateDrafts, candidateHistoryPractices, hasCandidateSummary, observeCandidateHistory, removeCandidateSummaries, readCandidateHistory } from './productStorage.js';
import { getCandidateTest } from './productContent.js';
import { localSummaryText, renderCandidateHistory, renderRemovalPrompt } from './productView.js';

const unverifiedSummary = '暂时无法确认这份摘要是否还在本机。请稍后核对历史或重试保存。';

// Update just the save receipt. A background tab must not reset scroll, keyboard
// focus, an open explanation or the user's choice on the share screen.
function reconcileSavedReport(attempt, modalContent, history) {
  if (!attempt?.saved || hasCandidateSummary(attempt.report, history)) return;
  attempt.saved = false;
  attempt.reportNotice = !history.readable || history.partial
    ? unverifiedSummary
    : '其他页面已更新本机历史。这份结果可以重新保存。';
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
function historyRows(records, partial) {
  const counts = new Map();
  const rows = records.map(record => {
    const ordinal = counts.get(record.testId) ?? 0;
    counts.set(record.testId, ordinal + 1);
    return { record, ordinal };
  });
  return rows.map((row, index) => {
    const { record } = row;
    const count = counts.get(record.testId);
    const practices = count === 1 && !partial ? candidateHistoryPractices(record, getCandidateTest(record.testId)) : [];
    return { ...row, index, count, practices, partial: !!partial };
  });
}

function sameRow(matches, row) {
  return matches.length === row.count &&
    JSON.stringify(matches[row.ordinal]) === JSON.stringify(row.record);
}

// Internal catalogs also contain memory-only activities. Opening the history
// must not probe those keys, enumerate storage, or even read these five.
const draftIds = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];

function draftRow(test, raw) {
  return {
    name: test.name,
    currentId: () => readCandidateDraft(test, raw).draft ? test.id : null,
  };
}

export function findCandidateDrafts() {
  const result = { rows: [], expiresAt: null, unavailable: false, stale: false };
  for (const id of draftIds) {
    const test = getCandidateTest(id);
    if (!test) continue;
    const reading = readCandidateDraft(test);
    if (reading.draft) {
      result.rows.push(draftRow(test, reading.draft.raw));
      result.expiresAt = Math.min(result.expiresAt ?? Infinity, reading.expiresAt);
    } else if (reading.unavailable) result.unavailable = true;
    else if (reading.staleRaw !== undefined) result.stale = true;
  }
  return result;
}

// A history update can even replace the focused control while Space is
// held. Remember the close intent for that lookup until a new press.
function trackLookupClose(root, selector) {
  let closingSpace = false;
  const pointer = new WeakSet();
  const expanded = button => button?.getAttribute('aria-expanded') === 'true';
  root.addEventListener('keydown', event => {
    if (event.key === ' ' && !event.repeat) closingSpace = expanded(event.target.closest(selector));
  });
  root.addEventListener('keyup', event => {
    if (event.key !== ' ') return;
    const button = event.target.closest(selector);
    if (closingSpace && button && !expanded(button)) event.preventDefault();
    closingSpace = false;
  });
  root.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    const button = event.target.closest(selector);
    if (expanded(button)) pointer.add(button);
    else if (button) pointer.delete(button);
  });
  root.addEventListener('pointercancel', event => pointer.delete(event.target));
  // Keyboard and assistive activation without a pointer are independent.
  return (button, event) => event.detail > 0 && pointer.delete(button);
}

function bindDraftLookup(container, modalContent, openIntro) {
  const closing = trackLookupClose(container, '[data-action="candidate-find-drafts"]');
  let active;
  const toggle = () => container.querySelector('[data-action="candidate-find-drafts"]');
  const output = () => container.querySelector('#mq-draft-results');

  function dismiss(message = '', focus = false) {
    if (!active) return;
    clearTimeout(active.timer);
    active = null;
    const button = toggle();
    const panel = output();
    button.setAttribute('aria-expanded', 'false');
    button.textContent = '查找本机进度';
    if (focus || panel.contains(document.activeElement)) button.focus({ preventScroll: !focus && document.hidden });
    panel.replaceChildren();
    panel.hidden = true;
    container.querySelector('#mq-draft-message').textContent = message;
  }

  function reveal() {
    const { rows, expiresAt, unavailable, stale } = findCandidateDrafts();
    const targets = new Map();
    const panel = output();
    for (const row of rows) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'mq-link';
      item.dataset.action = 'candidate-draft-intro';
      item.textContent = row.name;
      targets.set(item, row.currentId);
      panel.append(item);
    }
    const button = toggle();
    const message = container.querySelector('#mq-draft-message');
    message.textContent = [
      rows.length ? '选一项，先看介绍。' : '',
      unavailable ? '部分进度无法读取，请稍后再查。' : '',
      stale ? '已过期或无法识别的进度未列出。' : '',
      !rows.length && !stale && !unavailable ? '当前地址没有可续答的进度。换过端口时，请在原地址查找。' : '',
    ].join('');
    button.setAttribute('aria-expanded', 'true');
    button.textContent = '收起进度列表';
    panel.hidden = false;
    active = { targets };
    if (expiresAt !== null) {
      active.timer = setTimeout(() => dismiss('进度可能已过期，请重新查找。'),
        Math.min(2147483647, Math.max(0, expiresAt - Date.now())));
    }
    button.focus({ preventScroll: true });
    button.parentElement.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  // Invalidation is one-way. Only another explicit request can reveal names.
  observeCandidateDrafts(draftIds, () => dismiss('本机进度有变化，请重新查找。'));
  window.addEventListener('pagehide', () => dismiss());
  window.addEventListener('blur', () => dismiss());
  document.addEventListener('visibilitychange', () => { if (document.hidden) dismiss(); });
  modalContent.addEventListener('focusin', () => dismiss());
  return {
    dismiss,
    escape() {
      if (!active) return false;
      dismiss('', true);
      return true;
    },
    click(button, event) {
      if (button === toggle()) {
        const wasClosing = closing(button, event);
        if (active) dismiss('', true);
        else if (!wasClosing) reveal();
        return true;
      }
      const currentId = active?.targets.get(button);
      if (!currentId) {
        dismiss();
        return false;
      }
      const id = currentId();
      dismiss(id ? '' : '暂时无法确认这份进度，请重新查找。', true);
      if (id) openIntro(id);
      return true;
    },
  };
}

export function mountCandidateHistory(container, openRecord, lifecycle, modalContent, openIntro) {
  if (!container) return { refresh() {}, revealLookup() {} };
  const drafts = bindDraftLookup(container, modalContent, openIntro);
  const closingSummary = trackLookupClose(modalContent, '[data-check-summary]');
  let notice = '';
  let observing = false;
  const readers = new WeakMap();
  const entries = new WeakMap();
  let displayedHistory = null;
  let knownIds = new Set();
  let pending = null;
  let removing = false;
  const readPress = trackConfirmationPresses(container);

  // Keep a first-time report free of unnecessary controls. Once offered,
  // keep the button in place for this view, including when a row disappears.
  function revealLookup() {
    const attempt = lifecycle.current;
    if (attempt?.screen !== 'report' || (knownIds && !knownIds.has(attempt.test.id))) return;
    const check = modalContent.querySelector('.mq-summary-check');
    if (check) check.hidden = false;
  }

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

  function showLookup(button, message, expanded) {
    button.setAttribute('aria-expanded', String(expanded));
    button.textContent = expanded ? '收起本机摘要' : '核对本机历史';
    modalContent.querySelector('#mq-local-summary').textContent = message;
  }

  // The previous result is private. A storage event can revoke an open
  // comparison, but it must never reveal the next result automatically.
  function retractLookup() {
    const button = modalContent.querySelector('[data-check-summary]');
    if (!button) return;
    const output = modalContent.querySelector('#mq-local-summary');
    if (output.textContent) showLookup(button, '本机历史已刷新，请重新核对。', false);
  }

  function refresh() {
    if (!observing) {
      observing = true;
      observeCandidateHistory(refresh);
    }
    drafts.dismiss();
    const focused = container.contains(document.activeElement) ? document.activeElement : null;
    const previousRow = entries.get(focused);
    const history = readCandidateHistory({ forClear: true });
    const { records, readable, partial } = history;
    displayedHistory = history.raw ?? null;
    knownIds = readable && !partial ? new Set(records.map(row => row.testId)) : null;
    revealLookup();
    retractLookup();
    reconcileSavedReport(lifecycle.current, modalContent, history);
    reconcileReader(history);
    if (pending && !removing) notice = '本机历史已更新，已取消移除。请重新核对。';
    pending = null;
    const rows = historyRows(records, partial);
    renderCandidateHistory(rows, container, {
      partial, readable,
      notice: [notice, partial ? '有摘要无法识别，当前只显示能读取的记录，暂时不能保存或清除。'
        : readable ? '' : '当前浏览器无法读取本机历史。'].filter(Boolean).join(''),
    });
    container.querySelectorAll('[data-action="candidate-history"]').forEach((entry, i) => {
      entries.set(entry, rows[i]);
      const remove = entry.closest('li').querySelector('[data-action="candidate-remove-one"]');
      if (remove) entries.set(remove, rows[i]);
    });
    notice = '';
    if (focused) {
      // Do not move a destructive control onto another record during refresh.
      const replacement = Array.from(container.querySelectorAll('button')).find(button => {
        if (button.dataset.action !== focused.dataset.action) return false;
        if (['candidate-retry-history', 'candidate-find-drafts'].includes(button.dataset.action)) return true;
        if (button.dataset.action === 'candidate-history') return button.id === focused.id;
        const row = entries.get(button);
        return row?.count === 1 && previousRow?.count === 1 &&
          JSON.stringify(row.record) === JSON.stringify(previousRow.record);
      });
      const next = replacement ?? container.querySelector('h2');
      next?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    return history;
  }

  function cancelRemoval(refocus) {
    if (!pending) return;
    const { panel, button } = pending;
    pending = null;
    panel.remove();
    button.setAttribute('aria-expanded', 'false');
    if (refocus) button.focus();
  }

  container.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.repeat && event.target.closest('button')) {
      event.preventDefault();
      return;
    }
    if (removing || event.key !== 'Escape') return;
    if (!pending && !drafts.escape()) return;
    event.preventDefault();
    cancelRemoval(true);
  });

  container.addEventListener('click', async (event) => {
    const press = readPress(event);
    const button = event.target.closest('button');
    if (!button || removing) return;
    const { action } = button.dataset;
    if (action === 'candidate-retry-history') return refresh();
    if (action === 'candidate-remove-cancel') return cancelRemoval(true);
    if (action === 'candidate-remove-confirm') {
      if (!pending?.panel.contains(button)) return;
      if (consumeRepeatedClear(pending.opening, press)) {
        event.preventDefault();
        // Pointerdown may already have moved keyboard focus onto Confirm.
        pending.panel.querySelector('[data-action="candidate-remove-cancel"]').focus();
        return;
      }
      const { row, total, expected } = pending;
      removing = true;
      const removed = await removeCandidateSummaries(expected, row?.index ?? null);
      pending = null;
      removing = false;
      notice = !removed ? '未能移除。请核对当前列表后重试。'
        : row ? '已移除这条摘要。当前地址的其他摘要和续答进度未变。'
        : `已清除本机历史中当前地址的全部 ${total} 条摘要。续答进度保留。`;
      refresh();
      const status = container.querySelector('[role="status"]');
      status.focus({ preventScroll: true });
      status.scrollIntoView({ block: 'center', behavior: 'instant' });
      return;
    }
    if (button === pending?.button) return cancelRemoval(true);
    cancelRemoval(false);
    if (drafts.click(button, event)) return;
    if (action === 'candidate-clear-history' || action === 'candidate-remove-one') {
      const row = entries.get(button);
      if (action === 'candidate-remove-one' && !row) return;
      const total = container.querySelectorAll('[data-action="candidate-history"]').length;
      const panel = renderRemovalPrompt(button, row, total);
      pending = { panel, button, row, total, expected: displayedHistory, opening: press };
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
    openRecord(row.record, row.practices);
    const reader = modalContent.querySelector('.mq-history-reader');
    if (reader) readers.set(reader, row);
  });

  modalContent.addEventListener('click', event => {
    const lookup = event.target.closest('[data-check-summary]');
    if (lookup && modalContent.contains(lookup)) {
      const attempt = lifecycle.current;
      if (attempt?.screen !== 'report') return;
      const wasClosing = closingSummary(lookup, event);
      if (lookup.getAttribute('aria-expanded') === 'true') {
        showLookup(lookup, '', false);
      } else if (!wasClosing) {
        // Read once for both surfaces. Never reuse this as consent to replace.
        const history = refresh();
        if (attempt.reportNotice === unverifiedSummary && history.readable && !history.partial) {
          attempt.reportNotice = '已重新读取本机历史。本次核对没有保存或替换摘要。';
          modalContent.querySelector('.mq-report-tools [role="status"]').textContent = attempt.reportNotice;
        }
        showLookup(lookup, localSummaryText(history, attempt.test.id), history.readable && !history.partial);
      }
      lookup.focus({ preventScroll: true });
      lookup.parentElement.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      return;
    }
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

  return { refresh, revealLookup };
}
