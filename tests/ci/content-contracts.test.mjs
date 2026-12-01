import assert from 'node:assert/strict';
import test from 'node:test';
import { allTests } from '../../js/data.js';
import { listCandidateTests } from '../../js/productContent.js';
import { interestTest } from '../../js/productCareerInterests.js';
import { logicTest } from '../../js/productLogic.js';
import { memoryTest } from '../../js/productMemoryContent.js';
import { pairPlanningContent } from '../../js/productPairPlanContent.js';
import { decisionChecklist } from '../../js/productDecisionChecklistContent.js';
import { inspectContentContracts } from '../../scripts/inspect-content-contracts.mjs';

test('source catalog IDs are preserved in two distinct namespaces with their real key strategies', () => {
  const { entries } = inspectContentContracts();
  const legacy = entries.filter(entry => entry.scope === 'legacy');
  const catalog = entries.filter(entry => entry.scope === 'catalog');
  const research = entries.filter(entry => entry.scope === 'research');
  assert.deepEqual([legacy.length, catalog.length, research.length], [30, 5, 6]);
  assert.equal(new Set(entries.map(entry => entry.key)).size, 41);
  assert.deepEqual(legacy.map(entry => entry.id), allTests.map(bank => bank.id));
  assert.deepEqual(catalog.map(entry => entry.id), listCandidateTests().map(bank => bank.id));
  assert.deepEqual(catalog.filter(entry => legacy.some(old => old.id === entry.id)).map(entry => entry.id),
    ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role']);
  assert.ok(legacy.every(entry => entry.versions === null && entry.keys.strategy === 'question-and-option-index'));
  const oldSlots = legacy.flatMap(entry => entry.keys.optionCounts);
  assert.equal(oldSlots.length, 199);
  assert.equal(oldSlots.reduce((sum, count) => sum + count, 0), 802);
  assert.deepEqual(catalog.map(entry => entry.keys.items.length), [10, 6, 6, 7, 5]);
  assert.ok(catalog.every(entry => entry.storage.history === 'explicit-local-summary'));
});

test('all six research gates, version axes and real input shapes stay separate', () => {
  const research = inspectContentContracts().entries.filter(entry => entry.scope === 'research');
  assert.deepEqual(research.map(({ id, release, versions }) => [id, release.flag, Object.keys(versions)]), [
    ['big-five', '--research', ['content', 'scoring', 'report']],
    ['logic-challenge', '--logic', ['content', 'scoring', 'report']],
    ['sequence-memory', '--memory', ['content', 'scoring', 'report']],
    ['career-interests', '--career', ['content', 'scoring', 'report']],
    ['pair-planning', '--pair-plan', ['content', 'selection', 'report']],
    ['decision-checklist', '--decision-checklist', ['content', 'interaction', 'report']],
  ]);
  const [bigFive, logic, memory, interest, pair, decision] = research;
  assert.deepEqual([bigFive.keys.items.length, logic.keys.items.length, interest.keys.items.length], [50, 16, 18]);
  assert.deepEqual(memory.keys, {
    strategy: 'ordered-round-and-token', tokenIds: [...'123456789'], repeatPolicy: 'allow',
    rounds: [3, 3, 4, 5, 5].map((positions, index) => ({ id: 'SMR-0' + (index + 1), positions })),
  });
  assert.equal(pair.keys.strategy, 'separate-seat-questions');
  assert.equal(pair.keys.promptIds.length, 13);
  assert.equal(pair.scoring, 'unscored');
  assert.deepEqual(decision.keys, {
    strategy: 'single-unscored-choice', optionIds: ['DCU-01-time', 'DCU-02-materials', 'DCU-03-others', 'DCU-04-restore'],
  });
  assert.equal(decision.scoring, 'unscored');
  for (const entry of research) {
    assert.deepEqual(entry.storage, { draft: 'none', history: 'none', session: 'memory-only' });
    assert.equal(entry.release.status, 'opt-in-research');
    assert.equal(entry.release.route, '/candidate/research/' + entry.id + '/');
    assert.equal(entry.release.marker, entry.id + '-v1');
    assert.ok(entry.rights.evidence.length && entry.fixtures.length);
  }
});

test('duplicate IDs are rejected within a scope and within an item or bank', () => {
  const [legacy] = allTests;
  const [catalog] = listCandidateTests();
  assert.throws(() => inspectContentContracts({ legacy: [legacy, legacy] }), /legacy test IDs has duplicate IDs/);
  assert.throws(() => inspectContentContracts({ catalog: [catalog, catalog] }), /catalog test IDs has duplicate IDs/);
  assert.throws(() => inspectContentContracts({ research: [logicTest, logicTest] }), /research test IDs has duplicate IDs/);
  const [first, ...questions] = interestTest.questions;
  assert.throws(() => inspectContentContracts({ research: [{ ...interestTest, questions: [first, first, ...questions] }] }),
    /questions has duplicate IDs/);
  const [option] = first.options;
  assert.throws(() => inspectContentContracts({ research: [{
    ...interestTest, questions: [{ ...first, options: [option, option] }, ...questions],
  }] }), /options has duplicate IDs/);
});

test('invalid keys, mode and specialized versions fail rather than fabricating contracts', () => {
  const [round, ...rounds] = memoryTest.rounds;
  const [question, ...questions] = logicTest.questions;
  const [choice, ...choices] = decisionChecklist.options;
  const cases = [
    [{ ...logicTest, mode: 'scale' }, /matching research evidence and mode/],
    [{ ...logicTest, questions: [{ ...question, correctOptionId: 'another-id' }, ...questions] }, /invalid correct option/],
    [{ ...memoryTest, tokens: [...memoryTest.tokens, memoryTest.tokens[0]] }, /tokens has duplicate IDs/],
    [{ ...memoryTest, rounds: [{ ...round, sequence: ['0'] }, ...rounds] }, /invalid tokens/],
    [{ ...pairPlanningContent, versions: { ...pairPlanningContent.versions, selection: undefined } }, /missing versions/],
    [{ ...decisionChecklist, versions: { ...decisionChecklist.versions, interaction: undefined } }, /missing versions/],
    [{ ...decisionChecklist, options: [{ ...choice, scores: {} }, ...choices] }, /invalid checklist choices/],
  ];
  for (const [bank, expected] of cases) {
    assert.throws(() => inspectContentContracts({ research: [bank] }), expected);
  }
});

test('inspecting repeatedly does not mutate the imported data or share output references', () => {
  const before = inspectContentContracts();
  const output = inspectContentContracts();
  const interest = output.entries.find(entry => entry.id === 'career-interests');
  interest.keys.items[0].optionIds.push('different');
  interest.versions.content = 'different';
  interest.rights.evidence.push('different');
  const after = inspectContentContracts();
  assert.deepEqual(after, before);
  assert.equal(interestTest.questions[0].options.length, 5);
});
