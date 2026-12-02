import assert from 'node:assert/strict';
import test from 'node:test';
import { allTests } from '../../js/data.js';
import { buildCandidateReport, listCandidateTests } from '../../js/productContent.js';
import { createRelationshipPlans } from '../../js/productRelationshipContent.js';
import { TestEngine } from '../../js/tests.js';

// Independent scoring reference from the editorial spec. Letter IDs retain their
// meaning even though each direction appears in different display positions.
const keys = ['confirm-time', 'shared-time', 'personal-time', 'fallback'];
const order = ['ABCD', 'CDAB', 'BCDA', 'DABC', 'BCDA', 'DABC', 'ABCD', 'CDAB'];
const vectors = [
  { choices: 'AAAAAAAA', scores: [8, 0, 0, 0], winners: [keys[0]] },
  { choices: 'BBBBBBBB', scores: [0, 8, 0, 0], winners: [keys[1]] },
  { choices: 'CCCCCCCC', scores: [0, 0, 8, 0], winners: [keys[2]] },
  { choices: 'DDDDDDDD', scores: [0, 0, 0, 8], winners: [keys[3]] },
  { choices: 'ACBDBDAC', scores: [2, 2, 2, 2], winners: keys },
  { choices: 'AABBCCDD', scores: [2, 2, 2, 2], winners: keys },
  { choices: 'AAAABBCC', scores: [4, 2, 2, 0], winners: [keys[0]] },
  { choices: 'AAABBCCD', scores: [3, 2, 2, 1], winners: [keys[0]], near: [keys[1], keys[2]] },
  { choices: 'AAABBBCC', scores: [3, 3, 2, 0], winners: [keys[0], keys[1]] },
  { choices: 'ADAABBCC', scores: [3, 2, 2, 1], winners: [keys[0]], near: [keys[1], keys[2]] },
  { choices: 'ADABBCCD', scores: [2, 2, 2, 2], winners: keys },
];

const candidate = createRelationshipPlans((id, prompt, options) => ({
  id,
  question: prompt,
  options: options.map(([letter, text, scores]) => ({ id: `${id}-${letter}`, letter, text, scores })),
}));

function select(engine, index, letter) {
  const quizItem = candidate.questions[index];
  const optionIndex = quizItem.options.findIndex(({ id }) => id === `${quizItem.id}-${letter}`);
  assert.notEqual(optionIndex, -1);
  assert.equal(engine.selectAnswer(index, optionIndex), true);
}

function attempt(choices) {
  const engine = new TestEngine();
  engine.startTest(candidate);
  [...choices].forEach((letter, index) => select(engine, index, letter));
  return engine;
}

function assertResult(engine, { choices, scores, winners, near }) {
  const result = engine.calculateResult();
  const allScores = Object.fromEntries(result.allScores.map(({ key, score }) => [key, score]));
  assert.deepEqual(keys.map(key => allScores[key]), scores);
  assert.equal(Object.values(allScores).reduce((total, score) => total + score), 8);
  const report = buildCandidateReport(candidate, result, engine.answers);
  assert.deepEqual(report.winners.map(({ key }) => key), winners);
  assert.deepEqual(report.near?.map(({ key }) => key), near);
  assert.deepEqual(report.version, candidate.versions);
  assert.deepEqual(Object.keys(report), ['testId', 'version', 'winners', ...(near ? ['near'] : [])]);
  for (const direction of [...report.winners, ...report.near ?? []]) {
    const evidence = [...choices].flatMap((letter, index) => {
      if (keys['ABCD'.indexOf(letter)] !== direction.key) return [];
      const question = candidate.questions[index];
      const option = question.options.find(item => item.letter === letter);
      return [{ questionId: question.id, optionId: option.id, text: option.text, weight: 1 }];
    });
    assert.deepEqual(direction.evidence, evidence.slice(0, 2));
  }
}

test('relationship source preserves base catalog and legacy, with stable balanced one-point directions', () => {
  assert.equal(listCandidateTests().some(quiz => quiz.id === candidate.id), false);
  assert.equal(allTests.some(quiz => quiz.id === candidate.id), false);
  const legacy = allTests.find(quiz => quiz.id === 'love-animal');
  assert.equal(legacy.questions.length, 8);
  assert.deepEqual(legacy.questions[0].options[0].scores, { cat: 3, bear_love: 1 });
  assert.deepEqual(candidate.versions, {
    content: 'relationship-plans-rc08-r02-content-v1',
    scoring: 'relationship-plans-rc08-r02-scoring-v1',
    report: 'relationship-plans-rc08-r02-report-v1',
  });
  assert.equal(candidate.questionCount, 8);
  assert.deepEqual(Object.keys(candidate.results), keys);
  const placements = Object.fromEntries(keys.map(key => [key, [0, 0, 0, 0]]));
  candidate.questions.forEach((question, index) => {
    assert.equal(question.id, `RP-0${index + 1}`);
    assert.equal(question.options.map(({ letter }) => letter).join(''), order[index]);
    question.options.forEach(({ id, letter, scores }, position) => {
      assert.equal(id, `${question.id}-${letter}`);
      const key = keys['ABCD'.indexOf(letter)];
      assert.deepEqual(scores, { [key]: 1 });
      placements[key][position]++;
    });
  });
  for (const counts of Object.values(placements)) assert.deepEqual(counts, [2, 2, 2, 2]);
  for (const field of ['name', 'headline', 'rationale', 'example', 'strength', 'limitation', 'action']) {
    const results = Object.values(candidate.results).map(result => result[field]);
    assert.ok(results.every(result => typeof result === 'string' && result.length > 0));
    assert.equal(new Set(results).size, 4);
  }
});

test('relationship fixed vectors preserve highest ties, relevant evidence and near results', () => {
  for (const vector of vectors) assertResult(attempt(vector.choices), vector);
  const engine = attempt('AAABBCCD');
  select(engine, 1, 'D');
  assert.equal(engine.answers.length, 8);
  assertResult(engine, vectors.find(({ choices }) => choices === 'ADABBCCD'));
});

test('relationship refuses report output for incomplete, duplicate and inconsistent attempts', () => {
  const incomplete = attempt('AAAAAAA');
  assert.equal(incomplete.calculateResult(), null);
  const full = attempt('AAAAAAAA');
  const result = full.calculateResult();
  assert.equal(buildCandidateReport(candidate, result, incomplete.answers), null);
  assert.equal(buildCandidateReport(candidate, result, [...full.answers.slice(0, -1), full.answers[0]]), null);
  assert.equal(buildCandidateReport(candidate, result, [...full.answers.slice(0, -1), {
    questionIndex: 7, optionIndex: -1,
  }]), null);
  assert.equal(buildCandidateReport(candidate, {
    ...result, allScores: result.allScores.map(entry => ({ ...entry, score: 2 })),
  }, full.answers), null);
});
