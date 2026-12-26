// node five-report.mjs <verified five artifact directory>. Answer positions are one-based.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const file = name => resolve(process.argv[2], name);
const sha = name => createHash('sha256').update(readFileSync(file(name))).digest('hex');
const manifest = 'artifact-manifest.json';
const digest = sha(manifest);
assert.equal(digest, 'f4b3b1f8a8939ffc03aaca0a1ba47b882285f44aba85903cc73a3538260e1838');
for (const row of JSON.parse(readFileSync(file(manifest))).files) assert.equal(sha(row.path), row.sha256);
const load = name => import(pathToFileURL(file('js/' + name + '.js')));
const { TestEngine } = await load('tests');
const { listCandidateTests, buildCandidateReport } = await load('productContent');
const { candidateCardFields } = await load('productShare');
// RC15 and CI product-content / product-expansion reference vectors, converted to screen order.
const cases = {
  'spirit-animal': [['3421422313','fox',7], ['1222223241','wolf',8]],
  'communication-style': [['214234','analytical',10], ['123414','direct',18]],
  'happiness-source': [['232323','freedom',8], ['214323','relational+freedom',7]],
  'ei-person': [['2143312','familiar',7], ['1114331','solo',3]],
  'meeting-role': [['11111','framing+alternatives+verification+coordination+handoff',1], ['14253','framing',5]],
};
const rows = [];
const actions = new Set();
for (const q of listCandidateTests()) {
  const keys = Object.keys(q.results);
  assert.equal(q.questions.length, q.questionCount);
  for (const r of Object.values(q.results)) { assert.ok(r.action && !actions.has(r.action)); actions.add(r.action); }
  const characters = q.questions.reduce((sum, row) => sum + [...row.question, ...row.options.map(o => o.text).join('')].length, 0);
  let invite;
  const checks = cases[q.id].map(([positions, expected, points]) => {
    const engine = new TestEngine();
    engine.startTest(q);
    Array.from(positions, (n, i) => assert.equal(engine.selectAnswer(i, Number(n) - 1), true));
    const result = engine.calculateResult();
    const report = buildCandidateReport(q, result, engine.answers);
    assert.equal(report.winners.map(w => w.key).join('+'), expected);
    assert.equal(result.score, points);
    assert.equal('matchPercent' in report, false);
    if (positions === '1114331') assert.deepEqual(report.near.map(w => w.key), ['familiar', 'open']);
    const card = candidateCardFields(q, report);
    assert.equal(card.variant, 'invite');
    assert.deepEqual(card.items, []);
    invite ??= card;
    assert.deepEqual(card, invite);
    const chosen = q.questions.map((row, i) => row.options[positions[i] - 1]);
    for (const { key, basis, evidence } of report.winners) {
      for (const item of basis?.contributions ?? evidence) {
        const option = chosen.find(o => o.id === item.optionId);
        assert.equal(option.text, item.text);
        assert.equal(option.scores[key], item.weight);
      }
      if (basis) assert.equal(basis.contributions.reduce((sum, item) => sum + item.weight, 0), points);
      if (key === 'fox') assert.deepEqual([basis.primary, basis.contributions.length], [0,5]);
    }
    return { positions, winners: report.winners.map(w => w.name), points };
  });
  // Count all possible answer sheets directly from option weights, independent of the engine.
  const wins = Object.fromEntries(keys.map(k => [k, 0]));
  const scores = keys.map(() => 0);
  let ties = 0;
  function visit(index) {
    if (index === q.questionCount) {
      const peak = Math.max(...scores);
      const first = scores.indexOf(peak);
      if (scores.lastIndexOf(peak) === first) wins[keys[first]]++;
      else ties++;
      return;
    }
    for (const { scores: weights } of q.questions[index].options) {
      keys.forEach((k, i) => { scores[i] += weights[k] ?? 0; });
      visit(index + 1);
      keys.forEach((k, i) => { scores[i] -= weights[k] ?? 0; });
    }
  }
  visit(0);
  const sheets = q.questions.reduce((n, row) => n * row.options.length, 1);
  assert.ok(Object.values(wins).every(n => n > 0));
  assert.equal(Object.values(wins).reduce((a,b) => a+b) + ties, sheets);
  rows.push({ id: q.id, questions: q.questionCount, minutes: q.duration, characters, sheets, ties, wins, checks });
}
assert.deepEqual(rows.map(r => r.id), Object.keys(cases));
console.log(JSON.stringify({ node: process.version, manifest: digest, distinctActions: actions.size, rows }, null, 2));
