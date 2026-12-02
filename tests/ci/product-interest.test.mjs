import assert from 'node:assert/strict';
import test from 'node:test';
import { bigFiveTest } from '../../js/productBigFive.js';
import { interestTest } from '../../js/productCareerInterests.js';
import { scoreScale } from '../../js/productScale.js';
import { TestEngine } from '../../js/tests.js';

// Independent key for the frozen three R/I/A/S/E/C cycles. Expectations do
// not use the implementation's dimensions, answer values or direction keys.
const independentKey = [
  { id: 'realistic', items: [1, 7, 13] },
  { id: 'investigative', items: [2, 8, 14] },
  { id: 'artistic', items: [3, 9, 15] },
  { id: 'social', items: [4, 10, 16] },
  { id: 'enterprising', items: [5, 11, 17] },
  { id: 'conventional', items: [6, 12, 18] },
];
const versions = {
  content: 'career-interests-p03-r05-content-v1',
  scoring: 'career-interests-p03-r05-scoring-v1',
  report: 'career-interests-rc13-r02-report-v3',
};
const sourceItems = independentKey.flatMap(({ id, items }) => items.map(number => ({
  number, id: `CI18-${String(number).padStart(2, '0')}`, dimension: id,
}))).sort((first, second) => first.number - second.number);
const neutral = [9, 9, 9, 9, 9, 9];
const mixed = '114535123255231455';
// R 1+1+2; I 1+2+3; A 4+3+1; S 5+2+4; E 3+5+5; C 5+5+5.
const mixedScores = [4, 6, 8, 11, 13, 15];

function responses(raw) {
  assert.equal(raw.length, sourceItems.length);
  return sourceItems.map(({ id }, index) => ({ questionId: id, optionId: `${id}-${raw[index]}` }));
}

function expectedReport(scores) {
  return {
    kind: 'scale', testId: 'career-interests', version: versions,
    dimensions: independentKey.map(({ id }, index) => ({ id, score: scores[index], min: 3, max: 15, itemCount: 3 })),
  };
}

test('the actual 18-item interest bank matches its independent key, stable choices and active version', () => {
  assert.equal(interestTest.id, 'career-interests');
  assert.equal(interestTest.mode, 'scale');
  assert.deepEqual(interestTest.versions, versions);
  assert.deepEqual(interestTest.dimensions.map(({ id, itemCount }) => [id, itemCount]),
    independentKey.map(({ id }) => [id, 3]));
  assert.deepEqual(interestTest.questions.map(({ id, dimension, direction }) => ({ id, dimension, direction })),
    sourceItems.map(({ id, dimension }) => ({ id, dimension, direction: 'positive' })));
  assert.equal(new Set(interestTest.questions.map(question => question.question)).size, 18);
  const bigFiveItemIds = new Set(bigFiveTest.questions.map(item => item.id));
  for (const question of interestTest.questions) {
    assert.equal(bigFiveItemIds.has(question.id), false);
    assert.ok(question.question.trim(), `${question.id} has nonempty prompt text`);
    assert.deepEqual(question.options.map(({ id, value }) => [id, value]),
      [1, 2, 3, 4, 5].map(value => [`${question.id}-${value}`, value]));
    assert.ok(question.options.every(option => !Object.hasOwn(option, 'scores')));
  }
});

const fixed = [
  ['lower endpoint', '1'.repeat(18), [3, 3, 3, 3, 3, 3]],
  ['neutral midpoint', '3'.repeat(18), neutral],
  ['upper endpoint', '5'.repeat(18), [15, 15, 15, 15, 15, 15]],
  ['manually summed mixed vector', mixed, mixedScores],
];
for (const [description, values, expected] of fixed) {
  test(`career interests fixed vector: ${description}`, () => {
    assert.deepEqual(scoreScale(interestTest, responses(values)), expectedReport(expected));
  });
}

test('each of the 90 item-value mappings affects exactly its keyed dimension', () => {
  // With the two other items neutral, the five possible raw totals are fixed.
  const expectedTotals = [7, 8, 9, 10, 11];
  for (const [dimensionIndex, { items }] of independentKey.entries()) {
    for (const item of items) {
      for (const [offset, rawTotal] of expectedTotals.entries()) {
        const raw = Array(18).fill(3);
        raw[item - 1] = offset + 1;
        const scores = [...neutral];
        scores[dimensionIndex] = rawTotal;
        assert.deepEqual(scoreScale(interestTest, responses(raw)), expectedReport(scores),
          `CI18-${item} raw response ${offset + 1}`);
      }
    }
  }
});

test('scoring joins stable IDs across reordered dimensions, questions, options and responses', () => {
  const reordered = {
    ...interestTest,
    dimensions: [...interestTest.dimensions].reverse(),
    questions: [...interestTest.questions].reverse().map(question => ({
      ...question, options: [...question.options].reverse(),
    })),
  };
  const expected = expectedReport(mixedScores);
  assert.deepEqual(scoreScale(reordered, responses(mixed).reverse()), {
    ...expected, dimensions: [...expected.dimensions].reverse(),
  });
});

test('shared question lifecycle updates an interest response once and discards it on reset', () => {
  const engine = new TestEngine();
  engine.startTest(interestTest);
  for (const [index, digit] of [...mixed].entries()) {
    assert.equal(engine.selectAnswer(index, Number(digit) - 1), true);
    if (index < 17) assert.equal(engine.goNext(), true);
  }
  assert.equal(engine.isComplete(), true);
  function currentResponses() {
    return engine.answers.map(({ questionIndex, optionIndex }) => {
      const question = interestTest.questions[questionIndex];
      return { questionId: question.id, optionId: question.options[optionIndex].id };
    });
  }
  assert.deepEqual(scoreScale(interestTest, currentResponses()), expectedReport(mixedScores));
  while (engine.currentIndex > 2) assert.equal(engine.goBack({ keepAnswer: true }), true);
  assert.equal(engine.selectAnswer(2, 0), true);
  assert.equal(engine.selectAnswer(2, 0), true);
  assert.equal(engine.selectAnswer(2, 5), false);
  assert.equal(engine.answers.length, 18);
  // CI18-03 changes from 4 to 1, so the artistic raw sum declines from 8 to 5.
  assert.deepEqual(scoreScale(interestTest, currentResponses()), expectedReport([4, 6, 5, 11, 13, 15]));
  engine.reset();
  assert.equal(engine.isComplete(), false);
  assert.equal(scoreScale(interestTest, currentResponses()), null);
});

test('incomplete, duplicate and malformed requests fail before any interest report is scored', () => {
  const valid = responses(mixed);
  const tail = valid.slice(1);
  const sparse = [...valid];
  delete sparse[0];
  const cases = [
    ['null', null], ['unknown response object', { answer: valid }], ['empty', []],
    ['skipped first', tail], ['extra', [...valid, valid[17]]], ['sparse', sparse],
    ['duplicate ID at full length', [valid[1], ...tail]], ['missing object', [undefined, ...tail]],
    ['numeric indices', [{ questionIndex: 0, optionIndex: 0 }, ...tail]],
    ['unknown question', [{ questionId: 'CI18-19', optionId: 'CI18-19-1' }, ...tail]],
    ['another question’s option', [{ questionId: 'CI18-01', optionId: 'CI18-02-1' }, ...tail]],
    ['numeric option ID', [{ questionId: 'CI18-01', optionId: 1 }, ...tail]],
    ['out-of-range option', [{ questionId: 'CI18-01', optionId: 'CI18-01-6' }, ...tail]],
    ['ambiguous option', [{ questionId: 'CI18-01', optionId: 'CI18-01-1 ' }, ...tail]],
  ];
  for (const [description, attempt] of cases) assert.equal(scoreScale(interestTest, attempt), null, description);
  assert.deepEqual(scoreScale(interestTest, valid), expectedReport(mixedScores));
});

test('the same scorer rejects valid IDs from the other scale bank in either direction', () => {
  const career = responses(mixed);
  const bigFive = Array.from({ length: 50 }, (_, index) => {
    const id = `BF50-${String(index + 1).padStart(2, '0')}`;
    return { questionId: id, optionId: `${id}-3` };
  });
  assert.deepEqual(scoreScale(interestTest, career), expectedReport(mixedScores));
  const bigFiveBefore = scoreScale(bigFiveTest, bigFive);
  assert.equal(bigFiveBefore.testId, 'big-five');
  assert.deepEqual(bigFiveBefore.dimensions.map(({ score, min, max, itemCount }) => ({ score, min, max, itemCount })),
    Array(5).fill({ score: 30, min: 10, max: 50, itemCount: 10 }));
  for (const [testDefinition, retained, other] of [[interestTest, career, bigFive], [bigFiveTest, bigFive, career]]) {
    const tail = retained.slice(1);
    assert.equal(scoreScale(testDefinition, [other[0], ...tail]), null, 'foreign prompt and option');
    assert.equal(scoreScale(testDefinition, [{ ...retained[0], optionId: other[0].optionId }, ...tail]),
      null, 'local prompt with foreign option');
    assert.equal(scoreScale(testDefinition, [{ ...retained[0], questionId: other[0].questionId }, ...tail]),
      null, 'foreign prompt with local option');
  }
  assert.deepEqual(scoreScale(bigFiveTest, bigFive), bigFiveBefore);
});

test('inconsistent dimension coverage, keys, and version metadata fail closed', () => {
  const dimensions = interestTest.dimensions;
  const [first, ...tail] = interestTest.questions;
  const [one, ...choices] = first.options;
  const cases = [
    ['wrong scale mode', { ...interestTest, mode: 'correctness' }],
    ['missing report version', { ...interestTest, versions: { ...versions, report: undefined } }],
    ['duplicate dimension', { ...interestTest, dimensions: [...dimensions, dimensions[0]] }],
    ['misdeclared dimension size', { ...interestTest, dimensions: [{ ...dimensions[0], itemCount: 4 }, ...dimensions.slice(1)] }],
    ['question outside declared dimensions', { ...interestTest, questions: [{ ...first, dimension: 'other' }, ...tail] }],
    ['unknown direction', { ...interestTest, questions: [{ ...first, direction: 'other' }, ...tail] }],
    ['two questions use the same ID', { ...interestTest, questions: [first, first, ...tail.slice(1)] }],
    ['ambiguous response ID', { ...interestTest, questions: [{ ...first, options: [one, one, ...choices.slice(1)] }, ...tail] }],
    ['option from a different question', { ...interestTest, questions: [{ ...first, options: [tail[0].options[0], ...choices] }, ...tail] }],
    ['option value disagrees with its ID', { ...interestTest, questions: [{ ...first, options: [{ ...one, value: 2 }, ...choices] }, ...tail] }],
  ];
  for (const [description, candidate] of cases) assert.equal(scoreScale(candidate, responses(mixed)), null, description);
});
