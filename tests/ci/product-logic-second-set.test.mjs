import assert from 'node:assert/strict';
import test from 'node:test';
import { scoreCorrectness } from '../../js/productCorrectness.js';
import { logicTest } from '../../js/productLogic.js';
import { secondLogicTest } from '../../js/productLogicSecondSet.js';

const bank = secondLogicTest;
const shapes = ['circle', 'triangle', 'square', 'diamond'];
const endings = 'BACDADCB';
const allA = 'AAAAAAAA';
const q = bank.questions;
const choices = (index, accept) => q[index].options.filter(accept).map(option => option.id.at(-1));
const response = vector => q.map(({ id }, index) => ({ questionId: id, optionId: `${id}-${vector[index]}` }));

test('two distinct banks preserve ids and versions with balanced four-way placement', () => {
  assert.equal(logicTest.questions.length, 16);
  assert.equal(logicTest.versions.content, 'logic-challenge-p03-r03-content-v1');
  assert.equal(bank.id, 'logic-challenge-set-2');
  assert.equal(q.length, 8);
  for (const [index, question] of q.entries()) {
    const id = `LG2-${String(index + 1).padStart(2, '0')}`;
    assert.equal(question.id, id);
    assert.deepEqual(question.options.map(option => option.id), [...'ABCD'].map(letter => `${id}-${letter}`));
    assert.equal(new Set(question.options.map(option => option.text)).size, 4);
    assert.ok(question.explanation.length >= 25);
    assert.ok(question.options.every(option => option.feedback.length > 8));
  }
  assert.equal(new Set([...q, ...logicTest.questions].map(item => item.id)).size, 24);
  assert.deepEqual([...endings].sort(), [...'AABBCCDD']);
});

test('the two drawing rules independently yield unique choices and every map direction stays on grid', () => {
  const nextShape = shape => shapes[(shapes.indexOf(shape) + 1) % shapes.length];
  const rowRule = ([left, middle]) => ({
    shape: nextShape(middle.shape), fill: left.fill === middle.fill ? 'outline' : 'solid',
  });
  assert.deepEqual(rowRule(q[0].visual.cells.slice(0, 2)), q[0].visual.cells[2]);
  const expected = rowRule(q[0].visual.cells.slice(3, 5));
  assert.deepEqual(choices(0, ({ visual }) => visual.cells[0].shape === expected.shape &&
    visual.cells[0].fill === expected.fill), ['B']);

  // Four-position cycle. Explicitly verify that ignoring the reverse step gives a different choice.
  const applyStamp = reverse => shapes[((0 + 2 + (reverse ? -3 : 3)) % 4 + 4) % 4];
  assert.deepEqual(choices(1, ({ visual }) => visual.cells[0].shape === applyStamp(true) &&
    visual.cells[0].fill === 'solid'), ['A']);
  assert.deepEqual(choices(1, ({ visual }) => visual.cells[0].shape === applyStamp(false) &&
    visual.cells[0].fill === 'solid'), ['C']);

  const offsets = { up: [-1, 0], right: [0, 1], down: [1, 0], left: [0, -1] };
  const map = q[4].visual.cells;
  function move([row, column], respectFill = true) {
    const { direction, fill } = map[row * 3 + column];
    const sign = respectFill && fill === 'solid' ? -1 : 1;
    const [dr, dc] = offsets[direction];
    return [row + dr * sign, column + dc * sign];
  }
  for (const [index, cell] of map.entries()) {
    assert.equal(cell.shape, 'arrow');
    const [row, column] = move([Math.floor(index / 3), index % 3]);
    assert.ok(row >= 0 && row < 2 && column >= 0 && column < 3);
  }
  const successive = Array.from({ length: 3 }).reduce(points => [...points, move(points.at(-1))], [[0, 1]]);
  assert.deepEqual(successive, [[0, 1], [1, 1], [1, 2], [0, 2]]);
  const [row, column] = successive.at(-1);
  assert.deepEqual(choices(4, option => option.text === `${['上', '下'][row]}排${['左', '中', '右'][column]}格`), ['A']);
});

test('sequence, silhouette, schedule and lamp constraints independently produce unique picks', () => {
  const sequence = [2, 5];
  while (sequence.length < 7) sequence.push(sequence.at(-1) + sequence.at(-2) + 1);
  assert.deepEqual(sequence, [2, 5, 8, 14, 23, 38, 62]);
  assert.deepEqual(choices(2, option => Number(option.text) === sequence.at(-1)), ['C']);

  const applyRound = value => value % 2 === 0 ? value / 2 : value + 5;
  const rounds = Array.from({ length: 5 }).reduce(values => [...values, applyRound(values.at(-1))], [17]);
  assert.deepEqual(rounds, [17, 22, 11, 16, 8, 4]);
  assert.deepEqual(choices(3, option => Number(option.text) === rounds.at(-1)), ['D']);

  const piles = [2, 1, 3, 1, 3, 2];
  const moves = piles.flatMap((_, start) => piles.flatMap((_, end) => {
    if (start === end) return [];
    const changed = piles.map((height, index) => height - Number(start === index) + Number(end === index));
    const outline = changed.slice(0, 3).map((height, index) => Math.max(height, changed[index + 3]));
    return outline.join() === '2,2,3' && changed[1] === changed[4] ? [[start, end]] : [];
  }));
  assert.deepEqual(moves, [[4, 1]]);
  const location = index => `${index < 3 ? '前排' : '后排'}第 ${index % 3 + 1} 列`;
  const [start, end] = moves[0];
  assert.deepEqual(choices(5, option => option.text === `从${location(start)}移到${location(end)}`), ['D']);

  const objects = ['剪刀', '胶带', '尺子', '文件夹'];
  function arrangements(left) {
    if (!left.length) return [[]];
    return left.flatMap(object => arrangements(left.filter(other => object !== other))
      .map(rest => [object, ...rest]));
  }
  const schedules = arrangements(objects).filter(times =>
    times.indexOf('胶带') - times.indexOf('剪刀') >= 2 && times.indexOf('文件夹') - times.indexOf('尺子') === 1);
  assert.equal(schedules.length, 1);
  assert.deepEqual(choices(6, option => option.text === schedules[0].join('、')), ['C']);

  const allowed = [...Array(8).keys()].map(number => [4, 2, 1].map(bit => Number(Boolean(number & bit))))
    .filter(([a, b, c]) => [1 - a, 1 - b, c ^ (1 - b)].join() === '0,0,1');
  assert.equal(allowed.length, 1);
  assert.deepEqual(choices(7, option => option.text === allowed[0].map(on => on ? '亮' : '灭').join('、')), ['B']);
});

test('fixed vectors score only this set; stale or foreign keys are rejected', () => {
  assert.deepEqual(q.map(question => question.correctOptionId.at(-1)), [...endings]);
  const perfect = scoreCorrectness(bank, response(endings));
  assert.deepEqual({ count: perfect.correctCount, total: perfect.total, percent: perfect.accuracyPercent },
    { count: 8, total: 8, percent: 100 });
  const mixed = scoreCorrectness(bank, response(allA));
  assert.equal(mixed.correctCount, 2);
  assert.equal(mixed.accuracyPercent, 25);
  assert.deepEqual(mixed.categories.map(({ correctCount, total }) => [correctCount, total]), [[1, 2], [0, 2], [1, 2], [0, 2]]);
  assert.deepEqual(mixed.version, bank.versions);
  assert.equal(scoreCorrectness(bank, response(endings).slice(1)), null);
  assert.equal(scoreCorrectness(bank, [{ questionId: 'LG2-01', optionId: 'LGC-01-A' }, ...response(endings).slice(1)]), null);
  assert.equal(scoreCorrectness(logicTest, response(endings)), null);
});
