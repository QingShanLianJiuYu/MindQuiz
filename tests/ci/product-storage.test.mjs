import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { allTests } from '../../js/data.js';
import { buildCandidateReport, getCandidateTest } from '../../js/productContent.js';
import { bigFiveTest } from '../../js/productBigFive.js';
import { scoreScale } from '../../js/productScale.js';
import {
  candidateDraftChanged, clearCandidateDraft, readCandidateDraft, writeCandidateDraft,
  ambiguousSummary, candidateHistoryPractices, hasCandidateSummary,
  candidateSummarySnapshot, readCandidateHistory, removeCandidateSummaries, saveCandidateReport, saveCandidateSummary,
} from '../../js/productStorage.js';
import { TestEngine } from '../../js/tests.js';

const historyKey = 'mindquiz.p02-r01.history';
const quiz = getCandidateTest('communication-style');

function complete(candidate, choice = 0) {
  const engine = new TestEngine();
  engine.startTest(candidate);
  candidate.questions.forEach((_question, index) => {
    assert.equal(engine.selectAnswer(index, choice), true);
  });
  const report = buildCandidateReport(candidate, engine.calculateResult(), engine.answers);
  assert.ok(report?.winners.length);
  return report;
}

function useLocalStorage(context, existing = {}) {
  const entries = new Map(Object.entries(existing));
  const storage = {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key),
  };
  context.mock.method(storage, 'setItem');
  context.mock.method(storage, 'removeItem');
  const prior = globalThis.localStorage;
  globalThis.localStorage = storage;
  context.after(() => {
    if (prior === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prior;
  });
  return storage;
}

test('draft notifications compare current bytes without cleaning up, writing or trusting a delayed value', context => {
  const key = 'mindquiz.p02-r01.draft.' + quiz.id;
  const cursor = { raw: 'current' };
  const storage = useLocalStorage(context, { [key]: cursor.raw });
  const event = { storageArea: storage, key, newValue: 'stale' };
  assert.equal(candidateDraftChanged(event, quiz, cursor), false);
  assert.equal(candidateDraftChanged({ ...event, key: null }, quiz, cursor), false);
  storage.getItem = () => null;
  assert.equal(candidateDraftChanged({ ...event, storageArea: {} }, quiz, cursor), false);
  assert.equal(candidateDraftChanged({ ...event, key: null }, quiz, cursor), true);
  storage.getItem = () => { throw new Error('read denied'); };
  assert.equal(candidateDraftChanged({ ...event, key: historyKey }, quiz, cursor), false);
  assert.equal(candidateDraftChanged(event, quiz, cursor), true);
  assert.equal(storage.setItem.mock.callCount(), 0);
  assert.equal(storage.removeItem.mock.callCount(), 0);
  assert.deepEqual(cursor, { raw: 'current' });
});

function useLocks(context, request) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const value = request ? { locks: { request: context.mock.fn(request) } } : {};
  Object.defineProperty(globalThis, 'navigator', { value, configurable: true });
  context.after(() => {
    if (original) Object.defineProperty(globalThis, 'navigator', original);
    else delete globalThis.navigator;
  });
  return value.locks?.request;
}

test('rejects a report for another real catalog test before saving it', context => {
  const storage = useLocalStorage(context);
  const report = complete(getCandidateTest('happiness-source'));

  assert.equal(saveCandidateReport(quiz, report), false);
  assert.equal(storage.setItem.mock.callCount(), 0);
  assert.deepEqual(readCandidateHistory(), { records: [], readable: true });
});

test('rejects a research scale report without a weighted result', context => {
  const storage = useLocalStorage(context);
  const scaleReport = scoreScale(bigFiveTest, bigFiveTest.questions.map(({ id, options }) => ({
    questionId: id, optionId: options[2].id,
  })));
  assert.equal(scaleReport.kind, 'scale');
  assert.equal(saveCandidateReport(quiz, scaleReport), false);
  assert.equal(storage.setItem.mock.callCount(), 0);
});

test('rejects the legacy definition sharing the same slug', context => {
  const storage = useLocalStorage(context);
  const legacy = allTests.find(({ id }) => id === quiz.id);
  assert.ok(legacy);

  assert.equal(saveCandidateReport(legacy, complete(quiz)), false);
  assert.equal(storage.setItem.mock.callCount(), 0);
});

test('keeps existing older summaries readable and refuses stale new output', context => {
  const report = complete(quiz);
  const oldVersion = { ...report.version, report: 'older-candidate-report' };
  const oldRecord = {
    testId: quiz.id,
    testName: quiz.name,
    winners: report.winners.map(({ key, name }) => ({ key, name })),
    version: oldVersion,
    completedAt: '2026-12-01T00:00:00.000Z',
  };
  const legacyKey = 'quiz_site_history:guest';
  const legacyRecord = '[{"testId":"communication-style","resultKey":"direct"}]';
  const storage = useLocalStorage(context, {
    [historyKey]: JSON.stringify([oldRecord]),
    [legacyKey]: legacyRecord,
  });

  assert.deepEqual(readCandidateHistory(), { records: [oldRecord], readable: true });
  for (const key of Object.keys(report.version)) {
    const version = { ...report.version, [key]: `older-candidate-${key}` };
    assert.equal(saveCandidateReport(quiz, { ...report, version }), false);
  }
  assert.equal(storage.setItem.mock.callCount(), 0);
  assert.equal(saveCandidateReport(quiz, report), true);
  assert.equal(storage.setItem.mock.callCount(), 1);
  const { records } = readCandidateHistory();
  assert.equal(records.length, 1);
  assert.deepEqual(records[0].version, report.version);
  assert.deepEqual(records[0].winners, oldRecord.winners);
  assert.equal(storage.getItem(legacyKey), legacyRecord);
});

test('history practices require a complete, unambiguous match with the bundled edition', () => {
  const [first, second] = Object.keys(quiz.results);
  const winners = [first, second].map(key => ({ key, name: quiz.results[key].name }));
  const row = { testId: quiz.id, testName: quiz.name, version: quiz.versions, winners };
  const lookup = changes => candidateHistoryPractices({ ...row, ...changes }, quiz);
  assert.deepEqual(lookup({}), winners.map(({ name, key }) => ({ name, action: quiz.results[key].action })));
  assert.deepEqual(lookup({ testName: '旧题名' }), []);
  for (const key of Object.keys(quiz.versions)) {
    assert.deepEqual(lookup({ version: { ...quiz.versions, [key]: 'old' } }), []);
  }
  for (const invalid of [winners[0], null, { key: 'toString' }, { key: second, name: '另一项' }]) {
    assert.deepEqual(lookup({ winners: [winners[0], invalid] }), []);
  }
  assert.deepEqual(candidateHistoryPractices(row, null), []);
  assert.deepEqual(candidateHistoryPractices({ ...row, testId: 'other' }, { ...quiz, id: 'other' }), []);
});

// SHA-256 of JSON [key, name, action] rows sorted by key, extracted from
// a9c5c2b, 88f2ebd, 1b5d9db, c0a22d7, 40796d0, c4137a1, 969d6a4 and 6bdeba8. No current action is the source of an old one.
for (const [id, revision, digest] of [
  ['spirit-animal', 2, '34a33daf48604bda74a088f767776cb3742967d4b55e1783fb639e5b77b5021a'],
  ['spirit-animal', 3, '34a33daf48604bda74a088f767776cb3742967d4b55e1783fb639e5b77b5021a'],
  ['communication-style', 2, '5afb6cb7c7e3819ec8706dbd5e94deb5c959c740432454dbf1e4489362cf3203'],
  ['communication-style', 3, '5afb6cb7c7e3819ec8706dbd5e94deb5c959c740432454dbf1e4489362cf3203'],
  ['communication-style', 4, '5afb6cb7c7e3819ec8706dbd5e94deb5c959c740432454dbf1e4489362cf3203'],
  ['happiness-source', 1, '5a9da1c60b559b3768c7c00e56a9a903b0918af002a1e0cbf1f24d931f4747b1'],
  ['happiness-source', 2, '5a9da1c60b559b3768c7c00e56a9a903b0918af002a1e0cbf1f24d931f4747b1'],
  ['happiness-source', 3, '5a9da1c60b559b3768c7c00e56a9a903b0918af002a1e0cbf1f24d931f4747b1'],
  ['happiness-source', 4, '5a9da1c60b559b3768c7c00e56a9a903b0918af002a1e0cbf1f24d931f4747b1'],
  ['ei-person', 1, 'fc6cc041ea5fa3bf682a0ed1a9fe25c556e66a499551d316970a0caa4ab704a0'],
  ['meeting-role', 1, '04a8a67bc1154d513f42dee66bdb6ba955dbc4bee26912d656e537ddd0590e5a'],
  ['meeting-role', 2, '04a8a67bc1154d513f42dee66bdb6ba955dbc4bee26912d656e537ddd0590e5a'],
]) {
  const current = getCandidateTest(id);
  const counted = id === 'ei-person' || id === 'meeting-role';
  const series = counted ? 'p03-r01' : 'p02-r02';
  const currentRevision = id === 'meeting-role' ? 3 : counted ? 2 : id === 'spirit-animal' ? 4 : 5;
  const firstRevision = counted || id === 'happiness-source' ? 1 : 2;
  const version = {
    content: `${id}-${counted ? 'p03' : 'p02'}-r01-content-v1`,
    scoring: counted ? id + '-p03-r01-scoring-v1' : 'p02-r01-weighted-highest-ties-v1',
    report: `${id}-${series}-report-v${revision}`,
  };
  const winners = Object.keys(current.results).sort().map(key => ({ key, name: current.results[key].name }));
  const row = { testId: id, testName: current.name, version, winners, completedAt: '2026-12-01T00:00:00.000Z' };

  test(`${id} v${revision} reads every previous action independently of the current report without modifying history`, context => {
    const bytes = JSON.stringify([row]);
    const storage = useLocalStorage(context, { [historyKey]: bytes });
    const { records: [stored] } = readCandidateHistory();
    assert.deepEqual(stored, row);
    assert.deepEqual(current.versions, { ...version, report: `${id}-${series}-report-v${currentRevision}` });
    const archived = candidateHistoryPractices(stored, {
      ...current, get results() { assert.fail('Archived actions must come from their original edition'); },
    });
    assert.equal(archived.length, winners.length);
    const rows = archived.map(({ name, action }, i) => [winners[i].key, name, action]);
    assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'), digest);
    for (const [index, winner] of winners.entries()) {
      assert.deepEqual(candidateHistoryPractices({ ...stored, winners: [winner] }, current), [archived[index]]);
    }
    const tie = { ...stored, winners: [winners[1], winners[0]] };
    assert.deepEqual(candidateHistoryPractices(tie, current), [archived[1], archived[0]]);
    const revised = { ...stored, version: current.versions };
    const expected = archived.map((practice, index) =>
      id === 'happiness-source' && winners[index].key === 'relational'
        ? { ...practice, action: '如果愿意，这周可以给想联系的人发一句问候，告诉对方有空再回就好。' }
        : practice);
    assert.deepEqual(candidateHistoryPractices(revised, current), expected);
    assert.equal(hasCandidateSummary(revised), false);
    assert.equal(saveCandidateReport(current, stored), false);
    assert.equal(storage.setItem.mock.callCount(), 0);
    assert.equal(storage.removeItem.mock.callCount(), 0);
    assert.equal(storage.getItem(historyKey), bytes);
  });

  test(`${id} v${revision} rejects lookalike editions and a partially matching historical tie`, () => {
    const lookup = changes => candidateHistoryPractices({ ...row, ...changes }, current);
    for (const change of [
      { report: `${id}-${series}-report-v${firstRevision - 1}` },
      { report: `${id}-${series}-report-v${currentRevision + 1}` },
      { report: version.report + ' ' }, { content: version.content + '-copy' },
      { scoring: version.scoring + '-copy' }, { extra: 'unknown' },
    ]) assert.deepEqual(lookup({ version: { ...version, ...change } }), []);
    assert.deepEqual(lookup({ testId: 'other' }), []);
    const renamed = { ...current, name: current.name + '!' };
    assert.deepEqual(candidateHistoryPractices({ ...row, testName: renamed.name }, renamed), []);
    const [first, second] = winners;
    for (const invalid of [first, null, { ...second, name: first.name }, { ...second, key: 'constructor' }]) {
      assert.deepEqual(lookup({ winners: [first, invalid] }), []);
    }
  });
}

test('neither existing duplicates nor a second summary arriving during confirmation authorizes removal', async context => {
  const storage = useLocalStorage(context);
  useLocks(context);
  const report = complete(quiz);
  assert.equal(saveCandidateReport(quiz, report), true);
  const one = candidateSummarySnapshot(quiz.id);
  const row = JSON.parse(one);
  const both = JSON.stringify([row, { ...row, completedAt: '2026-12-01T00:00:00.000Z' }]);
  storage.setItem(historyKey, both);
  assert.equal(hasCandidateSummary(report), false);
  const duplicate = candidateSummarySnapshot(quiz.id);
  assert.equal(duplicate, ambiguousSummary);
  assert.equal(await saveCandidateSummary(quiz, report, duplicate, () => true), 'ambiguous');
  assert.equal(await saveCandidateSummary(quiz, report, one, () => true), 'unavailable');
  assert.equal(saveCandidateReport(quiz, report), false);
  assert.equal(storage.getItem(historyKey), both);
  assert.equal(storage.setItem.mock.callCount(), 2);
  assert.equal(storage.removeItem.mock.callCount(), 0);
  const other = getCandidateTest('happiness-source');
  assert.equal(saveCandidateReport(other, complete(other)), true);
  assert.equal(JSON.stringify(readCandidateHistory().records.slice(1)), both);
});

test('a guarded synchronous write requires the same summary, including absence', context => {
  const storage = useLocalStorage(context);
  const first = complete(quiz);
  const second = complete(quiz, 1);
  const matches = expected => current => current === expected;
  assert.equal(candidateSummarySnapshot(quiz.id), null);
  assert.equal(saveCandidateReport(quiz, first, matches(null)), true);
  const expected = candidateSummarySnapshot(quiz.id);
  assert.equal(expected, JSON.stringify(readCandidateHistory().records[0]));
  assert.equal(saveCandidateReport(quiz, second, matches(null)), false);
  assert.equal(saveCandidateReport(quiz, second, matches(expected)), true);
  const latest = storage.getItem(historyKey);
  assert.notEqual(candidateSummarySnapshot(quiz.id), expected);
  assert.equal(saveCandidateReport(quiz, first, matches(expected)), false);
  assert.equal(storage.getItem(historyKey), latest);
  assert.equal(storage.setItem.mock.callCount(), 2);
});

test('unreadable history is distinct from absence and cannot authorize a first save', async context => {
  const storage = useLocalStorage(context, { [historyKey]: '{' });
  useLocks(context);
  const expected = candidateSummarySnapshot(quiz.id);
  assert.equal(expected, undefined);
  assert.equal(await saveCandidateSummary(quiz, complete(quiz), expected, () => true), 'unavailable');
  assert.equal(storage.getItem(historyKey), '{');
  storage.removeItem(historyKey);
  assert.equal(await saveCandidateSummary(quiz, complete(quiz), expected, () => true), 'unavailable');
  assert.equal(storage.setItem.mock.callCount(), 0);
});

test('a clear compares the displayed bytes inside the lock and never retries a changed list', async context => {
  const storage = useLocalStorage(context);
  assert.equal(saveCandidateReport(quiz, complete(quiz)), true);
  const { raw } = readCandidateHistory({ forClear: true });
  const other = getCandidateTest('happiness-source');
  let latest;
  const request = useLocks(context, async (name, options, run) => {
    if (!latest) {
      assert.equal(saveCandidateReport(other, complete(other)), true);
      latest = storage.getItem(historyKey);
    }
    return run({ name });
  });
  assert.equal(await removeCandidateSummaries(raw), false);
  assert.equal(storage.removeItem.mock.callCount(), 0);
  assert.equal(storage.getItem(historyKey), latest);
  assert.equal(await removeCandidateSummaries(readCandidateHistory({ forClear: true }).raw), true);
  assert.equal(request.mock.callCount(), 2);
  assert.equal(storage.removeItem.mock.callCount(), 1);
});

test('single removal requires a valid index within the same complete list, even for duplicate test IDs', async context => {
  const storage = useLocalStorage(context);
  assert.equal(saveCandidateReport(quiz, complete(quiz)), true);
  const { raw, records: [original] } = readCandidateHistory({ forClear: true });
  const sibling = { ...original, completedAt: '2026-12-01T00:00:00.000Z' };
  const pair = JSON.stringify([sibling, original]);
  storage.setItem(historyKey, pair);
  for (const index of [-1, 0.5, '1', 2, NaN]) {
    assert.equal(await removeCandidateSummaries(pair, index), false);
  }
  assert.equal(await removeCandidateSummaries(raw, 0), false);
  assert.equal(storage.getItem(historyKey), pair);
  assert.equal(await removeCandidateSummaries(pair, 0), true);
  assert.equal(storage.getItem(historyKey), raw);
  assert.equal(await removeCandidateSummaries(raw, 0), false);
  assert.equal(storage.setItem.mock.callCount(), 3);
  assert.equal(storage.removeItem.mock.callCount(), 0);
});

test('a single deletion cannot retarget a row when the order changes while acquiring the lock', async context => {
  const storage = useLocalStorage(context);
  const other = getCandidateTest('happiness-source');
  assert.equal(saveCandidateReport(quiz, complete(quiz)), true);
  assert.equal(saveCandidateReport(other, complete(other)), true);
  const { raw, records } = readCandidateHistory({ forClear: true });
  const reordered = JSON.stringify(records.reverse());
  useLocks(context, async (name, options, run) => {
    storage.setItem(historyKey, reordered);
    return run({ name });
  });
  assert.equal(await removeCandidateSummaries(raw, 1), false);
  assert.equal(storage.getItem(historyKey), reordered);
  assert.equal(storage.setItem.mock.callCount(), 3);
  assert.equal(storage.removeItem.mock.callCount(), 0);
});

test('mixed unknown history is read-only, including a hidden sibling and a late invalid row', async context => {
  const storage = useLocalStorage(context);
  const report = complete(quiz);
  assert.equal(saveCandidateReport(quiz, report), true);
  const expected = candidateSummarySnapshot(quiz.id);
  const { raw, records: [original] } = readCandidateHistory({ forClear: true });
  const mixed = JSON.stringify([original, { ...original, version: { report: 'unknown' } }]);
  storage.setItem(historyKey, mixed);
  assert.deepEqual(readCandidateHistory({ forClear: true }), { records: [original], readable: true, partial: true });
  assert.equal(hasCandidateSummary(report), false);
  assert.equal(await removeCandidateSummaries(raw), false);
  assert.equal(await removeCandidateSummaries(), false);
  assert.equal(await saveCandidateSummary(quiz, report, expected, () => true), 'unavailable');
  assert.equal(await saveCandidateSummary(quiz, report, candidateSummarySnapshot(quiz.id), () => true), 'partial');
  const other = getCandidateTest('happiness-source');
  assert.equal(saveCandidateReport(other, complete(other)), false);
  assert.equal(storage.getItem(historyKey), mixed);
  assert.equal(storage.removeItem.mock.callCount(), 0);
  assert.equal(storage.setItem.mock.callCount(), 2);
});

test('an invalid new row or a 31st test cannot silently replace an existing record', async context => {
  const storage = useLocalStorage(context);
  const report = complete(quiz);
  assert.equal(saveCandidateReport(quiz, report), true);
  const original = readCandidateHistory().records[0];
  const rows = Array.from({ length: 30 }, (_, i) => ({ ...original, testId: 'unknown-' + i }));
  const full = JSON.stringify(rows);
  storage.setItem(historyKey, full);
  assert.equal(await saveCandidateSummary(quiz, report, candidateSummarySnapshot(quiz.id), () => true), 'full');
  assert.equal(saveCandidateReport(quiz, report), false);
  assert.equal(storage.getItem(historyKey), full);
  rows[0] = original;
  storage.setItem(historyKey, JSON.stringify(rows));
  assert.equal(saveCandidateReport(quiz, { ...report, winners: [{}] }), false);
  assert.equal(storage.getItem(historyKey), JSON.stringify(rows));
  assert.equal(saveCandidateReport(quiz, complete(quiz, 1)), true);
  assert.deepEqual(readCandidateHistory().records.slice(1), rows.slice(1));
});

test('an acquired lock cannot turn a denied local write or clear into success', async context => {
  const storage = useLocalStorage(context, { [historyKey]: '[]' });
  useLocks(context, async (name, options, run) => run({ name }));
  storage.setItem.mock.mockImplementation(() => { throw new Error('Quota exceeded'); });
  storage.removeItem.mock.mockImplementation(() => { throw new Error('Access denied'); });
  assert.equal(await saveCandidateSummary(quiz, complete(quiz), null, () => true), 'unavailable');
  assert.equal(await removeCandidateSummaries(), false);
  assert.equal(storage.setItem.mock.callCount(), 1);
  assert.equal(storage.removeItem.mock.callCount(), 1);
  assert.equal(storage.getItem(historyKey), '[]');
});

test('different tests and clear use one exclusive lock and preserve unrelated local data', async context => {
  const other = getCandidateTest('happiness-source');
  const draftKey = 'mindquiz.p02-r01.draft.' + quiz.id;
  const legacyKey = 'quiz_site_history:guest';
  const storage = useLocalStorage(context, { [draftKey]: 'draft', [legacyKey]: 'guest' });
  const writes = [];
  const request = useLocks(context, async (name, options, run) => {
    const result = await run({ name });
    writes.push([storage.setItem.mock.callCount(), storage.removeItem.mock.callCount()]);
    return result;
  });
  const save = candidate => saveCandidateSummary(candidate, complete(candidate), null, () => true);
  assert.equal(await save(quiz), 'saved');
  const expected = candidateSummarySnapshot(quiz.id);
  assert.equal(await save(other), 'saved');
  assert.equal(await saveCandidateSummary(quiz, complete(quiz, 1), expected, () => true), 'saved');
  const { records } = readCandidateHistory();
  assert.deepEqual(records.map(record => record.testId), [quiz.id, other.id]);
  assert.deepEqual(Object.keys(records[0]).sort(), ['completedAt', 'testId', 'testName', 'version', 'winners']);
  assert.equal(await removeCandidateSummaries(), true);
  assert.equal(storage.getItem(historyKey), null);
  assert.equal(storage.getItem(draftKey), 'draft');
  assert.equal(storage.getItem(legacyKey), 'guest');
  assert.deepEqual(writes, [[1, 0], [2, 0], [3, 0], [3, 1]]);
  for (const { arguments: [name, options] } of request.mock.calls) {
    assert.equal(name, historyKey);
    assert.equal(options.mode ?? 'exclusive', 'exclusive');
    assert.equal(options.ifAvailable, true);
  }
});

test('a competing first save before lock acquisition prevents a stale write', async context => {
  const storage = useLocalStorage(context);
  const other = complete(quiz, 1);
  useLocks(context, async (name, options, run) => {
    saveCandidateReport(quiz, other);
    return run({ name });
  });
  const expected = candidateSummarySnapshot(quiz.id);
  assert.equal(await saveCandidateSummary(quiz, complete(quiz), expected, () => true), 'conflict');
  assert.equal(storage.setItem.mock.callCount(), 1);
  assert.deepEqual(readCandidateHistory().records[0].winners.map(item => item.key), other.winners.map(item => item.key));
});

test('leaving a report while waiting for the lock cancels the pending save', async context => {
  const storage = useLocalStorage(context);
  let active = true;
  useLocks(context, async (name, options, run) => {
    active = false;
    return run({ name });
  });
  assert.equal(await saveCandidateSummary(quiz, complete(quiz), null, () => active), 'cancelled');
  assert.equal(storage.setItem.mock.callCount(), 0);
});

for (const outcome of ['busy', 'unavailable']) {
  test(`lock outcome "${outcome}" cannot trigger an unlocked write or clear`, async context => {
    const storage = useLocalStorage(context, { [historyKey]: '[]' });
    useLocks(context, async (name, options, run) => {
      if (outcome === 'busy') return run(null);
      throw new Error('Lock request denied');
    });
    assert.equal(await saveCandidateSummary(quiz, complete(quiz), null, () => true), outcome);
    assert.equal(await removeCandidateSummaries(), false);
    assert.equal(storage.setItem.mock.callCount(), 0);
    assert.equal(storage.removeItem.mock.callCount(), 0);
    assert.equal(storage.getItem(historyKey), '[]');
  });
}

test('without Web Locks a later task rechecks consent and cannot undo a clear', async context => {
  const storage = useLocalStorage(context);
  useLocks(context);
  const report = complete(quiz);
  assert.equal(await saveCandidateSummary(quiz, report, null, () => true), 'saved');
  const expected = candidateSummarySnapshot(quiz.id);
  const pending = saveCandidateSummary(quiz, complete(quiz, 1), expected, () => true);
  await Promise.resolve();
  storage.removeItem(historyKey);
  assert.equal(await pending, 'conflict');
  assert.equal(storage.getItem(historyKey), null);
  assert.equal(storage.setItem.mock.callCount(), 1);
  assert.equal(await saveCandidateSummary(quiz, report, null, () => true), 'saved');
  assert.equal(await removeCandidateSummaries(), true);
  assert.equal(storage.getItem(historyKey), null);
});

test('cooperating drafts capture the answer at input time and compare under the test lock', async context => {
  const key = 'mindquiz.p02-r01.draft.' + quiz.id;
  const storage = useLocalStorage(context);
  const callbacks = [];
  useLocks(context, (name, options, run) => {
    assert.equal(name, key);
    assert.equal(options.mode, 'exclusive');
    return new Promise(resolve => callbacks.push(() => resolve(run({ name }))));
  });
  const engine = new TestEngine();
  engine.startTest(quiz);
  engine.selectAnswer(0, 0);
  const cursor = { raw: null };
  const write = writeCandidateDraft(quiz, engine, cursor);
  engine.selectAnswer(0, 1);
  callbacks.shift()();
  assert.equal(await write, true);
  assert.equal(cursor.raw, storage.getItem(key));
  assert.equal(readCandidateDraft(quiz).draft.answers[0].optionIndex, 0);
  const stale = { raw: cursor.raw };
  const update = writeCandidateDraft(quiz, engine, cursor);
  callbacks.shift()();
  assert.equal(await update, true);
  const clear = clearCandidateDraft(quiz, stale);
  callbacks.shift()();
  assert.equal(await clear, 'changed');
  assert.equal(storage.getItem(key), cursor.raw);
  assert.equal(storage.removeItem.mock.callCount(), 0);
});

test('without Web Locks a stale tab neither overwrites nor resurrects a removed record', async context => {
  useLocks(context);
  const storage = useLocalStorage(context);
  const engine = new TestEngine();
  engine.startTest(quiz);
  const owner = { raw: null };
  assert.equal(await writeCandidateDraft(quiz, engine, owner), true);
  const stale = { raw: owner.raw };
  assert.equal(await writeCandidateDraft(quiz, engine, { raw: null }), 'changed');
  assert.equal(await clearCandidateDraft(quiz, owner), true);
  assert.equal(await writeCandidateDraft(quiz, engine, stale), 'changed');
  assert.equal(readCandidateDraft(quiz).draft, null);
  assert.equal(storage.setItem.mock.callCount(), 1);
  assert.equal(storage.removeItem.mock.callCount(), 1);
});

test('denied reads and failed writes leave the last good draft alone', async context => {
  const key = 'mindquiz.p02-r01.draft.' + quiz.id;
  const storage = useLocalStorage(context);
  const engine = new TestEngine();
  engine.startTest(quiz);
  const cursor = { raw: null };
  useLocks(context);
  assert.equal(await writeCandidateDraft(quiz, engine, cursor), true);
  const raw = cursor.raw;
  const deny = () => { throw new Error('denied'); };
  const get = context.mock.method(storage, 'getItem', deny);
  assert.equal(await clearCandidateDraft(quiz, cursor), false);
  get.mock.restore();
  storage.setItem.mock.mockImplementation(deny);
  assert.equal(await writeCandidateDraft(quiz, engine, cursor), false);
  assert.equal(storage.getItem(key), raw);
  assert.equal(cursor.raw, raw);
  assert.equal(storage.removeItem.mock.callCount(), 0);
});

test('a busy draft lock rejects changes without touching storage', async context => {
  const storage = useLocalStorage(context);
  context.mock.method(storage, 'getItem');
  useLocks(context, (key, options, run) => {
    assert.equal(options.ifAvailable, true);
    return run(null);
  });
  const engine = new TestEngine();
  engine.startTest(quiz);
  const cursor = { raw: null };
  assert.equal(await writeCandidateDraft(quiz, engine, cursor), 'busy');
  assert.equal(await clearCandidateDraft(quiz, cursor), 'busy');
  assert.equal(cursor.conflict, undefined);
  assert.equal(cursor.raw, null);
  assert.equal(storage.getItem.mock.callCount(), 0);
  assert.equal(storage.setItem.mock.callCount(), 0);
  assert.equal(storage.removeItem.mock.callCount(), 0);
});

test('a dismissed report cannot remove an earlier draft from a delayed batch', async context => {
  const key = 'mindquiz.p02-r01.draft.' + quiz.id;
  const storage = useLocalStorage(context, { [key]: 'previous' });
  let acquire;
  useLocks(context, (name, options, run) => new Promise(resolve => {
    acquire = () => resolve(run({ name }));
  }));
  const engine = new TestEngine();
  engine.startTest(quiz);
  const cursor = { raw: 'previous' };
  const save = writeCandidateDraft(quiz, engine, cursor);
  let viewing = true;
  assert.equal(clearCandidateDraft(quiz, cursor, () => viewing), save);
  viewing = false;
  acquire();
  assert.equal(await save, false);
  assert.equal(cursor.raw, 'previous');
  assert.equal(storage.getItem(key), cursor.raw);
  assert.equal(storage.removeItem.mock.callCount(), 0);
  assert.equal(storage.setItem.mock.callCount(), 0);
  const explicit = clearCandidateDraft(quiz, cursor);
  acquire();
  assert.equal(await explicit, true);
  assert.equal(storage.getItem(key), null);
});

test('fast edits and opting out share one in-flight lock and never recreate a cleared draft', async context => {
  const storage = useLocalStorage(context);
  const request = useLocks(context, (name, options, run) => run({ name }));
  const engine = new TestEngine();
  engine.startTest(quiz);
  const cursor = { raw: null };
  const first = writeCandidateDraft(quiz, engine, cursor);
  engine.selectAnswer(0, 1);
  const second = writeCandidateDraft(quiz, engine, cursor);
  const clear = clearCandidateDraft(quiz, cursor);
  assert.equal(first, second);
  assert.equal(first, clear);
  assert.equal(await clear, true);
  assert.equal(request.mock.callCount(), 1);
  assert.equal(storage.removeItem.mock.callCount(), 1);
  assert.equal(readCandidateDraft(quiz).draft, null);
});

test('an exit only clears its own expired draft and distinguishes refusal from removal', async context => {
  const key = 'mindquiz.p02-r01.draft.' + quiz.id;
  const expired = JSON.stringify({ contentVersion: quiz.versions.content, scoringVersion: quiz.versions.scoring,
    questionId: quiz.questions[0].id, choices: {}, expiresAt: Date.now() - 10 });
  const storage = useLocalStorage(context, { [key]: expired });
  assert.equal(readCandidateDraft(quiz, 'different').expiredHere, undefined);
  assert.equal(storage.removeItem.mock.callCount(), 0);
  storage.removeItem.mock.mockImplementationOnce(() => { throw new Error('refused'); });
  assert.equal((await readCandidateDraft(quiz, expired).cleanup()).expiredHere, undefined);
  assert.equal(storage.getItem(key), expired);
  assert.equal((await readCandidateDraft(quiz, expired).cleanup()).expiredHere, true);
  assert.equal(storage.getItem(key), null);
  assert.equal(readCandidateDraft(quiz, expired).expiredHere, undefined);
  assert.equal(storage.setItem.mock.callCount(), 0);
});

test('a competing draft writer blocks automatic cleanup on both introduction and exit', async context => {
  const key = 'mindquiz.p02-r01.draft.' + quiz.id;
  const raw = JSON.stringify({ expiresAt: Date.now() - 1000, questionId: quiz.questions[0].id,
    contentVersion: quiz.versions.content, scoringVersion: quiz.versions.scoring, choices: {} });
  const storage = useLocalStorage(context, { [key]: raw });
  const requests = useLocks(context, (name, options, callback) => {
    assert.equal(name, key);
    assert.deepEqual(options, { mode: 'exclusive', ifAvailable: true });
    return callback(null);
  });
  for (const expected of [undefined, raw]) {
    const review = readCandidateDraft(quiz, expected);
    assert.equal(storage.getItem(key), raw);
    const result = await review.cleanup();
    assert.equal(result.expiredHere, undefined);
    assert.doesNotMatch(result.notice, /已清除/);
    assert.equal(storage.getItem(key), raw);
  }
  assert.equal(requests.mock.callCount(), 2);
  assert.equal(storage.removeItem.mock.callCount(), 0);
});

test('delayed cleanup rechecks the exact bytes and never reports a refused clear as successful', async context => {
  const key = 'mindquiz.p02-r01.draft.' + quiz.id;
  const expired = JSON.stringify({ expiresAt: Date.now() - 1000 });
  const storage = useLocalStorage(context, { [key]: expired });
  const pending = readCandidateDraft(quiz, expired);
  const engine = new TestEngine();
  engine.startTest(quiz);
  const owner = { raw: expired };
  assert.equal(await writeCandidateDraft(quiz, engine, owner), true);
  assert.equal((await pending.cleanup()).expiredHere, undefined);
  assert.equal(storage.getItem(key), owner.raw);
  assert.equal(storage.removeItem.mock.callCount(), 0);
  storage.removeItem.mock.mockImplementationOnce(() => {});
  assert.equal(await clearCandidateDraft(quiz, owner), false);
  assert.equal(storage.getItem(key), owner.raw);
});

test('empty history distinguishes a new address from unreadable or unrecognized records', async () => {
  const { renderCandidateHistory, localSummaryText } = await import('../../js/productView.js');
  const container = {};
  renderCandidateHistory([], container);
  assert.match(container.innerHTML, /当前地址.*端口.*旧记录/);
  assert.match(localSummaryText({ readable: true, records: [] }, quiz.id), /当前地址/);
  for (const state of [{ partial: true }, { readable: false }]) {
    renderCandidateHistory([], container, state);
    assert.doesNotMatch(container.innerHTML, /暂无|没有摘要|没有保存|换了端口/);
  }
  assert.match(container.innerHTML, /重新读取本机历史/);
});

test('a temporarily busy draft can be retried against unchanged bytes, an actual conflict stays rejected', async context => {
  const storage = useLocalStorage(context);
  let held = false;
  const requests = useLocks(context, (name, options, run) => {
    assert.deepEqual(options, { mode: 'exclusive', ifAvailable: true });
    return run(held ? null : { name });
  });
  const engine = new TestEngine();
  engine.startTest(quiz);
  engine.selectAnswer(0, 0);
  const cursor = { raw: null };
  assert.equal(await writeCandidateDraft(quiz, engine, cursor), true);
  const old = cursor.raw;
  held = true;
  engine.selectAnswer(0, 1);
  assert.equal(await writeCandidateDraft(quiz, engine, cursor), 'busy');
  assert.equal(cursor.raw, old);
  assert.equal(storage.setItem.mock.callCount(), 1);
  held = false;
  assert.equal(await writeCandidateDraft(quiz, engine, cursor), true);
  assert.equal(readCandidateDraft(quiz).draft.answers[0].optionIndex, 1);
  const newer = cursor.raw;
  held = true;
  assert.equal(await clearCandidateDraft(quiz, cursor), 'busy');
  assert.equal(cursor.raw, newer);
  held = false;
  assert.equal(await clearCandidateDraft(quiz, { raw: newer }), true);
  assert.equal(await writeCandidateDraft(quiz, engine, cursor), 'changed');
  assert.equal(await clearCandidateDraft(quiz, cursor), 'changed');
  assert.equal(requests.mock.callCount(), 6);
  assert.equal(storage.setItem.mock.callCount(), 2);
  assert.equal(storage.removeItem.mock.callCount(), 1);
  assert.equal(readCandidateDraft(quiz).draft, null);
});

for (const locks of [true, false]) {
  for (const last of ['clear', 'save']) {
    test(`a new draft ${last} after one refusal is still applied ${locks ? 'under the held lock' : 'without locks'}`, async context => {
      const storage = useLocalStorage(context);
      const request = useLocks(context, locks ? (name, _, run) => run({ name }) : undefined);
      const engine = new TestEngine();
      engine.startTest(quiz);
      const cursor = { raw: null };
      const write = () => writeCandidateDraft(quiz, engine, cursor);
      const clear = () => clearCandidateDraft(quiz, cursor);
      engine.selectAnswer(0, 1);
      const first = write();
      engine.selectAnswer(0, 2);
      const deny = last === 'clear' ? storage.setItem : storage.removeItem;
      deny.mock.mockImplementationOnce(() => { throw new Error('refused once'); });
      const second = last === 'clear' ? write() : clear();
      const final = last === 'clear' ? clear() : write();
      assert.equal(await final, true);
      if (locks) {
        assert.equal(first, final);
        assert.equal(second, final);
        assert.equal(request.mock.callCount(), 1);
      } else {
        assert.equal(await first, true);
        assert.equal(await second, false);
      }
      assert.equal(storage.setItem.mock.callCount(), 2);
      assert.equal(storage.removeItem.mock.callCount(), 1);
      const { draft } = readCandidateDraft(quiz);
      if (last === 'clear') assert.equal(draft, null);
      else assert.equal(draft.answers[0].optionIndex, 2);
    });
  }
}

for (const change of ['removed', 'replaced']) {
  test(`a ${change} draft during the same lock stays conflicted even if the bytes return`, async context => {
    const storage = useLocalStorage(context);
    const key = 'mindquiz.p02-r01.draft.' + quiz.id;
    useLocks(context, (name, _, run) => run({ name }));
    const engine = new TestEngine();
    engine.startTest(quiz);
    const cursor = { raw: null };
    const first = writeCandidateDraft(quiz, engine, cursor);
    const original = cursor.raw;
    if (change === 'removed') storage.removeItem(key);
    else storage.setItem(key, 'other page');
    assert.equal(writeCandidateDraft(quiz, engine, cursor), first);
    storage.setItem(key, original);
    assert.equal(await clearCandidateDraft(quiz, cursor), 'changed');
    assert.equal(await first, 'changed');
    assert.equal(storage.getItem(key), original);
    assert.equal(storage.removeItem.mock.callCount(), change === 'removed' ? 1 : 0);
  });
}

for (const change of ['replace', 'remove', 'restore-after-clear', 'deny-read']) {
  test(`a delayed draft receipt rechecks storage after the lock is released: ${change}`, async context => {
    const key = 'mindquiz.p02-r01.draft.' + quiz.id;
    const clearing = change === 'restore-after-clear';
    const storage = useLocalStorage(context, clearing ? { [key]: 'reviewed' } : {});
    const cursor = { raw: storage.getItem(key) };
    const engine = new TestEngine();
    engine.startTest(quiz);
    engine.selectAnswer(0, 1);
    let denied = 0;
    const request = useLocks(context, async (name, _, run) => {
      const result = await run({ name });
      assert.equal(result, true);
      assert.equal(storage.getItem(key), cursor.raw);
      if (change === 'deny-read') storage.getItem = () => { denied++; throw new Error('read denied'); };
      else if (change === 'remove') storage.removeItem(key);
      else storage.setItem(key, 'other page');
      return result;
    });
    const pending = clearing ? clearCandidateDraft(quiz, cursor) : writeCandidateDraft(quiz, engine, cursor);
    assert.equal(await pending, change === 'deny-read' ? false : 'changed');
    assert.equal(denied, change === 'deny-read' ? 1 : 0);
    if (change !== 'deny-read') {
      assert.equal(await clearCandidateDraft(quiz, cursor), 'changed');
      assert.equal(storage.getItem(key), change === 'remove' ? null : 'other page');
    }
    assert.equal(request.mock.callCount(), 1);
  });
}

for (const interleaved of [false, true]) {
  test(`a second draft request after native release respects ${interleaved ? 'a conflict seen while queued' : 'a newer save on the same page'}`, async context => {
    const key = 'mindquiz.p02-r01.draft.' + quiz.id;
    const storage = useLocalStorage(context, { [key]: 'reviewed' });
    const cursor = { raw: 'reviewed' };
    const engine = new TestEngine();
    engine.startTest(quiz);
    engine.selectAnswer(0, 1);
    const cleared = Promise.withResolvers();
    const receipt = Promise.withResolvers();
    const grant = Promise.withResolvers();
    let calls = 0;
    useLocks(context, async (name, _, run) => {
      if (++calls === 1) {
        cleared.resolve(await run({ name }));
        return receipt.promise;
      }
      if (interleaved) await grant.promise;
      return run({ name });
    });
    const first = clearCandidateDraft(quiz, cursor);
    assert.equal(await cleared.promise, true);
    const second = writeCandidateDraft(quiz, engine, cursor);
    assert.notEqual(first, second);
    assert.equal(calls, 2);
    if (interleaved) {
      storage.setItem(key, 'other page');
      receipt.resolve(true);
      assert.equal(await first, 'changed');
      storage.removeItem(key);
      grant.resolve();
      assert.equal(await second, 'changed');
      assert.equal(storage.getItem(key), null);
      assert.equal(storage.setItem.mock.callCount(), 1);
    } else {
      assert.equal(await second, true);
      const saved = storage.getItem(key);
      assert.ok(saved);
      receipt.resolve(true);
      assert.equal(await first, true);
      assert.equal(storage.getItem(key), saved);
      assert.equal(cursor.raw, saved);
      assert.equal(await clearCandidateDraft(quiz, cursor), true);
      assert.equal(storage.getItem(key), null);
    }
  });
}

test('a conflict is final before a delayed lock receipt reaches its caller', async context => {
  const key = 'mindquiz.p02-r01.draft.' + quiz.id;
  const storage = useLocalStorage(context, { [key]: 'newer' });
  let release;
  const waiting = new Promise(resolve => { release = resolve; });
  const requests = useLocks(context, async (name, _, run) => {
    const result = await run({ name });
    await waiting;
    return result;
  });
  const cursor = { raw: 'reviewed' };
  const first = clearCandidateDraft(quiz, cursor);
  await Promise.resolve();
  storage.setItem(key, 'reviewed');
  const later = clearCandidateDraft(quiz, cursor);
  release();
  assert.equal(await first, 'changed');
  assert.equal(await later, 'changed');
  assert.equal(requests.mock.callCount(), 1);
  assert.equal(storage.getItem(key), 'reviewed');
  assert.equal(storage.removeItem.mock.callCount(), 0);
});

test('draft lookup is opt-in, bounded to five keys and never cleans up, extends or exports a stored answer', async context => {
  const { findCandidateDrafts } = await import('../../js/productHistory.js');
  const { renderCandidateHistory } = await import('../../js/productView.js');
  const ids = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
  const prefix = 'mindquiz.p02-r01.draft.';
  const keys = ids.map(id => prefix + id);
  const storage = useLocalStorage(context);
  const reads = [];
  const expiresAt = Date.now() + 60_000;
  function fixture(test, choices, expiry = expiresAt) {
    return JSON.stringify({ questionId: test.questions[0].id, choices, expiresAt: expiry,
      contentVersion: test.versions.content, scoringVersion: test.versions.scoring });
  }
  const social = getCandidateTest(ids[3]);
  const team = getCandidateTest(ids[4]);
  const full = Object.fromEntries(team.questions.map(q => [q.id, q.options[0].id]));
  const values = ['{', fixture(quiz, {}, Date.now() - 1), null, fixture(social, {}), fixture(team, full, expiresAt + 50)];
  storage.getItem = key => {
    reads.push(key);
    if (key === keys[2]) throw new Error('denied');
    return values[keys.indexOf(key)];
  };
  const container = {};
  renderCandidateHistory([], container);
  assert.deepEqual(reads, []);
  assert.match(container.innerHTML, /查找本机进度/);
  assert.ok(!container.innerHTML.includes(team.name));
  const found = findCandidateDrafts();
  assert.deepEqual(reads, keys);
  assert.equal(found.unavailable, true);
  assert.equal(found.stale, true);
  assert.equal(found.expiresAt, expiresAt);
  assert.deepEqual(found.rows.map(row => row.name), [social.name, team.name]);
  assert.doesNotMatch(JSON.stringify(found.rows), /choices|answers|raw|questionId|optionId|expiresAt/);
  assert.equal(found.rows[0].currentId(), social.id);
  assert.equal(found.rows[1].currentId(), team.id);
  values[4] = fixture(team, {});
  assert.equal(found.rows[1].currentId(), null);
  values[3] = null;
  assert.equal(found.rows[0].currentId(), null);
  storage.getItem = () => null;
  assert.deepEqual(findCandidateDrafts(), { rows: [], expiresAt: null, unavailable: false, stale: false });
  assert.equal(storage.setItem.mock.callCount(), 0);
  assert.equal(storage.removeItem.mock.callCount(), 0);
});
