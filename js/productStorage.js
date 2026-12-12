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

export function readCandidateHistory() {
  try {
    const entries = JSON.parse(localStorage.getItem(historyKey) ?? '[]');
    if (!Array.isArray(entries)) throw new TypeError('Invalid history');
    const records = entries.filter(record => record && typeof record.testId === 'string' &&
      typeof record.testName === 'string' && Number.isFinite(Date.parse(record.completedAt)) &&
      validVersion(record.version) && Array.isArray(record.winners) && record.winners.length > 0 &&
      record.winners.every(winner => winner && typeof winner.key === 'string' && typeof winner.name === 'string'));
    return { records, readable: true };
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
export function hasCandidateSummary(report, records = readCandidateHistory().records) {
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

function snapshot(records, testId) {
  const matches = records.filter(item => item.testId === testId);
  if (matches.length > 1) return ambiguousSummary;
  return matches.length ? JSON.stringify(matches[0]) : null;
}

export function candidateSummarySnapshot(testId) {
  const { records, readable } = readCandidateHistory();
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

export async function removeCandidateSummaries() {
  return (await withHistoryLock(clearCandidateHistory)) === true;
}

export function saveCandidateReport(test, report, accept = () => true) {
  if (!Array.isArray(report?.winners) || !report.winners.length ||
      report.testId !== test?.id || !validVersion(report.version) ||
      !versionKeys.every(key => report.version[key] === test?.versions?.[key])) return false;
  const { records, readable } = readCandidateHistory();
  const current = snapshot(records, test.id);
  if (!readable || current === ambiguousSummary || !accept(current)) return false;
  try {
    const summary = {
      testId: test.id,
      testName: test.name,
      winners: report.winners.map(({ key, name }) => ({ key, name })),
      version: report.version,
      completedAt: new Date().toISOString(),
    };
    const updated = [summary, ...records.filter(record => record.testId !== test.id)].slice(0, 30);
    localStorage.setItem(historyKey, JSON.stringify(updated));
    return true;
  } catch {
    return false;
  }
}

export function clearCandidateHistory() {
  try {
    localStorage.removeItem(historyKey);
    return true;
  } catch {
    return false;
  }
}
