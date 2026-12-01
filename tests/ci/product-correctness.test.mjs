import assert from 'node:assert/strict';
import test from 'node:test';
import { scoreCorrectness } from '../../js/productCorrectness.js';
import { logicTest } from '../../js/productLogic.js';
import { TestEngine } from '../../js/tests.js';

const fixture = {
  id: 'logic-fixture',
  mode: 'correctness',
  versions: { content: 'fixture-2', scoring: 'correctness-1', report: 'fixture-report-3' },
  categories: [{ id: 'pattern' }, { id: 'condition' }],
  questions: [
    { id: 'wave', category: 'pattern', correctOptionId: 'wave-left',
      options: [{ id: 'wave-left' }, { id: 'wave-right' }] },
    { id: 'line', category: 'condition', correctOptionId: 'line-center',
      options: [{ id: 'line-front' }, { id: 'line-center' }, { id: 'line-back' }] },
    { id: 'step', category: 'pattern', correctOptionId: 'step-even',
      options: [{ id: 'step-even' }, { id: 'step-odd' }] },
  ],
};

function fixtureResponses(wave, line, step) {
  return [
    { questionId: 'wave', optionId: wave },
    { questionId: 'line', optionId: line },
    { questionId: 'step', optionId: step },
  ];
}

const mixed = fixtureResponses('wave-left', 'line-back', 'step-even');
const allCorrect = fixtureResponses('wave-left', 'line-center', 'step-even');
const allWrong = fixtureResponses('wave-right', 'line-front', 'step-odd');
const mixedResult = {
  kind: 'correctness',
  testId: 'logic-fixture',
  version: { content: 'fixture-2', scoring: 'correctness-1', report: 'fixture-report-3' },
  correctCount: 2,
  total: 3,
  accuracyPercent: 67,
  categories: [
    { id: 'pattern', correctCount: 2, total: 2 },
    { id: 'condition', correctCount: 0, total: 1 },
  ],
  questions: [
    { questionId: 'wave', selectedOptionId: 'wave-left', correctOptionId: 'wave-left', isCorrect: true },
    { questionId: 'line', selectedOptionId: 'line-back', correctOptionId: 'line-center', isCorrect: false },
    { questionId: 'step', selectedOptionId: 'step-even', correctOptionId: 'step-even', isCorrect: true },
  ],
};

test('complete mixed attempt returns version, rounded count ratio, category counts and per-item decisions', () => {
  const initialTest = structuredClone(fixture);
  const initialResponses = structuredClone(mixed);
  const actual = scoreCorrectness(fixture, mixed);
  assert.deepEqual(actual, mixedResult);
  assert.deepEqual(fixture, initialTest);
  assert.deepEqual(mixed, initialResponses);
  assert.notEqual(actual.version, fixture.versions);
});

test('all-correct and all-wrong attempts yield the two exact endpoints', () => {
  const correct = scoreCorrectness(fixture, allCorrect);
  const wrong = scoreCorrectness(fixture, allWrong);
  assert.deepEqual([correct.correctCount, correct.total, correct.accuracyPercent], [3, 3, 100]);
  assert.deepEqual([wrong.correctCount, wrong.total, wrong.accuracyPercent], [0, 3, 0]);
  assert.deepEqual(correct.categories, [
    { id: 'pattern', correctCount: 2, total: 2 }, { id: 'condition', correctCount: 1, total: 1 },
  ]);
  assert.deepEqual(wrong.categories, [
    { id: 'pattern', correctCount: 0, total: 2 }, { id: 'condition', correctCount: 0, total: 1 },
  ]);
  assert.deepEqual(correct.questions.map(row => row.isCorrect), [true, true, true]);
  assert.deepEqual(wrong.questions.map(row => row.isCorrect), [false, false, false]);
});

test('stable IDs score across question, category, option and submission order changes', () => {
  const reordered = {
    ...fixture,
    categories: [...fixture.categories].reverse(),
    questions: [...fixture.questions].reverse().map(question => ({
      ...question, options: [...question.options].reverse(),
    })),
  };
  assert.deepEqual(scoreCorrectness(reordered, [mixed[2], mixed[0], mixed[1]]), {
    ...mixedResult,
    categories: [...mixedResult.categories].reverse(),
    questions: [...mixedResult.questions].reverse(),
  });
});

test('an incomplete, repeated, extra or cross-question stable answer is rejected', () => {
  const sparse = [...mixed];
  delete sparse[0];
  const invalid = [
    ['undefined', undefined], ['null', null], ['non-array', {}], ['empty', []],
    ['missing item', mixed.slice(1)], ['extra item', [...mixed, mixed[0]]],
    ['duplicate ID with expected length', [mixed[1], mixed[1], mixed[2]]], ['sparse', sparse],
    ['missing answer object', [null, mixed[1], mixed[2]]],
    ['position instead of ID', [{ questionIndex: 0, optionIndex: 0 }, mixed[1], mixed[2]]],
    ['unknown item', [{ questionId: 'another', optionId: 'wave-left' }, mixed[1], mixed[2]]],
    ['unknown option', [{ questionId: 'wave', optionId: 'other' }, mixed[1], mixed[2]]],
    ['prior item option', [mixed[0], { questionId: 'line', optionId: 'wave-left' }, mixed[2]]],
    ['later item option', [{ questionId: 'wave', optionId: 'line-back' }, mixed[1], mixed[2]]],
    ['numeric ID', [{ questionId: 'wave', optionId: 1 }, mixed[1], mixed[2]]],
    ['space in place of item ID', [{ questionId: ' ', optionId: 'wave-left' }, mixed[1], mixed[2]]],
    ['trailing space on option ID', [{ questionId: 'wave', optionId: 'wave-left ' }, mixed[1], mixed[2]]],
  ];
  for (const [description, responses] of invalid) {
    assert.equal(scoreCorrectness(fixture, responses), null, description);
  }
  assert.deepEqual(scoreCorrectness(fixture, mixed), mixedResult);
});

test('scorer rejects invalid mode, versions, category declarations and empty tests', () => {
  const malformed = [
    ['missing test', undefined], ['invalid test', null],
    ['no test ID', { ...fixture, id: '' }], ['missing mode', { ...fixture, mode: undefined }],
    ['different mode', { ...fixture, mode: 'scale' }],
    ['missing version set', { ...fixture, versions: null }],
    ['missing report version', { ...fixture, versions: { ...fixture.versions, report: undefined } }],
    ['numeric scoring version', { ...fixture, versions: { ...fixture.versions, scoring: 1 } }],
    ['blank content version', { ...fixture, versions: { ...fixture.versions, content: ' ' } }],
    ['empty categories', { ...fixture, categories: [] }],
    ['invalid category', { ...fixture, categories: [null, fixture.categories[1]] }],
    ['duplicate category', { ...fixture, categories: [...fixture.categories, { id: 'condition' }] }],
    ['unmapped category', { ...fixture, categories: [...fixture.categories, { id: 'ghost' }] }],
    ['missing questions', { ...fixture, questions: null }],
  ];
  for (const [description, candidate] of malformed) {
    assert.equal(scoreCorrectness(candidate, mixed), null, description);
  }
  assert.equal(scoreCorrectness({ ...fixture, questions: [] }, []), null);
});

test('scorer rejects inconsistent question metadata, ambiguous option IDs and invalid keys', () => {
  const question = fixture.questions[0];
  const malformed = [
    ['absent question', null], ['missing question ID', { ...question, id: undefined }],
    ['unknown category', { ...question, category: 'unknown' }],
    ['option list missing', { ...question, options: null }],
    ['unary choice', { ...question, options: [question.options[0]] }],
    ['no option ID', { ...question, options: [question.options[0], { id: '' }] }],
    ['duplicate option ID in one question', { ...question, options: [question.options[0], question.options[0]] }],
    ['duplicate option ID across questions', { ...question, options: [...question.options, { id: 'line-center' }] }],
    ['no answer key', { ...question, correctOptionId: undefined }],
    ['unknown answer key', { ...question, correctOptionId: 'wave-other' }],
    ['cross-question answer key', { ...question, correctOptionId: 'line-center' }],
    ['multiple answer keys', { ...question, correctOptionId: ['wave-left', 'wave-right'] }],
  ];
  for (const [description, candidate] of malformed) {
    assert.equal(scoreCorrectness({ ...fixture, questions: [candidate, ...fixture.questions.slice(1)] }, mixed), null, description);
  }
  assert.equal(scoreCorrectness({ ...fixture, questions: [...fixture.questions, question] },
    [...mixed, { questionId: 'unused', optionId: 'unused-choice' }]), null, 'duplicate question after otherwise valid items');
  const last = { ...fixture.questions[2], correctOptionId: 'wave-left' };
  assert.equal(scoreCorrectness({ ...fixture, questions: [question, fixture.questions[1], last] }, mixed),
    null, 'answer key belongs to a previous item');
});

test('shared lifecycle replaces an answer after going back and reset discards the attempt', () => {
  const engine = new TestEngine();
  engine.startTest(fixture);
  assert.equal(engine.selectAnswer(0, 0), true);
  assert.equal(engine.goNext(), true);
  assert.equal(engine.selectAnswer(1, 2), true);
  assert.equal(engine.goNext(), true);
  assert.equal(engine.selectAnswer(2, 0), true);
  assert.equal(engine.isComplete(), true);

  function stableSelections() {
    return engine.answers.map(({ questionIndex, optionIndex }) => {
      const question = fixture.questions[questionIndex];
      return { questionId: question.id, optionId: question.options[optionIndex].id };
    });
  }

  assert.deepEqual(scoreCorrectness(fixture, stableSelections()), mixedResult);
  assert.equal(engine.goBack({ keepAnswer: true }), true);
  assert.equal(engine.selectAnswer(1, 1), true);
  assert.equal(engine.selectAnswer(1, 1), true);
  assert.equal(engine.selectAnswer(1, 3), false);
  assert.deepEqual(stableSelections(), allCorrect);
  assert.equal(scoreCorrectness(fixture, stableSelections()).correctCount, 3);
  engine.reset();
  assert.equal(scoreCorrectness(fixture, stableSelections()), null);
});

// Blinded derivation: docs/evidence/p03-r03/independent-key.json.
// Expected results use this key independently of the bank implementation.
const verifiedKey = 'CBDB BDAC ACAD DBCA'.replaceAll(' ', '');
const verifiedWrong = 'AAAA AABA BABA AAAB'.replaceAll(' ', '');
const verifiedMixed = 'CADB BABC ACBD ABAA'.replaceAll(' ', '');
const verifiedCategories = ['pattern', 'sequence', 'spatial', 'condition'];
const verifiedIds = Array.from({ length: 16 }, (_, index) => `LGC-${String(index + 1).padStart(2, '0')}`);

function actualResponses(vector) {
  assert.equal(vector.length, verifiedIds.length);
  return verifiedIds.map((id, index) => ({ questionId: id, optionId: `${id}-${vector[index]}` }));
}

test('the actual 16-item bank agrees with the independently derived category and answer key', () => {
  assert.equal(logicTest.id, 'logic-challenge');
  assert.equal(logicTest.mode, 'correctness');
  assert.deepEqual(logicTest.categories.map(category => category.id), verifiedCategories);
  assert.deepEqual(logicTest.questions.map(({ id, category, correctOptionId }) => [id, category, correctOptionId]),
    verifiedIds.map((id, index) => [id, verifiedCategories[Math.floor(index / 4)], `${id}-${verifiedKey[index]}`]));
  for (const question of logicTest.questions) {
    assert.deepEqual(question.options.map(option => option.id).sort(),
      ['A', 'B', 'C', 'D'].map(letter => `${question.id}-${letter}`));
  }
  assert.deepEqual(['A', 'B', 'C', 'D'].map(letter => [...verifiedKey].filter(answer => letter === answer).length),
    [4, 4, 4, 4]);
});

const actualAttempts = [
  ['all correct', verifiedKey, 16, 100, [4, 4, 4, 4]],
  ['all wrong', verifiedWrong, 0, 0, [0, 0, 0, 0]],
  ['mixed with exact half-percent rounding', verifiedMixed, 10, 63, [3, 2, 3, 2]],
];
for (const [label, vector, correctCount, accuracyPercent, categoryScores] of actualAttempts) {
  test(`logic challenge independently keyed attempt: ${label}`, () => {
    const responses = actualResponses(vector);
    const expectedQuestions = responses.map(({ questionId, optionId }, index) => ({
      questionId,
      selectedOptionId: optionId,
      correctOptionId: `${questionId}-${verifiedKey[index]}`,
      isCorrect: vector[index] === verifiedKey[index],
    }));
    assert.deepEqual(scoreCorrectness(logicTest, [...responses].reverse()), {
      kind: 'correctness', testId: 'logic-challenge', version: logicTest.versions,
      correctCount, total: 16, accuracyPercent,
      categories: verifiedCategories.map((id, index) => ({ id, correctCount: categoryScores[index], total: 4 })),
      questions: expectedQuestions,
    });
  });
}

test('all 64 actual option mappings affect only one answer and its own category', () => {
  for (const [index, questionId] of verifiedIds.entries()) {
    for (const option of ['A', 'B', 'C', 'D']) {
      const attempt = actualResponses(verifiedKey);
      const optionId = `${questionId}-${option}`;
      attempt[index] = { questionId, optionId };
      const actual = scoreCorrectness(logicTest, attempt);
      const isCorrect = option === verifiedKey[index];
      assert.ok(actual, `recognized ${optionId}`);
      assert.deepEqual(actual.questions[index], {
        questionId, selectedOptionId: optionId, correctOptionId: `${questionId}-${verifiedKey[index]}`, isCorrect,
      });
      assert.ok(actual.questions.every((question, i) => question.isCorrect === (i !== index || isCorrect)));
      assert.deepEqual([actual.correctCount, actual.accuracyPercent], isCorrect ? [16, 100] : [15, 94]);
      assert.deepEqual(actual.categories.map(category => category.correctCount),
        verifiedCategories.map((_, categoryIndex) => !isCorrect && Math.floor(index / 4) === categoryIndex ? 3 : 4));
    }
  }
});
