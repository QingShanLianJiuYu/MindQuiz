import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [source, a, c, d, shop, reference, ...extra] = process.argv.slice(2);
assert.ok(shop && !extra.length, 'node audit.mjs source A C D-resume D-shop [baseline.jsonl]');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const emit = row => console.log(JSON.stringify(row));
const prior = new Map();
if (reference) {
  for (const line of (await readFile(reference, 'utf8')).trim().split('\n')) {
    const row = JSON.parse(line);
    if (row.id) prior.set(row.scope + '/' + row.id, row.normal);
  }
}
const catalogs = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
const session = ['relationship-plans', 'twilight-station-story'];
const explicit = {
  'communication-style': ['AAAAAA','AAAAAC','AAAAAB'],
  'happiness-source': ['CDBADD','CDBACC'],
  'spirit-animal': ['AAAAAACDCB','AAAAAAAACB','CDBADBBCAC'],
};
function vectors(test) {
  const rows = new Map();
  const add = v => rows.set(v.join(','), v);
  for (const letters of explicit[test.id] ?? []) add(test.questions.map((q,i) => {
    const index = q.options.findIndex(o => o.id.endsWith('-' + letters[i]));
    assert.ok(index >= 0);
    return index;
  }));
  const qs = test.questions;
  for (let i = 0; i < Math.min(...qs.map(q => q.options.length)); i++) add(qs.map(() => i));
  qs.forEach((q, i) => q.options.forEach((option, j) => add(qs.map((_, k) => k === i ? j : 0))));
  let seed = 156;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 72; i++) add(qs.map(q => Math.floor(random() * q.options.length)));
  return [...rows.values()];
}
function run(scope, test, Engine, reportFor) {
  const { id, results, questions } = test;
  const keys = Object.keys(results);
  const digest = createHash('sha256');
  const turns = vectors(test).map(vector => {
    const engine = new Engine();
    engine.startTest(test);
    const scores = Object.fromEntries(keys.map(k => [k, 0]));
    const ids = [];
    for (const [i, optionIndex] of vector.entries()) {
      assert.equal(engine.currentIndex, i);
      assert.equal(engine.selectAnswer(i, optionIndex), true);
      const option = questions[i].options[optionIndex];
      ids.push(option.id);
      for (const [key, weight] of Object.entries(option.scores)) scores[key] += weight;
      if (i + 1 < vector.length) assert.equal(engine.goNext(), true);
    }
    const result = engine.calculateResult();
    const answers = engine.answers;
    const max = Math.max(...Object.values(scores));
    const winners = keys.filter(k => scores[k] === max);
    const near = !test.nearScoreGap || winners.length !== 1 ? [] :
      keys.filter(k => scores[k] > 0 && scores[k] < max && max - scores[k] <= test.nearScoreGap);
    assert.deepEqual(Object.fromEntries(result.allScores.map(r => [r.key, r.score])), scores);
    const report = reportFor(test, result, answers);
    assert.equal(report?.testId, id);
    assert.deepEqual(report.version, test.versions);
    assert.deepEqual(report.winners.map(r => r.key), winners);
    assert.deepEqual((report.near ?? []).map(r => r.key), near);
    if (session.includes(id)) assert.deepEqual(report.counts, scores);
    for (const row of [...report.winners, ...(report.near ?? [])]) {
      assert.ok(row.evidence.length > 0);
      for (const signal of row.evidence) {
        const i = ids.indexOf(signal.optionId);
        assert.ok(i >= 0 && questions[i].id === signal.questionId);
        assert.equal(signal.weight, questions[i].options[vector[i]].scores[row.key]);
      }
      if (row.basis) assert.equal(row.basis.score, scores[row.key]);
    }
    assert.deepEqual(reportFor(test, result, [...answers].reverse()), report);
    digest.update(JSON.stringify([ids, scores, report]) + '\n');
    return { result, answers, ids, scores, winners, scoreKey: JSON.stringify(scores), winnerKey: winners.join(','), report };
  });
  const normal = { count: turns.length, reportSha256: digest.digest('hex'),
    tied: turns.filter(row => row.winners.length > 1).length, near: turns.filter(row => row.report.near).length };
  const key = scope + '/' + id;
  if (reference) { assert.deepEqual(normal, prior.get(key), 'Normal output changed for ' + key); prior.delete(key); }
  let equivalent = 0, different = 0, accepted = 0, differentWinners = 0, winnerMismatchAccepted = 0;
  let sameTopAccepted = 0, sample;
  const describe = ({ ids, scores, winners }) => ({ ids, scores, winners });
  // The complete result from turn A is passed unaltered with the answers from turn B.
  for (const left of turns) for (const right of turns) {
    if (left === right) continue;
    const report = reportFor(test, left.result, right.answers);
    if (left.scoreKey === right.scoreKey) {
      equivalent++;
      assert.deepEqual(report, right.report);
      continue;
    }
    different++;
    const moved = left.winnerKey !== right.winnerKey;
    if (moved) differentWinners++;
    if (!sample && moved && left.winners.length === 1 && right.winners.length === 1 &&
        right.scores[left.winners[0]] > 0) {
      sample = { scoreTurn: describe(left), answerTurn: describe(right), returned: report?.winners.map(w => w.key) ?? null };
    }
    if (report === null) continue;
    accepted++;
    if (moved) winnerMismatchAccepted++;
    else if (left.result.score === right.result.score) sameTopAccepted++;
  }
  assert.ok(different > 0 && differentWinners > 0 && sample);
  const row = { scope, id, reportVersion:test.versions.report, gap:test.nearScoreGap ?? null,
    normal, equivalent, different, accepted, differentWinners, winnerMismatchAccepted, sameTopAccepted, sample };
  emit(row);
  return row;
}

const rows = [];
for (const [scope, path] of Object.entries({ source, A:a, C:c, D:d, shop })) {
  const bytes = f => readFile(resolve(path, f));
  const load = f => import(pathToFileURL(resolve(path, f)));
  const manifest = scope === 'source' ? null : await bytes(scope === 'A' ? 'artifact-manifest.json' : 'internal-manifest.json');
  if (manifest) for (const file of JSON.parse(manifest).files) {
    const body = await bytes(file.path);
    assert.equal(body.length, file.bytes, file.path);
    assert.equal(sha(body), file.sha256, file.path);
  }
  const { TestEngine } = await load('js/tests.js');
  const { buildCandidateReport, listCandidateTests } = await load('js/productContent.js');
  const banks = listCandidateTests();
  if (scope === 'D' || scope === 'shop') {
    const { parseDraft, verifyVersions, toTest } = await load('internal/contract.js');
    const html = (await bytes('index.html')).toString();
    const payload = html.match(/<div hidden id="snapshot">([\s\S]+?)<\/div>/u)[1];
    const draft = parseDraft(payload.replaceAll('&lt;', '<').replaceAll('&amp;', '&'));
    assert.ok(await verifyVersions(draft));
    assert.equal(draft.id, scope === 'D' ? 'resume-task' : 'night-shop');
    banks.push(toTest(draft));
  } else assert.deepEqual(banks.map(t => t.id), scope === 'C' ? [...catalogs, ...session] : catalogs);
  emit({ scope, node:process.version, manifest:manifest && sha(manifest),
    engine:sha(await bytes('js/tests.js')), content:sha(await bytes('js/productContent.js')) });
  for (const test of banks) rows.push(run(scope, test, TestEngine, buildCandidateReport));
  if (scope === 'source') {
    // Mirror the supported v1 input in product-content.test.mjs. This is not a shipped catalog entry.
    const historical = structuredClone(banks[0]);
    historical.versions.report = 'spirit-animal-p02-r02-report-v1';
    rows.push(run('compatibility', historical, TestEngine, buildCandidateReport));
  }
}
assert.equal(prior.size, 0);
const sum = (set, field) => set.reduce((n,row) => n + field(row), 0);
const active = rows.filter(row => row.scope !== 'compatibility');
const violations = rows.filter(row => row.accepted).map(({scope,id,accepted}) => ({scope,id,accepted}));
emit({ summary:true, comparison:!!reference, activeRows:active.length, normal:sum(active, row => row.normal.count),
  equivalent:sum(active,row => row.equivalent), different:sum(active,row => row.different),
  accepted:sum(active,row => row.accepted), winnerMismatchAccepted:sum(active,row => row.winnerMismatchAccepted),
  sameTopAccepted:sum(active,row => row.sameTopAccepted), violations });
if (violations.length) process.exitCode = 1;
