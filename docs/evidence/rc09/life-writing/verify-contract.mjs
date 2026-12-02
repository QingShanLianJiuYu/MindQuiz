import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

assert.equal(process.argv.length, 3, 'Pass the exported source directory.');
const source = process.argv[2];
const fixture = JSON.parse(await readFile(new URL('./current-contract.json', import.meta.url), 'utf8'));
const { allTests } = await import(pathToFileURL(resolve(source, 'js/data.js')));
const { TestEngine } = await import(pathToFileURL(resolve(source, 'js/tests.js')));
const testById = id => allTests.find(item => item.id === id);
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

for (const expected of fixture.compatibility) {
  const { id, questions, results } = testById(expected.id);
  assert.equal(questions.length, expected.questions);
  assert.equal(questions.reduce((sum, question) => sum + question.options.length, 0), expected.options);
  assert.equal(digest({ id, questions, results }), expected.priorQuestionAndResultBytesDigest, id);
}

const lifeMovie = testById('life-movie');
for (const expected of fixture.lifeMovie.fixed) {
  const engine = new TestEngine();
  engine.startTest(lifeMovie);
  for (const [index, letter] of [...expected.choices].entries()) {
    const choice = lifeMovie.questions[index].options.findIndex(option => option.letter === letter);
    assert.ok(choice >= 0);
    assert.equal(engine.selectAnswer(index, choice), true);
  }
  const result = engine.calculateResult();
  const scores = Object.keys(lifeMovie.results).map(key => result.allScores.find(row => row.key === key).score);
  assert.deepEqual(scores, expected.scores, expected.label);
  assert.equal(result.key, expected.winner);
}

const decision = testById('decision-style');
const thinking = testById('thinking-patterns');
let positions = 0;
for (const [questionIndex, question] of thinking.questions.entries()) {
  for (const [position, option] of question.options.entries()) {
    const mapped = Object.fromEntries(Object.entries(option.scores).map(([key, value]) => [key === 'logical' ? 'rational' : key, value]));
    assert.deepEqual(mapped, decision.questions[questionIndex].options[position].scores);
    positions += 1;
  }
}
assert.equal(positions, fixture.decisionThinking.equivalentPositions);
console.log(JSON.stringify({ legacyDefinitions: fixture.compatibility.length, retainedLifeMovieVectors: fixture.lifeMovie.fixed.length,
  equivalentDecisionThinkingPositions: positions }));
