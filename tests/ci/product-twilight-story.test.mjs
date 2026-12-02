import assert from 'node:assert/strict';
import test from 'node:test';
import { allTests } from '../../js/data.js';
import { buildCandidateReport, listCandidateTests } from '../../js/productContent.js';
import { createTwilightStationStory } from '../../js/productTwilightStoryContent.js';
import { TestEngine } from '../../js/tests.js';

// Fixed independently of the runtime score data. Letters are identifiers, not display slots.
const motifs = ['sound', 'shadow', 'paper', 'trail'];
const display = ['ABCD', 'CDAB', 'BCDA', 'DABC', 'DABC', 'BCDA', 'CDAB', 'ABCD'];
const fixtures = [
  ['AAAAAAAA', [8, 0, 0, 0], [motifs[0]]],
  ['BBBBBBBB', [0, 8, 0, 0], [motifs[1]]],
  ['CCCCCCCC', [0, 0, 8, 0], [motifs[2]]],
  ['DDDDDDDD', [0, 0, 0, 8], [motifs[3]]],
  ['AAAABBCC', [4, 2, 2, 0], [motifs[0]]],
  ['AAABCCDD', [3, 1, 2, 2], [motifs[0]]],
  ['AAABBBCC', [3, 3, 2, 0], [motifs[0], motifs[1]]],
  ['ACBDDBCA', [2, 2, 2, 2], motifs],
  ['ABABCDCD', [2, 2, 2, 2], motifs],
];

const story = createTwilightStationStory((id, question, options) => ({
  id, question, options: options.map(([letter, text, scores]) => ({ id: `${id}-${letter}`, letter, text, scores })),
}));

function select(engine, index, letter) {
  const quizItem = story.questions[index];
  const optionIndex = quizItem.options.findIndex(({ id }) => id === `${quizItem.id}-${letter}`);
  assert.notEqual(optionIndex, -1);
  assert.equal(engine.selectAnswer(index, optionIndex), true);
}

function attempt(letters) {
  const engine = new TestEngine();
  engine.startTest(story);
  [...letters].forEach((letter, index) => select(engine, index, letter));
  return engine;
}

function assertResult(engine, [letters, scores, winners]) {
  const result = engine.calculateResult();
  const points = Object.fromEntries(result.allScores.map(({ key, score }) => [key, score]));
  assert.deepEqual(motifs.map(motif => points[motif]), scores);
  const report = buildCandidateReport(story, result, engine.answers);
  assert.deepEqual(Object.keys(report), ['testId', 'version', 'winners']);
  assert.deepEqual(report.version, story.versions);
  assert.deepEqual(report.winners.map(winner => winner.key), winners);
  for (const winner of report.winners) {
    const relevant = [...letters].flatMap((letter, index) => {
      if (motifs['ABCD'.indexOf(letter)] !== winner.key) return [];
      const question = story.questions[index];
      const option = question.options.find(item => item.letter === letter);
      return [{ questionId: question.id, optionId: option.id, text: option.text, weight: 1 }];
    });
    assert.deepEqual(winner.evidence, relevant.slice(0, 2));
  }
}

test('twilight story is separate from old bank, with equal motif placements and distinct endings', () => {
  assert.equal(allTests.some(test => test.id === story.id), false);
  assert.equal(listCandidateTests().some(test => test.id === story.id), false);
  assert.equal(story.questionCount, 8);
  assert.deepEqual(Object.keys(story.results), motifs);
  const slots = motifs.map(() => Array(4).fill(0));
  story.questions.forEach((question, index) => {
    assert.equal(question.id, `TS-0${index + 1}`);
    assert.equal(question.options.map(option => option.letter).join(''), display[index]);
    question.options.forEach((option, position) => {
      const motifIndex = 'ABCD'.indexOf(option.letter);
      assert.equal(option.id, `${question.id}-${option.letter}`);
      assert.deepEqual(option.scores, { [motifs[motifIndex]]: 1 });
      slots[motifIndex][position]++;
    });
  });
  for (const counts of slots) assert.deepEqual(counts, [2, 2, 2, 2]);
  for (const field of ['name', 'example', 'strength', 'rationale', 'action']) {
    const entries = Object.values(story.results).map(winner => winner[field]);
    assert.equal(new Set(entries).size, motifs.length);
    assert.ok(entries.every(entry => typeof entry === 'string' && entry.length > 0));
  }
  assert.deepEqual(story.versions, Object.fromEntries(['content', 'scoring', 'report'].map(kind => [kind,
    `twilight-station-story-rc13-r01-${kind}-v1`,
  ])));
});

test('twilight independent vectors preserve ties, evidence and a revised choice', () => {
  for (const fixture of fixtures) assertResult(attempt(fixture[0]), fixture);
  const engine = attempt('AAABCCDD');
  select(engine, 1, 'B');
  assert.equal(engine.answers.length, 8);
  assertResult(engine, ['ABABCCDD', [2, 2, 2, 2], motifs]);
});

test('twilight story refuses incomplete, duplicate and inconsistent attempts', () => {
  const incomplete = attempt('AAAAAAA');
  assert.equal(incomplete.calculateResult(), null);
  const full = attempt('AAAAAAAA');
  const result = full.calculateResult();
  assert.equal(buildCandidateReport(story, result, incomplete.answers), null);
  assert.equal(buildCandidateReport(story, result, [...full.answers.slice(0, -1), full.answers[0]]), null);
  assert.equal(buildCandidateReport(story, result, [...full.answers.slice(0, -1), { questionIndex: 7, optionIndex: -1 }]), null);
  const tampered = { ...result, allScores: result.allScores.map(row => ({ ...row, score: 2 })) };
  assert.equal(buildCandidateReport(story, tampered, full.answers), null);
});
