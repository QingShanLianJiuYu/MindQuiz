import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const src = file => pathToFileURL(resolve(process.argv[2], 'js', file));
const hash = async path => createHash('sha256').update(await readFile(path)).digest('hex');
const basis = JSON.parse(await readFile(new URL('../report-basis/summary.json', import.meta.url)));
for (const [file, expected] of Object.entries(basis.source)) {
  assert.equal(await hash(src(file === 'productContent.js' ? 'previous.js' : file)), expected);
}
const before = await import(src('previous.js'));
const after = await import(src('productContent.js'));
const { TestEngine } = await import(src('tests.js'));
const original = before.listCandidateTests();
assert.deepEqual(after.listCandidateTests(), original);
const minimal = process.argv[3] === '--minimal';
const version = minimal ? 'spirit-animal-v33-report-trial-v3' : 'spirit-animal-v33-report-trial-v2';
const trial = t => t.id === 'spirit-animal' ? { ...t, versions: { ...t.versions, report: version } } : t;
const ids = entry => entry.evidence.map(row => row.optionId);
const output = {
  source: 'beeb059dc7858e6e59323870e0602913703f7e42', version,
  originalSha256: basis.source['productContent.js'], trialSha256: await hash(src('productContent.js')),
  patchSha256: await hash(new URL(minimal ? 'minimal.patch' : 'trial.patch', import.meta.url)), examples: [], realEngineRuns: 0, exhaustive: [],
};

// Exercise the unmodified engine on the two known examples plus the 58
// weakest real paths identified in the original audit.
function run(t, letters, winners, score, sample = false) {
  const engine = new TestEngine();
  engine.startTest(t);
  const choices = [...letters].map((letter, i) => t.questions[i].options.find(o => o.letter === letter));
  const expected = Object.fromEntries(Object.keys(t.results).map(key => [key,
    choices.reduce((sum, opt) => sum + (opt.scores[key] ?? 0), 0)]));
  choices.forEach((opt, i) => assert.ok(engine.selectAnswer(i, t.questions[i].options.indexOf(opt))));
  const result = engine.calculateResult();
  assert.deepEqual(engine.scores, expected);
  assert.equal(result.score, score);
  const old = before.buildCandidateReport(t, result, engine.answers);
  const next = after.buildCandidateReport(trial(t), result, engine.answers);
  assert.deepEqual(after.buildCandidateReport(t, result, engine.answers), old);
  assert.deepEqual(after.buildCandidateReport(trial(t), result, [...engine.answers].reverse()), next);
  assert.deepEqual(old.winners.map(row => row.key), winners);
  assert.deepEqual(next.winners.map(row => row.key), winners);
  assert.deepEqual(next.version, trial(t).versions);
  if (sample) {
    const dolphin = r => ids(r.winners.find(row => row.key === 'dolphin'));
    assert.deepEqual(dolphin(old), ['A-02-A', 'A-03-A']);
    assert.deepEqual(dolphin(next), minimal ? ['A-02-A', 'A-10-B'] : ['A-10-B', 'A-02-A']);
    output.examples.push({ letters, winners, score, dolphinBefore: dolphin(old), dolphinAfter: dolphin(next) });
  }
  output.realEngineRuns++;
}
run(original[0], 'AAAAAACDCB', ['dolphin'], 8, true);
run(original[0], 'AAAAAAAACB', ['owl', 'dolphin', 'lion'], 8, true);
for (const [i, row] of basis.results.entries()) {
  assert.equal(original[i].id, row.id);
  for (const record of row.results) for (const { vector, winners, score } of [record.sole, record.tied]) {
    run(original[i], vector, winners, score);
  }
}
assert.equal(output.realEngineRuns, basis.checked + 2);

// Independently accumulate every answer vector. The real report builders
// receive these raw totals. Compare winners and the two selected option IDs
// against an independent stable ranking for each winning direction.
function check(t, recorded) {
  const target = trial(t);
  const keys = Object.keys(t.results);
  const allScores = keys.map(key => ({ key, score: 0 }));
  const answers = t.questions.map((_, questionIndex) => ({ questionIndex, optionIndex: 0 }));
  const rows = t.questions.map((q, index) => q.options.map(o => Object.entries(o.scores).map(([key, weight]) => ({
    k: keys.indexOf(key), id: o.id, weight, primary: !Object.values(o.scores).some(v => v > weight), index,
  }))));
  const bucket = () => ({ vectors: 0, winningRoles: 0, uncoveredPrimary: 0, stillHidden: 0, genuinelySecondary: 0, changedPairs: 0 });
  const findings = { id: t.id, sole: bucket(), tied: bucket() };
  const choices = [];
  function visit(i) {
    if (i < rows.length) {
      for (const [j, options] of rows[i].entries()) {
        choices[i] = options;
        answers[i].optionIndex = j;
        for (const o of options) allScores[o.k].score += o.weight;
        visit(i + 1);
        for (const o of options) allScores[o.k].score -= o.weight;
      }
      return;
    }
    const top = Math.max(...allScores.map(s => s.score));
    const winners = allScores.filter(s => s.score === top);
    const group = winners.length === 1 ? findings.sole : findings.tied;
    group.vectors++;
    const old = before.buildCandidateReport(t, { allScores }, answers);
    const retained = after.buildCandidateReport(t, { allScores }, answers);
    const next = target === t ? retained : after.buildCandidateReport(target, { allScores }, answers);
    for (const report of [old, retained, next]) assert.equal(report.winners.length, winners.length);
    for (const [n, { key }] of winners.entries()) {
      group.winningRoles++;
      const k = keys.indexOf(key);
      const all = [];
      for (const choice of choices) for (const item of choice) if (item.k === k) all.push(item);
      all.sort((a, b) => b.weight - a.weight || a.index - b.index);
      const first = all.slice(0, 2);
      // A separate integer priority, not the trial comparator.
      const priority = item => item.weight * 2 + Number(item.primary);
      if (target !== t) all.sort((a, b) => priority(b) - priority(a) || a.index - b.index);
      let second = all.slice(0, 2);
      if (minimal) {
        // Reuse the first experiment's independent ranking as an oracle.
        const direct = second.find(item => item.primary);
        const missing = direct && first.length === 2 && first.every(item => !item.primary);
        second = missing && direct.weight === first[1].weight ? [first[0], direct] : first;
        assert.equal(next.winners[n].evidence[0].optionId, first[0].id);
      }
      function compare(report, pair) {
        const entry = report.winners[n];
        assert.equal(entry.key, key);
        assert.equal(entry.evidence.length, pair.length);
        for (let j = 0; j < pair.length; j++) {
          assert.equal(entry.evidence[j].optionId, pair[j].id);
          assert.equal(entry.evidence[j].weight, pair[j].weight);
        }
      }
      compare(old, first);
      compare(retained, first);
      compare(next, second);
      const hasPrimary = item => item.primary;
      if (first.some((item, j) => item.id !== second[j].id)) group.changedPairs++;
      if (!all.some(hasPrimary)) {
        group.genuinelySecondary++;
        assert.ok(first.every((item, j) => item === second[j] && !item.primary));
      } else if (!second.some(hasPrimary)) group.stillHidden++;
      else if (!first.some(hasPrimary)) group.uncoveredPrimary++;
    }
  }
  visit(0);
  for (const mode of ['sole', 'tied']) {
    const item = findings[mode];
    assert.equal(item.vectors, recorded[mode]);
    assert.equal(item.winningRoles, recorded.occurrences[mode].wins);
    assert.equal(item.uncoveredPrimary, recorded.display[mode].hiddenPrimary);
    assert.equal(item.stillHidden, 0);
    if (minimal) assert.equal(item.changedPairs, item.uncoveredPrimary);
    assert.equal(item.genuinelySecondary, recorded.occurrences[mode].byPrimary['0'] ?? 0);
  }
  output.exhaustive.push(findings);
}
original.forEach((t, i) => check(t, basis.results[i]));
assert.deepEqual(after.listCandidateTests(), original);
console.log(JSON.stringify(output, null, 2));
