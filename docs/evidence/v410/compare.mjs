import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

async function load(base) {
  const get = name => import(pathToFileURL(resolve(base, 'js', name + '.js')));
  const { TestEngine } = await get('tests');
  const { getCandidateTest, buildCandidateReport } = await get('productContent');
  const { candidateHistoryPractices } = await get('productStorage');
  const manifest = createHash('sha256').update(readFileSync(resolve(base, 'artifact-manifest.json'))).digest('hex');
  return { manifest, TestEngine, getCandidateTest, buildCandidateReport, candidateHistoryPractices };
}
const [previous, current] = await Promise.all(process.argv.slice(2).map(load));
const data = { before: previous.manifest, after: current.manifest, tests: [] };
for (const id of ['happiness-source', 'meeting-role']) {
  const a = previous.getCandidateTest(id);
  const b = current.getCandidateTest(id);
  const happiness = id === 'happiness-source';
  const edits = happiness ? ['relational.example', 'achievement.example', 'freedom.example', 'serenity.example', 'freedom.strength'] : ['verification.limitation'];
  const normalized = structuredClone(b);
  for (const field of edits) {
    const [key, name] = field.split('.');
    assert.notEqual(a.results[key][name], b.results[key][name]);
    normalized.results[key][name] = a.results[key][name];
  }
  normalized.versions.report = a.versions.report;
  assert.deepEqual(normalized, a, 'No other changes to the questionnaire or scoring');
  const result = { id, from: a.versions.report, to: b.versions.report, edits, total: 0, ties: 0,
    preferenceOnly: 0, preferenceOnlyTies: 0, examples: {}, mixedExamples: 0, historyChecked: 0 };
  function evaluate(suite, quiz, answer) {
    const engine = new suite.TestEngine();
    engine.startTest(quiz);
    answer.forEach((v, i) => assert.ok(engine.selectAnswer(i, v)));
    const score = engine.calculateResult();
    return { score, report: suite.buildCandidateReport(quiz, score, engine.answers) };
  }
  function project(report) {
    return [report.winners, report.near ?? []].map(entries => entries.map(({ key, name, basis, evidence, action }) =>
      ({ key, name, basis, evidence, action })));
  }
  function visit(answer) {
    if (answer.length < a.questions.length) {
      a.questions[answer.length].options.forEach((_, index) => visit([...answer, index]));
      return;
    }
    const old = evaluate(previous, a, answer);
    const next = evaluate(current, b, answer);
    assert.deepEqual(project(next.report), project(old.report));
    assert.deepEqual(next.score.allScores.map(row => [row.key, row.score]), old.score.allScores.map(row => [row.key, row.score]));
    const { winners } = next.report;
    result.total++;
    if (winners.length > 1) result.ties++;
    for (const { key, basis, preferenceOnly, evidence } of winners) {
      assert.equal(basis.score, basis.contributions.reduce((n, row) => n + row.weight, 0));
      const recalled = happiness && [0, 4, 5].some(i => a.questions[i].options[answer[i]].scores[key] > 0);
      assert.equal(!!preferenceOnly, happiness && !recalled);
      if (preferenceOnly) {
        if (winners.length > 1) result.preferenceOnlyTies++;
        else result.preferenceOnly++;
        result.examples[key] ??= answer.map(i => i + 1).join('');
      }
      if (recalled && evidence.every(row => ['H-02', 'H-03', 'H-04'].includes(row.questionId))) result.mixedExamples++;
    }
    const row = { testId: id, testName: a.name, version: a.versions,
      winners: winners.map(({ key, name }) => ({ key, name })) };
    const archived = previous.candidateHistoryPractices(row, a);
    assert.equal(archived.length, winners.length);
    assert.deepEqual(current.candidateHistoryPractices(row, b), archived);
    result.historyChecked++;
  }
  visit([]);
  assert.equal(result.total, happiness ? 4096 : 3125);
  assert.equal(result.preferenceOnly, happiness ? 24 : 0);
  data.tests.push(result);
}
console.log(JSON.stringify(data, null, 2));
