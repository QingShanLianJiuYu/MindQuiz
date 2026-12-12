const draftPrefix = 'mindquiz.p02-r01.draft.';
const historyKey = 'mindquiz.p02-r01.history';
const draftLifetime = 24 * 60 * 60 * 1000;
const versionKeys = ['content', 'scoring', 'report'];

function validVersion(version) {
  return version && versionKeys.every(key =>
    typeof version[key] === 'string' && version[key].length > 0 && version[key].length <= 100,
  );
}

export function readCandidateDraft(test) {
  const key = draftPrefix + test.id;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { draft: null, notice: '' };
    let record;
    try {
      record = JSON.parse(raw);
    } catch {
      record = null;
    }
    const index = test.questions.findIndex(question => question.id === record?.questionId);
    if (index !== -1 && record.contentVersion === test.versions.content &&
        record.scoringVersion === test.versions.scoring &&
        Number.isFinite(record.expiresAt) && record.expiresAt > Date.now() &&
        record.choices && typeof record.choices === 'object' && !Array.isArray(record.choices)) {
      const answers = Object.entries(record.choices).map(([questionId, optionId]) => {
        const questionIndex = test.questions.findIndex(question => question.id === questionId);
        const optionIndex = test.questions[questionIndex]?.options.findIndex(option => option.id === optionId);
        return { questionIndex, optionIndex };
      });
      if (answers.every(({ questionIndex, optionIndex }) => questionIndex >= 0 && optionIndex >= 0)) {
        return { draft: { index, answers, raw }, notice: '' };
      }
    }
    if (localStorage.getItem(key) === raw) localStorage.removeItem(key);
    return { draft: null, notice: '旧草稿已过期或与当前版本不符，请重新开始。' };
  } catch {
    return { draft: null, notice: '当前浏览器无法读取草稿，可以直接开始。' };
  }
}

// Only the browser storage record is persistent. An attempt keeps the exact
// value it last saw, including expiry, and can only replace that version.
function updateDraft(test, cursor, next) {
  if (!cursor || cursor.raw === undefined) return false;
  if (cursor.conflict) return 'changed';
  const key = draftPrefix + test.id;
  function commit() {
    if (localStorage.getItem(key) !== cursor.raw) return 'changed';
    if (next !== null) localStorage.setItem(key, next);
    else if (cursor.raw !== null) localStorage.removeItem(key);
    cursor.raw = next;
    return true;
  }

  // A fast selection followed by Next or Back can arrive during our own
  // write. Keep just the latest snapshot and apply it under that same lock.
  if (cursor.batch) {
    const batch = cursor.batch;
    batch.commit = commit;
    if (batch.active) batch.flush();
    return batch.done;
  }
  const batch = {
    commit,
    flush() {
      try {
        this.result = this.commit();
      } catch {
        this.result = false;
      }
      this.active = this.result === true;
    },
  };
  cursor.batch = batch;
  async function write() {
    const locks = globalThis.navigator?.locks;
    if (!locks) {
      batch.flush();
      return batch.result;
    }
    // Do not queue a second page behind a competing writer. Its storage
    // cache may still contain the preceding version when a lock is granted.
    return locks.request(key, { mode: 'exclusive', ifAvailable: true }, async lock => {
      if (!lock) return 'changed';
      batch.flush();
      if (batch.active) await new Promise(resolve => setTimeout(resolve, 16));
      batch.active = false;
      delete cursor.batch;
      if (batch.result !== true) return batch.result;
      return localStorage.getItem(key) === cursor.raw ? true : 'changed';
    });
  }
  batch.done = write().catch(() => false).then(result => {
    if (result === 'changed') cursor.conflict = true;
    if (cursor.batch === batch) delete cursor.batch;
    return result;
  });
  return batch.done;
}

export function writeCandidateDraft(test, engine, cursor) {
  try {
    const choices = Object.fromEntries(engine.answers.map(({ questionIndex, optionIndex }) => {
      const question = test.questions[questionIndex];
      return [question.id, question.options[optionIndex].id];
    }));
    return updateDraft(test, cursor, JSON.stringify({
      contentVersion: test.versions.content,
      scoringVersion: test.versions.scoring,
      questionId: test.questions[engine.currentIndex].id,
      expiresAt: Date.now() + draftLifetime,
      choices,
    }));
  } catch {
    return false;
  }
}

export function clearCandidateDraft(test, cursor) {
  return updateDraft(test, cursor, null);
}

export function observeCandidateHistory(refresh) {
  window.addEventListener('storage', event => {
    if (event.key === historyKey || event.key === null) refresh();
  });
}

function validSummary(record) {
  return record && typeof record.testId === 'string' && typeof record.testName === 'string' &&
    Number.isFinite(Date.parse(record.completedAt)) && validVersion(record.version) &&
    Array.isArray(record.winners) && record.winners.length > 0 &&
    record.winners.every(winner => winner && typeof winner.key === 'string' && typeof winner.name === 'string');
}

export function readCandidateHistory({ forClear = false } = {}) {
  try {
    const raw = localStorage.getItem(historyKey);
    const entries = JSON.parse(raw ?? '[]');
    if (!Array.isArray(entries)) throw new TypeError('Invalid history');
    const records = entries.filter(validSummary);
    // Keep useful rows readable, but never rewrite or delete a filtered list.
    if (records.length !== entries.length) return { records, readable: true, partial: true };
    return forClear ? { records, readable: true, raw } : { records, readable: true };
  } catch {
    return { records: [], readable: false };
  }
}

// A history row may point at generic text in this edition. Never reconstruct
// an attempt, or use a partial match to pick one side of a tie.
const practiceTests = new Set(['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role']);
export function candidateHistoryPractices(record, test) {
  if (!practiceTests.has(test?.id) || record?.testId !== test.id || record.testName !== test.name ||
      !validVersion(record.version) || !versionKeys.every(key => record.version[key] === test.versions[key]) ||
      !Array.isArray(record.winners) || !record.winners.length) return [];
  const practices = [];
  const seen = new Set();
  for (const winner of record.winners) {
    const key = winner?.key;
    if (typeof key !== 'string' || seen.has(key) || !Object.hasOwn(test.results, key)) return [];
    const { name, action } = test.results[key];
    if (winner.name !== name || typeof action !== 'string' || !action.trim()) return [];
    seen.add(key);
    practices.push({ name, action });
  }
  return practices;
}

// A summary represents the winners and versions, never a particular answer sheet.
export function hasCandidateSummary(report, history = readCandidateHistory()) {
  const { records, partial } = history;
  if (partial) return false;
  const matches = records.filter(record => record.testId === report.testId);
  if (matches.length !== 1) return false;
  const [row] = matches;
  const { winners, version } = report;
  return Boolean(row && row.winners.length === winners.length &&
    row.winners.every(({ key, name }, i) => key === winners[i].key && name === winners[i].name) &&
    Object.keys(version).every(key => row.version[key] === version[key]));
}

// A replacement dialog covers one row only. Multiple rows are still readable,
// but a save must never remove all of them under that single confirmation.
export const ambiguousSummary = Symbol('ambiguous summary');
const partialHistory = Symbol('partial history');
const fullHistory = Symbol('full history');
const historyLimit = 30;

function snapshot(records, testId) {
  const matches = records.filter(item => item.testId === testId);
  if (matches.length > 1) return ambiguousSummary;
  if (!matches.length && records.length >= historyLimit) return fullHistory;
  return matches.length ? JSON.stringify(matches[0]) : null;
}

export function candidateSummarySnapshot(testId) {
  const { records, readable, partial } = readCandidateHistory();
  if (partial) return partialHistory;
  return readable ? snapshot(records, testId) : undefined;
}

// Every test shares one storage key. Never wait for a confirmation inside the lock.
// Older browsers can check for a changed record but cannot serialize across tabs.
async function withHistoryLock(write) {
  try {
    const locks = globalThis.navigator?.locks;
    if (!locks) return write();
    return await locks.request(historyKey, { mode: 'exclusive', ifAvailable: true },
      lock => lock ? write() : 'busy');
  } catch {
    return 'unavailable';
  }
}

export async function saveCandidateSummary(test, report, expected, active) {
  if (expected === undefined) return 'unavailable';
  if (expected === ambiguousSummary) return 'ambiguous';
  if (expected === partialHistory) return 'partial';
  if (expected === fullHistory) return 'full';
  // Let changes from the other page become visible after the native dialog.
  await new Promise(resolve => setTimeout(resolve, 0));
  return withHistoryLock(() => {
    if (!active()) return 'cancelled';
    let reason = 'unavailable';
    const saved = saveCandidateReport(test, report, current => {
      if (current === expected) return true;
      reason = 'conflict';
      return false;
    });
    return saved ? 'saved' : reason;
  });
}

export async function removeCandidateSummaries(expected = readCandidateHistory({ forClear: true }).raw, index = null) {
  return (await withHistoryLock(() => clearCandidateHistory(expected, index))) === true;
}

export function saveCandidateReport(test, report, accept = () => true) {
  if (!Array.isArray(report?.winners) || !report.winners.length ||
      report.testId !== test?.id || !validVersion(report.version) ||
      !versionKeys.every(key => report.version[key] === test?.versions?.[key])) return false;
  const { records, readable, partial } = readCandidateHistory();
  const current = snapshot(records, test.id);
  if (!readable || partial || current === ambiguousSummary || current === fullHistory || !accept(current)) return false;
  try {
    const summary = {
      testId: test.id,
      testName: test.name,
      winners: report.winners.map(({ key, name }) => ({ key, name })),
      version: report.version,
      completedAt: new Date().toISOString(),
    };
    if (!validSummary(summary)) return false;
    const updated = [summary, ...records.filter(record => record.testId !== test.id)];
    localStorage.setItem(historyKey, JSON.stringify(updated));
    return true;
  } catch {
    return false;
  }
}

function clearCandidateHistory(expected, index) {
  try {
    const { raw, records } = readCandidateHistory({ forClear: true });
    if (typeof expected !== 'string' || raw !== expected) return false;
    if (index === null) {
      localStorage.removeItem(historyKey);
    } else {
      // Index is meaningful only within the exact, complete list the user saw.
      if (!Number.isInteger(index) || index < 0 || index >= records.length || records.length < 2) return false;
      records.splice(index, 1);
      localStorage.setItem(historyKey, JSON.stringify(records));
    }
    return true;
  } catch {
    return false;
  }
}
