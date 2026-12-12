import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const base = process.argv[2] ?? '.';
const modulePath = name => pathToFileURL(resolve(base, 'js', name));
const source = {};
for (const name of ['productContent.js', 'productSocialContent.js', 'productTeamContent.js', 'tests.js', 'productView.js']) {
  source[name] = createHash('sha256').update(await readFile(modulePath(name))).digest('hex');
}
const { listCandidateTests, buildCandidateReport } = await import(modulePath('productContent.js'));
const tests = listCandidateTests();
assert.equal(tests.length, 5);
const modes = ['sole', 'tied'];
const bucket = () => ({ wins: 0, byPrimary: {}, minimum: Infinity });
function record(bucket, primary) {
  bucket.wins++;
  bucket.byPrimary[primary] = (bucket.byPrimary[primary] ?? 0) + 1;
  bucket.minimum = Math.min(bucket.minimum, primary);
}

// Enumerate from the original option weights, before loading the scoring engine.
function count(test) {
  const keys = Object.keys(test.results);
  const totals = keys.map(() => 0), primary = keys.map(() => 0);
  const rows = test.questions.map(q => q.options.map(o => {
    const high = Math.max(...Object.values(o.scores));
    return Object.entries(o.scores).map(([key, weight]) => {
      assert.ok(keys.includes(key) && weight > 0);
      return [keys.indexOf(key), weight, Number(weight === high)];
    });
  }));
  // Display projection only. Compare the two strongest pieces of evidence,
  // breaking equal weights by authored question order, as the report does.
  const shown = () => ({ bothPrimary: 0, mixed: 0, onlySecondary: 0, onePrimary: 0, hiddenPrimary: 0 });
  const summary = { id: test.id, versions: test.versions, vectors: 0, sole: 0, tied: 0,
    display: { sole: shown(), tied: shown() },
    anySecondaryOnly: { sole: 0, tied: 0 }, occurrences: { sole: bucket(), tied: bucket() },
    results: keys.map(key => ({ key, name: test.results[key].name, sole: bucket(), tied: bucket() })) };
  const path = [];
  function visit(question) {
    if (question < rows.length) {
      rows[question].forEach((weights, index) => {
        path[question] = index;
        for (const [k, w, p] of weights) { totals[k] += w; primary[k] += p; }
        visit(question + 1);
        for (const [k, w, p] of weights) { totals[k] -= w; primary[k] -= p; }
      });
      return;
    }
    const max = Math.max(...totals);
    const mode = totals.indexOf(max) === totals.lastIndexOf(max) ? 'sole' : 'tied';
    summary.vectors++;
    summary[mode]++;
    let secondaryOnly = false;
    for (let i = 0; i < totals.length; i++) {
      if (totals[i] !== max) continue;
      const target = summary.results[i][mode];
      const display = summary.display[mode];
      const support = [];
      for (let q = 0; q < path.length; q++) {
        for (const weight of rows[q][path[q]]) if (weight[0] === i) support.push(weight);
      }
      support.sort((a, b) => b[1] - a[1]);
      const direct = support[0][2] + (support[1]?.[2] ?? 0);
      if (!direct) {
        display.onlySecondary++;
        if (primary[i]) {
          display.hiddenPrimary++;
          display.example ??= { key: keys[i], letters: path.map((p, j) => test.questions[j].options[p].letter).join('') };
        }
      } else if (support.length === 1) display.onePrimary++;
      else if (direct === 2) display.bothPrimary++;
      else display.mixed++;
      if (!primary[i]) secondaryOnly = true;
      if (primary[i] < target.minimum) target.choices = [...path];
      record(target, primary[i]);
      record(summary.occurrences[mode], primary[i]);
    }
    if (secondaryOnly) summary.anySecondaryOnly[mode]++;
  }
  visit(0);
  assert.equal(summary.vectors, rows.reduce((n, row) => n * row.length, 1));
  assert.equal(summary.sole + summary.tied, summary.vectors);
  return summary;
}
const results = tests.map(count);
const { TestEngine } = await import(modulePath('tests.js'));
let checked = 0;
for (const [i, test] of tests.entries()) {
  const keys = Object.keys(test.results);
  for (const item of results[i].results) for (const mode of modes) {
    const record = item[mode];
    assert.ok(record.wins > 0);
    const options = record.choices.map((n, j) => test.questions[j].options[n]);
    const sum = key => options.reduce((total, o) => total + (o.scores[key] ?? 0), 0);
    const highest = Math.max(...keys.map(sum));
    const expected = keys.filter(key => sum(key) === highest);
    assert.equal(expected.length === 1, mode === 'sole');
    assert.ok(expected.includes(item.key));
    const engine = new TestEngine();
    engine.startTest(test);
    record.choices.forEach((answer, q) => assert.equal(engine.selectAnswer(q, answer), true));
    const result = engine.calculateResult();
    assert.deepEqual(Object.fromEntries(result.allScores.map(s => [s.key, s.score])), Object.fromEntries(keys.map(k => [k, sum(k)])));
    const report = buildCandidateReport(test, result, engine.answers);
    assert.deepEqual(report.winners.map(w => w.key), expected);
    const entry = report.winners.find(w => w.key === item.key);
    const support = options.filter(o => o.scores[item.key] > 0);
    const primary = o => o.scores[item.key] === Math.max(...Object.values(o.scores));
    assert.equal(support.filter(primary).length, record.minimum);
    support.sort((a, b) => b.scores[item.key] - a.scores[item.key]);
    assert.deepEqual(entry.evidence.map(e => [e.optionId, e.weight, e.text]), support.slice(0, 2).map(o => [o.id, o.scores[item.key], o.text]));
    record.vector = options.map(o => o.letter).join('');
    delete record.choices;
    record.score = highest;
    record.winners = expected;
    record.evidence = support.slice(0, 2).map(o => [o.id, primary(o) ? 'primary' : 'secondary']);
    checked++;
  }
}
console.log(JSON.stringify({ source, checked, results }, null, 2));
