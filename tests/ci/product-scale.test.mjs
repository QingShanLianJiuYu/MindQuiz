import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { bigFiveTest } from '../../js/productBigFive.js';
import { bigFiveItems } from '../../js/productBigFiveItems.js';
import { scoreScale } from '../../js/productScale.js';
import { TestEngine } from '../../js/tests.js';

// Independent transcription. The ten-item rows from newBigFive5broadKey.htm
// were joined by exact English wording to New_IPIP-50-item-scale.htm and
// checked against its numbered factor and polarity annotations. The hashes
// cover the ten source statements in item-number order, joined by LF.
const official = [
  {
    id: 'extraversion',
    numbers: [1, 6, 11, 16, 21, 26, 31, 36, 41, 46],
    key: '+-+-+-+-+-',
    english: '3272289668acdddca40dee8c103fa2794100dadf9c82fe82e6b1549b0f09f595',
  },
  {
    id: 'agreeableness',
    numbers: [2, 7, 12, 17, 22, 27, 32, 37, 42, 47],
    key: '-+-+-+-+++',
    english: 'e11deb2ec30fdc17c9c24e414f7d4ef254309955965f48aafb4fc985aee92477',
  },
  {
    id: 'conscientiousness',
    numbers: [3, 8, 13, 18, 23, 28, 33, 38, 43, 48],
    key: '+-+-+-+-++',
    english: 'cac1555218683becf3b8a669a7b71eb59d34fddcaa304613f54432b09e48f59b',
  },
  {
    id: 'emotionalStability',
    numbers: [4, 9, 14, 19, 24, 29, 34, 39, 44, 49],
    key: '-+-+------',
    english: '7c551765ee93bc3bdea6735fc81a1eedd8df1a73f4c2738b54c60afe5eb9d120',
  },
  {
    id: 'intellectImagination',
    numbers: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50],
    key: '+-+-+-++++',
    english: '18ab84ae36db571062af06772011da62ef98443c8a0ffddc57d24d964d9b2328',
  },
];

function itemId(number) {
  return `BF50-${String(number).padStart(2, '0')}`;
}

const items = official.flatMap((dimension, dimensionIndex) => dimension.numbers.map((number, index) => ({
  number,
  id: itemId(number),
  dimension: dimension.id,
  dimensionIndex,
  direction: dimension.key[index] === '+' ? 'positive' : 'reverse',
}))).sort((a, b) => a.number - b.number);

// From IPIP's newScoringInstructions.htm. Use an explicit lookup table
// for the independent expected values, distinct from the production formula.
const points = { positive: [1, 2, 3, 4, 5], reverse: [5, 4, 3, 2, 1] };
const neutral = [30, 30, 30, 30, 30];
const mixed = '15254511122454232325135254555121213434325235334114';
// Collected in source item order, the keyed ten scores for each factor are:
// E 1+1+2+3+1+2+2+2+5+3; A 1+1+2+2+3+5+5+3+2+4;
// C 2+5+5+3+5+1+2+2+3+1; S 1+1+2+2+4+1+5+3+1+5;
// I 4+4+2+1+5+5+3+2+3+4.
const mixedScores = [22, 28, 29, 25, 33];

function responses(values) {
  assert.equal(values.length, items.length);
  return items.map(({ id }, index) => ({ questionId: id, optionId: `${id}-${values[index]}` }));
}

function expectScale(candidate, answerSet, expected) {
  assert.deepEqual(scoreScale(candidate, answerSet), {
    kind: 'scale',
    testId: candidate.id,
    version: candidate.versions,
    dimensions: official.map(({ id }, index) => ({
      id, score: expected[index], min: 10, max: 50, itemCount: 10,
    })),
  });
}

function expectedFromTable(values) {
  const totals = [0, 0, 0, 0, 0];
  for (const [index, item] of items.entries()) {
    totals[item.dimensionIndex] += points[item.direction][values[index] - 1];
  }
  return totals;
}

function choicesFromSharedState(engine) {
  return engine.answers.map(({ questionIndex, optionIndex }) => {
    const question = engine.currentTest.questions[questionIndex];
    return { questionId: question.id, optionId: question.options[optionIndex].id };
  });
}

test('IPIP source identity and polarity match all 50 official numbered items', () => {
  assert.deepEqual(bigFiveItems.map(({ id, dimension, direction }) => ({ id, dimension, direction })),
    items.map(({ id, dimension, direction }) => ({ id, dimension, direction })));
  for (const dimension of official) {
    const statements = dimension.numbers.map(number => bigFiveItems[number - 1].original);
    assert.ok(statements.every(statement => typeof statement === 'string' && statement.length > 0));
    assert.equal(createHash('sha256').update(statements.join('\n'), 'utf8').digest('hex'),
      dimension.english, dimension.id + ' exact source wording');
  }
  assert.equal(new Set(bigFiveItems.map(item => item.original)).size, 50);
  assert.equal(new Set(bigFiveItems.map(item => item.text)).size, 50);
});

test('each live scale question preserves official ID and key with five stable numeric response choices', () => {
  assert.equal(bigFiveTest.id, 'big-five');
  assert.equal(bigFiveTest.mode, 'scale');
  assert.deepEqual(bigFiveTest.versions, {
    content: 'big-five-ipip50-zh-hans-research-v1',
    scoring: 'ipip-bffm50-keyed-1-5-v1',
    report: 'big-five-p03-r02-raw-report-v1',
  });
  assert.equal(bigFiveTest.questions.length, 50);
  for (const [index, question] of bigFiveTest.questions.entries()) {
    const { id, dimension, direction } = items[index];
    assert.deepEqual({ id: question.id, dimension: question.dimension, direction: question.direction },
      { id, dimension, direction });
    assert.equal(question.question, bigFiveItems[index].text);
    assert.ok(question.options.every(option => !Object.hasOwn(option, 'scores')));
    assert.deepEqual(question.options.map(({ id: optionId, value }) => [optionId, value]),
      [1, 2, 3, 4, 5].map(value => [`${id}-${value}`, value]));
  }
});

for (const [dimensionIndex, dimension] of official.entries()) {
  test(`${dimension.id}: all ten items accept 1–5 with exact polarity and affect no other factor`, () => {
    for (const [position, number] of dimension.numbers.entries()) {
      const lookup = dimension.key[position] === '+' ? points.positive : points.reverse;
      for (const [offset, keyed] of lookup.entries()) {
        const values = Array(50).fill(3);
        values[number - 1] = offset + 1;
        const expected = [...neutral];
        expected[dimensionIndex] += keyed - 3;
        expectScale(bigFiveTest, responses(values), expected);
      }
    }
  });
}

const fixtures = [
  ['neutral raw 3', '3'.repeat(50), neutral],
  ['direction-keyed minimum', items.map(item => item.direction === 'positive' ? 1 : 5), [10, 10, 10, 10, 10]],
  ['direction-keyed maximum', items.map(item => item.direction === 'positive' ? 5 : 1), [50, 50, 50, 50, 50]],
  ['all raw 1', '1'.repeat(50), [30, 26, 26, 42, 22]],
  ['all raw 5', '5'.repeat(50), [30, 34, 34, 18, 38]],
  ['mixed manually totalled', mixed, mixedScores],
];
for (const [label, values, expected] of fixtures) {
  test(`IPIP fixed vector: ${label}`, () => {
    expectScale(bigFiveTest, responses(values), expected);
  });
}

test('stable response IDs survive reordered questions, options and response arrival', () => {
  const reordered = {
    ...bigFiveTest,
    questions: bigFiveTest.questions.map(question => ({
      ...question, options: [...question.options].reverse(),
    })).reverse(),
  };
  expectScale(reordered, responses(mixed).reverse(), mixedScores);
});

test('shared answer lifecycle replaces positive and negative responses without accumulating and resets cleanly', () => {
  const engine = new TestEngine();
  engine.startTest(bigFiveTest);
  for (const [index, value] of [...mixed].entries()) {
    assert.equal(engine.selectAnswer(index, Number(value) - 1), true);
    if (index < mixed.length - 1) assert.equal(engine.goNext(), true);
  }
  assert.equal(engine.isComplete(), true);
  expectScale(bigFiveTest, choicesFromSharedState(engine), mixedScores);
  while (engine.currentIndex > 3) assert.equal(engine.goBack({ keepAnswer: true }), true);
  assert.equal(engine.selectAnswer(3, 0), true); // BF50-04, reverse keyed: raw 5 -> 1.
  assert.equal(engine.selectAnswer(3, 0), true);
  expectScale(bigFiveTest, choicesFromSharedState(engine), [22, 28, 29, 29, 33]);
  while (engine.currentIndex > 0) assert.equal(engine.goBack({ keepAnswer: true }), true);
  assert.equal(engine.selectAnswer(0, 4), true); // BF50-01, positive keyed: raw 1 -> 5.
  assert.equal(engine.selectAnswer(0, 4), true);
  assert.equal(engine.selectAnswer(0, 5), false);
  assert.equal(engine.answers.length, 50);
  expectScale(bigFiveTest, choicesFromSharedState(engine), [26, 28, 29, 29, 33]);
  engine.reset();
  assert.equal(engine.isComplete(), false);
  assert.equal(scoreScale(bigFiveTest, choicesFromSharedState(engine)), null);
  engine.startTest(bigFiveTest);
  assert.equal(engine.firstUnansweredIndex(), 0);
  assert.equal(scoreScale(bigFiveTest, choicesFromSharedState(engine)), null);
});

test('score rejects incomplete, duplicated, extra, foreign, ambiguous and malformed responses', () => {
  const valid = responses(mixed);
  const rest = valid.slice(1);
  const invalid = [
    undefined, null, {}, [],
    rest, valid.slice(0, -1), [...valid, valid[0]], [valid[1], ...rest],
    [null, ...rest], [undefined, ...rest], [[], ...rest],
    [{ questionIndex: 0, optionIndex: 0 }, ...rest],
    [{ questionId: 'BF50-51', optionId: 'BF50-51-1' }, ...rest],
    [{ questionId: 'BF50-01', optionId: 'BF50-02-1' }, ...rest],
    [{ questionId: 'BF50-01', optionId: 'BF50-01-0' }, ...rest],
    [{ questionId: 'BF50-01', optionId: 'BF50-01-6' }, ...rest],
    [{ questionId: 'BF50-01', optionId: 'BF50-01-1.5' }, ...rest],
    [{ questionId: 'BF50-01', optionId: 'BF50-01-1 ' }, ...rest],
    [{ questionId: 'BF50-01', optionId: 1 }, ...rest],
    [{ questionId: 1, optionId: 'BF50-01-1' }, ...rest],
  ];
  for (const [index, instance] of invalid.entries()) {
    assert.equal(scoreScale(bigFiveTest, instance), null, `malformed case ${index}`);
  }
  const sparse = [...valid];
  delete sparse[0];
  assert.equal(scoreScale(bigFiveTest, sparse), null, 'sparse answer array');
  for (const id of ['', undefined, 5]) {
    assert.equal(scoreScale({ ...bigFiveTest, id }, valid), null, 'report requires a valid test ID');
  }
  expectScale(bigFiveTest, valid, mixedScores);
});

test('256 fixed-seed full vectors agree with independent table and replay deterministically', context => {
  const seed = 0x50495031;
  let state = seed;
  for (let sample = 0; sample < 256; sample++) {
    const values = Array.from({ length: 50 }, () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return 1 + state % 5;
    });
    const expected = expectedFromTable(values);
    const original = responses(values);
    expectScale(bigFiveTest, original, expected);
    expectScale(bigFiveTest, [...original].reverse(), expected);
  }
  context.diagnostic(`independent scalar response lookup for 256 fixed-seed vectors (seed=0x${seed.toString(16)})`);
});
