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
        return { draft: { index, answers }, notice: '' };
      }
    }
    localStorage.removeItem(key);
    return { draft: null, notice: '旧草稿已过期或与当前版本不符，请重新开始。' };
  } catch {
    return { draft: null, notice: '当前浏览器无法读取草稿，可以直接开始。' };
  }
}

export function writeCandidateDraft(test, engine) {
  try {
    const choices = Object.fromEntries(engine.answers.map(({ questionIndex, optionIndex }) => {
      const question = test.questions[questionIndex];
      return [question.id, question.options[optionIndex].id];
    }));
    localStorage.setItem(draftPrefix + test.id, JSON.stringify({
      contentVersion: test.versions.content,
      scoringVersion: test.versions.scoring,
      questionId: test.questions[engine.currentIndex].id,
      expiresAt: Date.now() + draftLifetime,
      choices,
    }));
    return true;
  } catch {
    return false;
  }
}

export function clearCandidateDraft(test) {
  try {
    localStorage.removeItem(draftPrefix + test.id);
    return true;
  } catch {
    return false;
  }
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

function snapshot(records, testId) {
  const record = records.find(item => item.testId === testId);
  return record ? JSON.stringify(record) : null;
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
  if (!readable || !accept(snapshot(records, test.id))) return false;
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
