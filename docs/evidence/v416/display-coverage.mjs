// Run with Node 22 and two isolated source or candidate roots, v3 first.
// Traverse all theoretical response vectors using only the frozen question grid.
// Then exercise both report builders on witnesses of every visible evidence pair,
// in solo and tied results, plus witnesses for shared evidence within a tie.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const sha = input => createHash('sha256').update(input).digest('hex');
async function load(directory) {
  const file = resolve(directory, 'js/productContent.js');
  const digest = sha(readFileSync(file));
  const { getCandidateTest, buildCandidateReport } = await import(pathToFileURL(file));
  assert.equal(sha(readFileSync(file)), digest);
  return { digest, buildCandidateReport, test: getCandidateTest('spirit-animal') };
}
const old = await load(process.argv[2]);
const now = await load(process.argv[3]);
assert.equal(old.test.versions.report, 'spirit-animal-p02-r02-report-v3');
assert.equal(now.test.versions.report, 'spirit-animal-p02-r02-report-v4');
assert.deepEqual({ ...now.test, versions: { ...now.test.versions, report: old.test.versions.report } }, old.test);
const { questions, results } = old.test;
const gridHash = sha(JSON.stringify(questions));
assert.equal(gridHash, '6866a98dae6ce56134aefbf658148537657e4970527f73c24d9bffb4a62986bd');
const keys = Object.keys(results), roles = keys.length;
const pairStride = roles * 41 * 41;
const options = [null, ...questions.flatMap(q => q.options)];
assert.equal(roles, 12);
assert.equal(options.length, 41);
const votes = options.map(o => o && Object.entries(o.scores).map(([k, n]) => [keys.indexOf(k), n]));
const firstPoints = options.map(o => o && Math.max(...Object.values(o.scores)));
const weights = keys.map(key => Uint8Array.from(options, o => o?.scores[key] ?? 0));
const totals = new Uint8Array(roles), picked = new Uint8Array(10);
const targets = new Int32Array(roles);
const pairs = new Map(), shared = new Map();
let visits = 0, winners = 0, jointAnswers = 0, ties = 0, secondaryOnly = 0;

// On this grid questions 1..9 always give 3 primary points. Only the last
// question can give 2 primary points, tied in weight with earlier secondary
// evidence. Keep the first example and prioritize a primary in the second slot.
function visit(q, serial) {
  if (q < 10) {
    for (let j = 0; j < 4; j++) {
      const id = q * 4 + j + 1;
      picked[q] = id;
      const additions = votes[id];
      for (const [k, n] of additions) totals[k] += n;
      visit(q + 1, (serial << 2) | j);
      for (const [k, n] of additions) totals[k] -= n;
    }
    return;
  }
  visits++;
  let top = 0, n = 0;
  for (let k = 0; k < roles; k++) {
    if (totals[k] > top) { top = totals[k]; n = 1; }
    else if (totals[k] === top) n++;
  }
  if (n > 1) ties++;
  winners += n;
  let joint = false;
  for (let k = 0; k < roles; k++) {
    if (totals[k] !== top) continue;
    let first = 0, second = 0, prime = 0;
    const points = weights[k];
    for (let i = 0; i < 10; i++) {
      const id = picked[i], value = points[id];
      if (!value) continue;
      if (value === firstPoints[id]) prime = id;
      if (value > points[first]) { second = first; first = id; }
      else if (value > points[second]) second = id;
    }
    if (!prime) secondaryOnly++;
    if (prime >= 37 && first < 37 && points[first] < 3) second = prime;
    const pair = (k * 41 + first) * 41 + second;
    const code = pair * 2 + Number(n > 1);
    const row = pairs.get(code);
    if (row) {
      if (row.hasMain !== Boolean(prime)) throw new Error('Mixed primary status in one display pair');
      row.count++;
    } else pairs.set(code, { k, first, second, serial, count: 1, hasMain: Boolean(prime) });
    targets[k] = pair;
    if (n === 1) continue;
    for (let other = 0; other < k; other++) {
      if (totals[other] !== top) continue;
      const one = Math.floor(targets[other] / 41) % 41, two = targets[other] % 41;
      if (first !== one && first !== two && (!second || (second !== one && second !== two))) continue;
      joint = true;
      const id = targets[other] * pairStride + pair;
      if (!shared.has(id)) shared.set(id, serial);
    }
  }
  if (joint) jointAnswers++;
}
visit(0, 0);
assert.deepEqual([visits, winners, ties, secondaryOnly], [1048576, 1337172, 225757, 23534]);
const witnesses = new Set([...Array.from(pairs.values(), x => x.serial), ...shared.values()]);
const sources = new Map(), scenes = new Map(), messages = new Set();
const rows = keys.map(key => ({ key, combinations: 0, winners: 0, covered: 0, scenes: {} }));
let testedEntries = 0, sharedSceneReports = 0;
const missing = [], sharedExamples = {};
for (const serial of witnesses) {
  const answers = questions.map((q, i) => ({ questionIndex: i, optionIndex: (serial >> (18 - i * 2)) & 3 }));
  const selected = answers.map(({ questionIndex: q, optionIndex: j }) => questions[q].options[j]);
  const digits = answers.map(a => a.optionIndex + 1).join('');
  const allScores = keys.map(key => ({ key, score: selected.reduce((sum, o) => sum + (o.scores[key] || 0), 0) }));
  const highest = Math.max(...allScores.map(row => row.score));
  const expected = allScores.filter(o => o.score === highest).map(o => o.key);
  const legacy = old.buildCandidateReport(old.test, { allScores }, answers);
  assert.deepEqual(now.buildCandidateReport(old.test, { allScores }, answers), legacy, digits);
  const report = now.buildCandidateReport(now.test, { allScores }, answers);
  assert.deepEqual(report.winners.map(row => row.key), expected);
  const seen = new Set();
  let joint = false;
  for (const [index, winner] of report.winners.entries()) {
    testedEntries++;
    const { key, basis, sceneFrom, example, action, ...rest } = winner;
    assert.deepEqual({ key, basis, example: results[key].example, action: results[key].action, ...rest }, legacy.winners[index]);
    const evidence = selected.flatMap((o, i) => o.scores[key] ? [{
      questionId: questions[i].id, questionNumber: i + 1, optionId: o.id, text: o.text, weight: o.scores[key],
      primary: o.scores[key] === Math.max(...Object.values(o.scores)),
    }] : []).sort((a, b) => b.weight - a.weight);
    assert.deepEqual(basis, { score: highest, primary: evidence.filter(r => r.primary).length, contributions: evidence });
    const [one, two] = winner.evidence.map(signal => options.findIndex(o => o?.id === signal.optionId));
    const code = ((keys.indexOf(key) * 41 + one) * 41 + (two || 0)) * 2 + Number(expected.length > 1);
    const row = pairs.get(code);
    assert.ok(row && row.first === one && row.second === (two || 0), digits);
    assert.equal(row.hasMain, basis.primary > 0);
    assert.ok(winner.evidence.every(signal => evidence.some(item =>
      item.optionId === signal.optionId && item.text === signal.text && item.weight === signal.weight)));
    if (row.serial === serial) row.verified = true;
    if (sources.has(code)) assert.equal(sources.get(code), sceneFrom);
    else sources.set(code, sceneFrom);
    if (!sceneFrom) continue;
    assert.ok(winner.evidence.some(o => o.optionId === sceneFrom), digits);
    const cue = evidence.find(r => r.optionId === sceneFrom);
    assert.equal(cue.primary, basis.primary > 0, digits);
    assert.ok(example.trim() && action.trim() && example !== results[key].example && action !== results[key].action);
    const sceneId = key + '/' + sceneFrom;
    if (!scenes.has(sceneId)) {
      assert.ok(!messages.has(example) && !messages.has(action), sceneId);
      messages.add(example); messages.add(action);
      scenes.set(sceneId, { example, action });
    } else assert.deepEqual(scenes.get(sceneId), { example, action });
    if (seen.has(sceneFrom)) joint = true;
    seen.add(sceneFrom);
  }
  if (joint) {
    sharedSceneReports++;
    for (const cue of seen) {
      const linked = report.winners.filter(w => w.sceneFrom === cue).map(w => w.key);
      if (linked.length < 2) continue;
      const previous = sharedExamples[cue];
      if (!previous || previous.total > report.winners.length) {
        sharedExamples[cue] = { digits, total: report.winners.length, linked };
      }
    }
  }
}
for (const [code, row] of pairs) {
  assert.equal(row.verified, true);
  const group = rows[row.k], source = sources.get(code);
  group.combinations++;
  group.winners += row.count;
  if (source) {
    group.covered += row.count;
    group.scenes[source] = (group.scenes[source] || 0) + row.count;
  } else {
    missing.push({ key: group.key, first: options[row.first].id, second: options[row.second]?.id,
      count: row.count, witness: row.serial.toString(4).padStart(10,'0').replace(/./g, x => String(Number(x)+1)) });
  }
}
console.log(JSON.stringify({ previous: old.digest, current: now.digest, gridHash, visits, winners, secondaryOnly, ties,
  pairs: pairs.size, sharedPairs: shared.size, jointAnswers, witnesses: witnesses.size, testedEntries, sharedSceneReports,
  scenes: scenes.size, sharedExamples, rows, missing }, null, 2));
assert.deepEqual(missing, []);
