import assert from 'node:assert/strict';
import test from 'node:test';
import { allTests } from '../../js/data.js';
import { buildCandidateReport, getCandidateTest } from '../../js/productContent.js';
import { bigFiveTest } from '../../js/productBigFive.js';
import { scoreScale } from '../../js/productScale.js';
import { readCandidateHistory, saveCandidateReport } from '../../js/productStorage.js';
import { TestEngine } from '../../js/tests.js';

const historyKey = 'mindquiz.p02-r01.history';
const quiz = getCandidateTest('communication-style');

function complete(candidate) {
  const engine = new TestEngine();
  engine.startTest(candidate);
  candidate.questions.forEach((_question, index) => {
    assert.equal(engine.selectAnswer(index, 0), true);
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
  };
  context.mock.method(storage, 'setItem');
  const prior = globalThis.localStorage;
  globalThis.localStorage = storage;
  context.after(() => {
    if (prior === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prior;
  });
  return storage;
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
