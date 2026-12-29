const draftPrefix = 'mindquiz.p02-r01.draft.';
const historyKey = 'mindquiz.p02-r01.history';
const draftLifetime = 24 * 60 * 60 * 1000;
const versionKeys = ['content', 'scoring', 'report'];

function validVersion(version) {
  return version && versionKeys.every(key =>
    typeof version[key] === 'string' && version[key].length > 0 && version[key].length <= 100,
  );
}

// Exit may only expire the exact record that this attempt last saved or
// resumed. Opening the introduction still reviews the current record.
export function readCandidateDraft(test, expectedRaw) {
  const key = draftPrefix + test.id;
  try {
    const raw = localStorage.getItem(key);
    if (!raw || (expectedRaw !== undefined && raw !== expectedRaw)) return { draft: null, notice: '' };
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
        return { draft: { index, answers, raw }, expiresAt: record.expiresAt, notice: '' };
      }
    }
    // A read never deletes. Only a screen that actually reviews the stale
    // record may request cleanup, under the same lock as an explicit clear.
    const expired = Number.isFinite(record?.expiresAt) && record.expiresAt <= Date.now();
    return {
      draft: null, staleRaw: raw, notice: '正在核对本机进度…',
      async cleanup() {
        const result = await clearCandidateDraft(test, { raw });
        if (result === 'changed' || result === 'busy') return { retained: raw, notice: '本机进度正在使用或已经改变。请重新打开测试核对。' };
        if (result !== true) return { retained: raw, failed: true, notice: '未能清除旧进度。仍可答题，暂时无法保存进度。' };
        return expired && expectedRaw === raw
          ? { expiredHere: true, notice: '本机进度已过期。' }
          : { notice: '旧草稿已过期或与当前版本不符，请重新开始。' };
      },
    };
  } catch {
    return { draft: null, unavailable: true, notice: '当前浏览器无法读取草稿，可以直接开始。' };
  }
}

// A delayed event may describe an older change. Check the current bytes
// without parsing, expiring or otherwise writing the other page's draft.
export function candidateDraftChanged(event, test, cursor) {
  const key = draftPrefix + test.id;
  if (event.key !== null && event.key !== key) return false;
  try {
    return event.storageArea === localStorage && localStorage.getItem(key) !== cursor.raw;
  } catch {
    return true; // A failed read cannot substantiate the existing receipt.
  }
}

// Only the browser storage record is persistent. An attempt keeps the exact
// value it last saw, including expiry, and can only replace that version.
function updateDraft(test, cursor, next, accept) {
  if (!cursor || cursor.raw === undefined) return false;
  if (cursor.conflict) return 'changed';
  const key = draftPrefix + test.id;
  function matches() {
    // A previous lock can report a conflict after this request was started.
    if (cursor.conflict) return false;
    if (localStorage.getItem(key) === cursor.raw) return true;
    // A new call can arrive before the lock manager delivers this result.
    cursor.conflict = true;
    return false;
  }
  function commit() {
    // A report can be dismissed while this batch waits for the lock.
    // Check at mutation time, including when replacing a queued save.
    if (accept && !accept()) return false;
    if (!matches()) return 'changed';
    if (next !== null) localStorage.setItem(key, next);
    else if (cursor.raw !== null) {
      localStorage.removeItem(key);
      if (localStorage.getItem(key) !== null) return false;
    }
    cursor.raw = next;
    return true;
  }

  // A fast selection followed by Next or Back can arrive during our own
  // write. Keep just the latest snapshot and apply it under that same lock.
  if (cursor.batch) {
    const batch = cursor.batch;
    batch.commit = commit;
    if (batch.holding && batch.result !== 'changed') batch.flush();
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
    },
  };
  cursor.batch = batch;
  async function write() {
    const locks = globalThis.navigator?.locks;
    if (!locks) {
      // Synchronous fallback. A second call needs its own receipt even
      // before the microtask returning this result has run.
      delete cursor.batch;
      batch.flush();
      return batch.result;
    }
    // Do not queue a second page behind a competing writer. Its storage
    // cache may still contain the preceding version when a lock is granted.
    const result = await locks.request(key, { mode: 'exclusive', ifAvailable: true }, async lock => {
      // Missing this lock says nothing about the bytes. Stop this attempt
      // to write, but let an explicit retry compare the same original value.
      if (!lock) return 'busy';
      // A refused operation does not release the lock. Only a new request
      // may try again, comparing bytes again. A conflict ends all writes.
      batch.holding = true;
      batch.flush();
      if (batch.result === true) await new Promise(resolve => setTimeout(resolve, 16));
      batch.holding = false;
      delete cursor.batch;
      if (batch.result !== true) return batch.result;
      return matches() ? true : 'changed';
    });
    // The lock is released before its result reaches us. Another page can
    // change the bytes while our UI still treats storage events as pending.
    if (result !== true) return result;
    return matches() ? true : 'changed';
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

export function clearCandidateDraft(test, cursor, accept = () => true) {
  return updateDraft(test, cursor, null, accept);
}

export function observeCandidateDrafts(ids, retract) {
  const keys = new Set(ids.map(id => draftPrefix + id));
  window.addEventListener('storage', event => {
    if (event.key !== null && !keys.has(event.key)) return;
    try {
      if (event.storageArea !== localStorage) return;
    } catch {
      // A denied read cannot justify leaving the list visible.
    }
    retract();
  });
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

// Exact public actions from a9c5c2b, 88f2ebd, 1b5d9db, c0a22d7, 40796d0 and c4137a1. These editions are only for reading
// summaries, never for reconstructing answers or authorizing a new save.
function freezePracticeEdition(id, name, versions, results) {
  for (const result of Object.values(results)) Object.freeze(result);
  return Object.freeze({ id, name, versions: Object.freeze(versions), results: Object.freeze(results) });
}

const happinessPractices = Object.freeze({
  relational: { name: '连接与陪伴', action: '如果想再试一次，这周问候一个你想联系的人，发一句无需及时回复的话。' },
  achievement: { name: '推进与完成', action: '愿意的话，挑一件十五分钟内能做到的小事，结束后想一想自己想保留哪一步。' },
  freedom: { name: '探索与选择', action: '愿意的话，为一次散步或休息自己挑时间、地点或路线。只改一项就行。' },
  serenity: { name: '安静与舒缓', action: '如果今天有余力，可以留十分钟慢慢喝杯水或听一首歌。也可以先不安排。' },
});

const previousPracticeEditions = Object.freeze([
  ...[2, 3].map(revision => freezePracticeEdition('spirit-animal', '你的灵魂动物是什么？', {
    content: 'spirit-animal-p02-r01-content-v1',
    scoring: 'p02-r01-weighted-highest-ties-v1',
    report: `spirit-animal-p02-r02-report-v${revision}`,
  }, {
    wolf: { name: '狼', action: '下次约朋友出门，试着确认一个大家都能到的时间，并给迟到的人留一个会合点。' },
    eagle: { name: '鹰', action: '给两个待选计划各写一句「一周后我希望看到什么」，再给更贴近的一项写下第一步。' },
    bear: { name: '熊', action: '排满的一天里，选一件可以挪后的事，把腾出的时间留给一顿饭或一小段休息。' },
    fox: { name: '狐狸', action: '下次一个小计划卡住，问一句「除了等回复，我还能找谁确认？」只试一条备选。' },
    owl: { name: '猫头鹰', action: '回一条有歧义的消息前，试着问「你说的调整，指时间还是分工？」' },
    dolphin: { name: '海豚', action: '下次同行意见不一，试着每人问一个最想保留的环节，再选一件大家能一起做的事。' },
    deer: { name: '鹿', action: '朋友倾诉到一半停下来时，可以问「你想接着说，还是先歇一会儿？」' },
    leopard: { name: '豹', action: '挑一个卡住的小计划，花五分钟做一个可删掉的草稿，然后决定要不要继续。' },
    butterfly: { name: '蝴蝶', action: '给一个周末习惯只换一个元素，比如和同一位朋友改去没走过的一段路。' },
    turtle: { name: '龟', action: '把一件费力的事切成今天能完成的一段，提前写好「做到哪里就可以停」。' },
    lion: { name: '狮子', action: '小组卡住时，试说「我提一个起点，大家先说哪部分最需要改？」' },
    snake: { name: '蛇', action: '信息不足又有人催回复时，试说「我还要核对一件事，今晚给你回复」。' },
  })),
  ...[2, 3, 4].map(revision => freezePracticeEdition('communication-style', '你的沟通风格是什么？', {
    content: 'communication-style-p02-r01-content-v1',
    scoring: 'p02-r01-weighted-highest-ties-v1',
    report: `communication-style-p02-r02-report-v${revision}`,
  }, {
    direct: { name: '先讲重点', action: '下次群里需要定分工，可以说「我先整理出一页提纲，今晚发。你最担心哪一步？」' },
    analytical: { name: '先核对信息', action: '看到两份记录不一致时，可以说「我这份写的是周四。我们先对一下日期，再决定按哪份安排？」' },
    expressive: { name: '先说感受与意图', action: '可以说「我有点担心时间太紧，因为人数还没确认。我们先确认谁能来吗？」' },
    amiable: { name: '先听清彼此需求', action: '可以问「现在你想我先听一会儿，还是一起想一个下一步？」' },
  })),
  ...[1, 2, 3, 4].map(revision => freezePracticeEdition('happiness-source', '你的幸福感来源于什么？', {
    content: 'happiness-source-p02-r01-content-v1',
    scoring: 'p02-r01-weighted-highest-ties-v1',
    report: `happiness-source-p02-r02-report-v${revision}`,
  }, happinessPractices)),
  freezePracticeEdition('ei-person', '什么样的社交方式让你恢复精力？', {
    content: 'ei-person-p03-r01-content-v1',
    scoring: 'ei-person-p03-r01-scoring-v1',
    report: 'ei-person-p03-r01-report-v1',
  }, {
    solo: { name: '先留一点自己的时间', action: '今天在一段活动或聊天结束后，试着先安静五分钟，再决定要不要回下一条消息。' },
    familiar: { name: '和熟悉的人待一会儿', action: '今天找一个你想联系的人，问问能否散十分钟的步，或简单互发两条消息。' },
    open: { name: '轻松接触一点新鲜感', action: '今天找一处可以随时离开的公共活动或开放交流，给自己十分钟随意听听。' },
    mixed: { name: '把恢复分成两段', action: '今天试一个两段式小休息。五分钟自己待着，另留五分钟给轻松的交流，两段顺序由你定。' },
  }),
  ...[1, 2].map(revision => freezePracticeEdition('meeting-role', '团队协作时，你愿意先做什么？', {
    content: 'meeting-role-p03-r01-content-v1',
    scoring: 'meeting-role-p03-r01-scoring-v1',
    report: `meeting-role-p03-r01-report-v${revision}`,
  }, {
    framing: { name: '明确议题', action: '下次碰头前写一句「今天想定下的是___」，请同伴确认有没有需要改的地方。' },
    alternatives: { name: '提出备选', action: '写下两条都能尝试的路线，各补一行「先要准备什么」，请小组先比较一项差别。' },
    verification: { name: '核实信息', action: '挑一条会影响下一步的说法，记入「有出处」或「待核对」。需要核对时，再给它写一个复查时间。' },
    coordination: { name: '协调需求', action: '问一位受影响的成员「现在还等谁确认哪件事？」记下需求、对接人和当前状态。' },
    handoff: { name: '落实交接', action: '把一项已经同意的事项记成「交付内容｜谁接收｜何时确认收到」，请接收方看一眼。' },
  })),
]);

// A tie gets all of its actions from a single matching edition or none at all.
const practiceTests = new Set(['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role']);
export function candidateHistoryPractices(record, test) {
  if (!practiceTests.has(test?.id) || record?.testId !== test.id || record.testName !== test.name ||
      !validVersion(record.version) || !Array.isArray(record.winners) || !record.winners.length) return [];
  const edition = previousPracticeEditions.find(item => item.versions.report === record.version.report) ?? test;
  if (edition.id !== test.id || record.testName !== edition.name || Object.keys(record.version).length !== versionKeys.length ||
      !versionKeys.every(key => Object.hasOwn(record.version, key) && record.version[key] === edition.versions[key])) return [];
  const practices = [];
  const seen = new Set();
  for (const winner of record.winners) {
    const key = winner?.key;
    if (typeof key !== 'string' || seen.has(key) || !Object.hasOwn(edition.results, key)) return [];
    const { name, action } = edition.results[key];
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
