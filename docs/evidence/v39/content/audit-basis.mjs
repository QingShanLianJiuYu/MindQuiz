// Node 22+. Pass an A artifact root or its parent. The current source tree is also accepted for dry runs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [target, previous] = process.argv.slice(2);
assert.ok(target && previous, 'node audit-basis.mjs <new A or source> <a9c5c2b A>');
const sha = b => createHash('sha256').update(b).digest('hex');
const pinned = 'a04c1b7568df0676772e6fac7198989088565fc486c3ab0fb0c1023cf09a4c5d';
async function load(root, pin = null) {
  const base = existsSync(resolve(root, 'js/productContent.js')) ? root : resolve(root, 'a');
  const manifest = resolve(base, 'artifact-manifest.json');
  const bytes = existsSync(manifest) ? readFileSync(manifest) : null;
  const digest = bytes && sha(bytes);
  if (pin) assert.equal(digest, pin, 'baseline A manifest digest');
  const files = bytes && JSON.parse(bytes).files;
  const hash = {};
  for (const name of ['productContent', 'productSocialContent', 'productTeamContent', 'tests']) {
    const path = 'js/' + name + '.js';
    hash[name] = sha(readFileSync(resolve(base, path)));
    if (files) assert.equal(hash[name], files.find(file => file.path === path)?.sha256, path);
  }
  const read = name => import(pathToFileURL(resolve(base, 'js/' + name + '.js')));
  const { TestEngine } = await read('tests');
  const { listCandidateTests, buildCandidateReport } = await read('productContent');
  return { TestEngine, buildCandidateReport, tests: listCandidateTests(),
    fingerprint: { manifest: digest, tests: hash.tests, productContent: hash.productContent } };
}

const old = await load(previous, pinned);
const current = await load(target);
const versions = { 'communication-style': [2, 3], 'happiness-source': [1, 2], 'spirit-animal': [2, 3] };
const guard = {};
assert.equal(current.tests.length, 5);
assert.deepEqual(current.tests.map(t => t.id), old.tests.map(t => t.id));
for (const [i, test] of current.tests.entries()) {
  const baseline = old.tests[i];
  const id = test.id;
  const revised = versions[id];
  const expected = structuredClone(baseline);
  if (revised) {
    const rev = n => id + '-p02-r02-report-v' + n;
    assert.equal(expected.versions.report, rev(revised[0]));
    expected.versions.report = rev(revised[1]);
  }
  assert.deepEqual(test, expected);
  assert.equal(JSON.stringify(test), JSON.stringify(expected), 'choice, weight and result order');
  guard[id] = revised || 'unchanged';
}
assert.deepEqual(Object.keys(versions).filter(id => !guard[id]), []);

function attempt(build, test, letters) {
  const engine = new build.TestEngine();
  engine.startTest(test);
  test.questions.forEach(({ options }, i) => {
    const index = options.findIndex(o => o.letter === letters[i]);
    assert.equal(engine.selectAnswer(i, index), true);
    if (i < 5) assert.equal(engine.goNext(), true);
  });
  const result = engine.calculateResult();
  const report = build.buildCandidateReport(test, result, engine.answers);
  return { result, report, answers: engine.answers };
}

function audit(id) {
  const baseline = old.tests.find(t => t.id === id);
  const test = current.tests.find(t => t.id === id);
  const keys = Object.keys(baseline.results);
  assert.equal(keys.length, 4);
  assert.equal(baseline.questions.length, 6);
  for (const q of baseline.questions) {
    assert.equal(q.options.map(o => o.letter).sort().join(''), 'ABCD');
    for (const opt of q.options) {
      assert.deepEqual(Object.values(opt.scores).sort(), [1, 3]);
      assert.ok(Object.keys(opt.scores).every(k => keys.includes(k)));
    }
  }
  const summary = { vectors: 0, byWinnerCount: {}, winners: 0, byWinningScore: {},
    contributions: 0, primary: 0, secondary: 0, byQuestion: [0, 0, 0, 0, 0, 0], winnersWithSecondary: 0 };
  const digest = createHash('sha256');
  for (let n = 0; n < 4096; n++) {
    const letters = n.toString(4).padStart(6, '0').replace(/./g, c => 'ABCD'[c]);
    try {
      const first = attempt(old, baseline, letters);
      const second = attempt(current, test, letters);
      assert.deepEqual(second.result, first.result);
      assert.deepEqual(second.answers, first.answers);
      assert.deepEqual(current.buildCandidateReport(baseline, first.result, first.answers), first.report);
      assert.deepEqual(current.buildCandidateReport(test, second.result, second.answers.toReversed()), second.report);
      // Independent reconstruction uses only old stable IDs and the old 3/1 weights.
      const picked = baseline.questions.map(q => q.options.find(o => o.id === q.id + '-' + letters[Number(q.id.slice(-2)) - 1]));
      const totals = keys.map(k => picked.reduce((total, option) => total + (option.scores[k] ?? 0), 0));
      assert.equal(totals.reduce((a, b) => a + b), 24);
      const high = Math.max(...totals);
      const leaders = keys.filter((_, i) => totals[i] === high);
      assert.deepEqual(keys.map(k => second.result.allScores.find(s => s.key === k).score), totals);
      assert.deepEqual(second.report.winners.map(w => w.key), leaders);
      const unchanged = structuredClone(second.report);
      unchanged.version.report = baseline.versions.report;
      assert.deepEqual(second.report.version, test.versions);
      for (const winner of unchanged.winners) {
        const { key, basis } = winner;
        const rows = [];
        // Original rules are descending weight and ascending question number within a weight.
        for (const weight of [3, 1]) picked.forEach((opt, i) => {
          if (opt.scores[key] === weight) rows.push({
            questionId: baseline.questions[i].id, questionNumber: i + 1, optionId: opt.id, text: opt.text,
            weight, primary: weight === 3,
          });
        });
        const primary = rows.filter(row => row.primary).length;
        assert.equal(rows.reduce((s, r) => s + r.weight, 0), high);
        assert.deepEqual(basis, { score: high, primary, contributions: rows });
        assert.deepEqual(winner.evidence, rows.slice(0, 2).map(({ questionId, optionId, weight, text }) =>
          ({ questionId, optionId, weight, text })));
        delete winner.basis;
        summary.winners++;
        summary.byWinningScore[high] = (summary.byWinningScore[high] || 0) + 1;
        summary.contributions += rows.length;
        summary.primary += primary;
        summary.secondary += rows.length - primary;
        if (rows.length > primary) summary.winnersWithSecondary++;
        rows.forEach(row => summary.byQuestion[row.questionNumber - 1]++);
      }
      assert.deepEqual(unchanged, first.report);
      summary.vectors++;
      summary.byWinnerCount[leaders.length] = (summary.byWinnerCount[leaders.length] || 0) + 1;
      digest.update(JSON.stringify([letters, totals, second.report.winners.map(w => [w.key, w.basis])]) + '\n');
    } catch (e) {
      console.error(id, letters);
      throw e;
    }
  }
  assert.equal(summary.vectors, 4096);
  return { ...summary, basisSha256: digest.digest('hex') };
}

console.log(JSON.stringify({
  node: process.version,
  baseline: 'a9c5c2bdca1b951b112d36ca72d60635f0f0f423',
  old: old.fingerprint, current: current.fingerprint, onlyReportChanges: guard,
  cases: Object.fromEntries(['communication-style', 'happiness-source'].map(id => [id, audit(id)])),
}, null, 2));
