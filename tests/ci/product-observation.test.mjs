import assert from 'node:assert/strict';
import test from 'node:test';
import { scoreCorrectness } from '../../js/productCorrectness.js';
import { observationTest } from '../../js/productObservationContent.js';
import { describeObservationMark, renderObservationVisual } from '../../js/productObservationView.js';

// Independent blind readout of the two physical print grids. No scores or keys
// from the authored module enter the expected calculation.
const oracle = [
  ['OBS-01', 'B', 'fill', '赤褐 · 空心方形', '赤褐 · 实心方形'],
  ['OBS-02', 'C', 'shape', '赤褐 · 向上箭头', '赤褐 · 向右箭头'],
  ['OBS-03', 'A', 'shape', '深蓝 · 实心圆形', '深蓝 · 实心方形'],
  ['OBS-04', 'D', 'ink', '金棕 · 实心菱形', '深蓝 · 实心菱形'],
];
const suffixes = ['A', 'B', 'C', 'D'];
const response = (questionId, suffix) => ({ questionId, optionId: `${questionId}-${suffix}` });

test('each original print pair has one literal change, with matching text and visual coordinates', () => {
  assert.equal(observationTest.id, 'observation-challenge');
  assert.deepEqual(observationTest.questions.map(question => question.id), oracle.map(([id]) => id));
  for (let index = 0; index < oracle.length; index++) {
    const [id, expected, changedField, beforeWords, afterWords] = oracle[index];
    const question = observationTest.questions[index];
    const { before, after } = question.visual;
    assert.deepEqual(question.options.map(option => option.id), suffixes.map(letter => `${id}-${letter}`));
    assert.deepEqual(question.options.map(option => option.text), ['A · 左上', 'B · 右上', 'C · 左下', 'D · 右下']);
    assert.equal(question.correctOptionId, `${id}-${expected}`);
    assert.equal(before.length, 4);
    assert.equal(after.length, 4);
    const change = before.flatMap((mark, cell) => Object.keys(mark)
      .filter(field => mark[field] !== after[cell][field]).map(field => [suffixes[cell], field]));
    assert.deepEqual(change, [[expected, changedField]]);
    const words = before.flatMap((mark, cell) => describeObservationMark(mark) === describeObservationMark(after[cell])
      ? [] : [[suffixes[cell], describeObservationMark(mark), describeObservationMark(after[cell])]]);
    assert.deepEqual(words, [[expected, beforeWords, afterWords]]);
    const visual = renderObservationVisual(question.visual);
    assert.doesNotMatch(visual, /data-.*(?:correct|selected)|变了|正确|OBS-/);
    assert.equal((visual.match(/aria-hidden="true"/g) ?? []).length, 8);
  }
});

test('shared correctness scorer matches each of the 256 complete answer combinations', () => {
  const frequencies = [0, 0, 0, 0, 0];
  for (let combination = 0; combination < 4 ** 4; combination++) {
    const selected = oracle.map((_, index) => suffixes[Math.floor(combination / 4 ** index) % 4]);
    const actual = oracle.map(([id], index) => response(id, selected[index]));
    const expectedByQuestion = oracle.map(([, letter], index) => selected[index] === letter);
    const expectedCount = expectedByQuestion.filter(Boolean).length;
    const result = scoreCorrectness(observationTest, actual);
    assert.equal(result.correctCount, expectedCount);
    assert.equal(result.total, 4);
    assert.deepEqual(result.questions.map(question => question.isCorrect), expectedByQuestion);
    assert.deepEqual(result, scoreCorrectness(observationTest, actual.reverse()));
    frequencies[expectedCount] += 1;
  }
  assert.deepEqual(frequencies, [81, 108, 54, 12, 1]);
});

test('missing, duplicate, cross-round and foreign responses cannot create an observation report', () => {
  const expected = oracle.map(([id, letter]) => response(id, letter));
  const firstThree = expected.slice(0, 3);
  for (const invalid of [
    firstThree,
    [...firstThree, expected[0]],
    [...firstThree, response('OBS-04', 'E')],
    [...firstThree, response('LGC-01', 'D')],
    [...firstThree, { questionId: 'OBS-04', optionId: 'OBS-01-B' }],
    [...expected, response('OBS-05', 'D')],
  ]) assert.equal(scoreCorrectness(observationTest, invalid), null);
  const changed = [...expected.slice(0, 3), response('OBS-04', 'A')];
  assert.equal(scoreCorrectness(observationTest, changed).correctCount, 3);
  assert.deepEqual(scoreCorrectness(observationTest, expected).version, {
    content: 'observation-challenge-rc20-r02-content-v1',
    scoring: 'observation-challenge-rc20-r02-scoring-v1',
    report: 'observation-challenge-rc20-r02-report-v1',
  });
});
