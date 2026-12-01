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

export function saveCandidateReport(test, report) {
  if (!Array.isArray(report?.winners) || !report.winners.length ||
      report.testId !== test?.id || !validVersion(report.version) ||
      !versionKeys.every(key => report.version[key] === test?.versions?.[key])) return false;
  const { records, readable } = readCandidateHistory();
  if (!readable) return false;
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
