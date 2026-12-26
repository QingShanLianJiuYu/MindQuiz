import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

async function suite(root) {
  const load = name => import(pathToFileURL(resolve(root, 'js/' + name + '.js')));
  const manifest = createHash('sha256').update(readFileSync(resolve(root, 'artifact-manifest.json'))).digest('hex');
  const { getCandidateTest, buildCandidateReport } = await load('productContent');
  const { TestEngine } = await load('tests');
  const { candidateHistoryPractices } = await load('productStorage');
  const quiz = getCandidateTest('happiness-source');
  function answer(indices, test = quiz) {
    const engine = new TestEngine();
    engine.startTest(test);
    indices.forEach((j, i) => assert.ok(engine.selectAnswer(i, j)));
    const result = engine.calculateResult();
    return { scores: result.allScores.map(({ key, score }) => [key, score]),
      report: buildCandidateReport(test, result, engine.answers) };
  }
  return { quiz, manifest, answer, history: row => candidateHistoryPractices(row, quiz) };
}

const [old, next] = await Promise.all(process.argv.slice(2).map(suite));
assert.equal(old.quiz.versions.report, 'happiness-source-p02-r02-report-v3');
assert.equal(next.quiz.versions.report, 'happiness-source-p02-r02-report-v4');
assert.deepEqual({ ...next.quiz, versions: { ...next.quiz.versions, report: old.quiz.versions.report } }, old.quiz);
const counts = { cases: 0, winners: 0, secondaryRecall: 0, tiedSecondary: 0, preferenceOnly: 0, history: 0 };
const first = {};
for (let number = 0; number < 4 ** 6; number++) {
  const choices = Array.from(number.toString(4).padStart(6, '0'), Number);
  const before = old.answer(choices);
  const after = next.answer(choices);
  assert.deepEqual(before.scores, after.scores);
  assert.deepEqual(next.answer(choices, old.quiz), before);
  const { winners } = after.report;
  assert.deepEqual({ ...after.report, version: old.quiz.versions,
    winners: winners.map(({ secondaryRecall, ...rest }) => rest) }, before.report);
  for (const winner of winners) {
    // Independent expectations from the frozen H grid. A direct choice is
    // worth 3 and an associated choice is worth 1 in each of the six rows.
    const weights = choices.map((j, i) => old.quiz.questions[i].options[j].scores[winner.key] ?? 0);
    const memory = [weights[0], weights[4], weights[5]];
    const wish = weights.slice(1, 4);
    const secondary = Math.max(...memory) === 1;
    assert.equal(Boolean(winner.secondaryRecall), secondary);
    assert.equal(Boolean(winner.preferenceOnly), Math.max(...memory) === 0);
    if (secondary) {
      assert.equal(Math.max(...wish), 3);
      first[winner.key] ??= choices.map(i => i + 1).join('');
      counts.secondaryRecall++;
      if (winners.length > 1) counts.tiedSecondary++;
    }
    if (winner.preferenceOnly) counts.preferenceOnly++;
    counts.winners++;
  }
  const record = { testId: old.quiz.id, testName: old.quiz.name, version: old.quiz.versions,
    winners: winners.map(({ key, name }) => ({ key, name })) };
  const actions = old.history(record);
  assert.equal(actions.length, winners.length);
  assert.deepEqual(next.history(record), actions);
  counts.history++;
  counts.cases++;
}
assert.deepEqual(counts, { cases: 4096, winners: 5336, secondaryRecall: 544,
  tiedSecondary: 405, preferenceOnly: 91, history: 4096 });
console.log(JSON.stringify({ v3: old.manifest, v4: next.manifest, counts, first }, null, 2));
