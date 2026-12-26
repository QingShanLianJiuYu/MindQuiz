// Node 22. Run from a source checkout or pass the root of a rebuilt five artifact.
// Compare every synthetic answer vector with the engine. No attempts are persisted.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [input = '.', mode] = process.argv.slice(2);
assert.ok(mode === undefined || mode === '--complete');
const root = resolve(input);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const file = path => readFileSync(resolve(root, path));
const load = name => import(pathToFileURL(resolve(root, 'js', name + '.js')));
const previous = name => JSON.parse(readFileSync(new URL('../../v43/' + name + '.json', import.meta.url)));
const historical = previous('five-report');
const historicalH = previous('h02');
const { samples } = await import('../../../../prototypes/p01-r02/questions.js');
const files = ['tests', 'productContent', 'productSocialContent', 'productTeamContent'];
const fingerprints = Object.fromEntries(files.map(name => [name, hash(file('js/' + name + '.js'))]));
let manifest = null;
if (existsSync(resolve(root, 'artifact-manifest.json'))) {
  const bytes = file('artifact-manifest.json');
  const data = JSON.parse(bytes);
  for (const row of data.files) assert.equal(hash(file(row.path)), row.sha256);
  for (const key of files) assert.ok(data.files.some(row => row.path === 'js/' + key + '.js'));
  assert.deepEqual(data.testIds, historical.rows.map(r => r.id));
  manifest = hash(bytes);
}
const { TestEngine } = await load('tests');
const { listCandidateTests, buildCandidateReport } = await load('productContent');

// Frozen from V4.3 at 6d64c55. Compare actual order, wording, IDs and weights.
// Report revisions can advance without changing an answer or its contributions.
const baseline = {
  'spirit-animal': '874d86110fb6af4e8ed14d7d4497828c380c93d75a21ef35613e360fcc9168b0',
  'communication-style': '1a63509b8fee1f592bf8893ba7da8312de7018f7a17f04446ca08970973f851c',
  'happiness-source': 'a95f76bb637d03fabc1ea68c9d72e347cf96d780b44dbf9d44349637d77950d9',
  'ei-person': '35c358fa53c8473c48a467ee2be3da8fb5366c2fd81422cf4afd2d7d105f190a',
  'meeting-role': '3c7c419772c4ed0b6ab47a9cb1763ff32db7407ba20675efa12e7fec104f542c',
};
const identity = t => hash(JSON.stringify([t.id, t.versions.content, t.versions.scoring, Object.keys(t.results), t.questions]));
const extra = {
  'spirit-animal': [
    ['1222223141', ['猫头鹰'], 10],
    ['1111113311', ['熊'], 8],
    ['3443422143', ['狼','鹰','熊','狐狸','猫头鹰','豹','蝴蝶','龟','蛇'], 6],
  ],
  'communication-style': [['111112', ['先讲重点','先说感受与意图','先听清彼此需求'], 7]],
  'happiness-source': [['212323', ['探索与选择','安静与舒缓'], 7]],
};
const probes = {
  'spirit-animal': { option: 'A-06-B', key: 'fox', vector: '3421422313', changes: [{ delta: -1 }, { delta: -2 }] },
  'happiness-source': { option: 'H-02-A', key: 'freedom', vector: '232323', changes: [{ delta: -1 }, { delta: -1, shiftTo: 'serenity' }] },
};
const count = (obj, k) => { obj[k] = (obj[k] ?? 0) + 1; };
const unique = list => assert.equal(new Set(list).size, list.length);
const leaders = values => {
  const peak = Math.max(...values);
  let mask = 0;
  for (let i = 0; i < values.length; i++) if (values[i] === peak) mask |= 1 << i;
  return mask;
};
const single = mask => (mask & (mask - 1)) === 0;
const positions = indices => indices.map(n => n + 1).join('');
const choices = (t, picks) => picks.map((index, i) => t.questions[i].options[index]);
function run(t, picks) {
  const engine = new TestEngine();
  engine.startTest(t);
  for (let i = 0; i < picks.length; i++) assert.equal(engine.selectAnswer(i, picks[i]), true);
  const result = engine.calculateResult();
  const report = buildCandidateReport(t, result, engine.answers);
  assert.ok(report && !('matchPercent' in report));
  return { result, report };
}
function check(test, keys, picks, totals) {
  const { result, report } = run(test, picks);
  const score = Math.max(...totals);
  const winners = leaders(totals);
  assert.equal(result.score, score);
  assert.equal(result.allScores.length, keys.length);
  let seen = 0;
  for (const entry of result.allScores) {
    const index = keys.indexOf(entry.key);
    assert.equal(entry.score, totals[index]);
    seen |= 1 << index;
  }
  assert.equal(seen, (1 << keys.length) - 1);
  let w = 0, n = 0;
  for (let i = 0; i < keys.length; i++) {
    if (winners & (1 << i)) assert.equal(report.winners[w++].key, keys[i]);
    else if (test.nearScoreGap && single(winners) && totals[i] && score - totals[i] === 1) {
      assert.equal(report.near[n++].key, keys[i]);
    }
  }
  assert.equal(report.winners.length, w);
  assert.equal(report.near?.length ?? 0, n);
  if (mode === '--complete') {
    for (const item of [...report.winners, ...(report.near ?? [])]) {
      const { score, contributions, counted } = item.basis;
      assert.equal(Boolean(counted), Boolean(test.nearScoreGap));
      assert.equal(score, totals[keys.indexOf(item.key)]);
      let sum = 0, seen = 0;
      for (const row of contributions) {
        const q = row.questionNumber - 1;
        const selected = test.questions[q].options[picks[q]];
        assert.equal(row.optionId, selected.id);
        assert.equal(row.weight, selected.scores[item.key]);
        assert.equal(row.text, selected.text);
        assert.equal(seen & (1 << q), 0);
        seen |= 1 << q;
        sum += row.weight;
      }
      assert.equal(sum, score);
    }
  }
  return report;
}
function variants(test, keys) {
  const probe = probes[test.id];
  if (!probe) return [];
  const q = test.questions.findIndex(row => row.options.some(o => o.id === probe.option));
  const index = test.questions[q].options.findIndex(o => o.id === probe.option);
  return probe.changes.map(change => {
    const copy = structuredClone(test);
    const weights = copy.questions[q].options[index].scores;
    const before = weights[probe.key];
    weights[probe.key] += change.delta;
    assert.ok(weights[probe.key] >= 0);
    if (!weights[probe.key]) delete weights[probe.key];
    if (change.shiftTo) weights[change.shiftTo] = (weights[change.shiftTo] ?? 0) - change.delta;
    return { q, index, copy, probe, from: keys.indexOf(probe.key), to: keys.indexOf(change.shiftTo),
      stats: { option: probe.option, key: probe.key, before, ...change, selected: 0, changed: 0,
        transitions: {}, witness: null } };
  });
}
function inspect(test) {
  const { id, questions, results } = test;
  assert.equal(test.nearScoreGap, ['ei-person','meeting-role'].includes(id) ? 1 : undefined);
  const prior = historical.rows.find(row => row.id === id);
  const keys = Object.keys(results);
  const radix = questions[0].options.length;
  const len = questions.length;
  assert.equal(identity(test), baseline[id], 'Recheck the frozen question bank before updating ' + id);
  assert.equal(len, test.questionCount);
  assert.equal(len, prior.questions);
  unique(questions.map(row => row.id));
  unique(questions.flatMap(row => row.options.map(o => o.id)));
  // Historical wording changed. Align by persistent IDs, never by visual position.
  const prototype = samples.find(t => t.id === id);
  const frozen = prototype?.questions.flatMap(q => q.options);
  let rewritten = 0;
  const shapes = {};
  const points = questions.map(row => {
    assert.equal(row.options.length, radix);
    unique(row.options.map(o => o.text.trim()));
    return row.options.map(o => {
      assert.equal(o.id, row.id + '-' + o.letter);
      if (frozen) {
        const old = frozen.find(source => source.id === o.id);
        assert.deepEqual(o.scores, old.scores);
        if (o.text !== old.text) rewritten++;
      }
      assert.ok(o.text.trim() && row.question.trim());
      for (const [key, value] of Object.entries(o.scores)) {
        assert.ok(keys.includes(key) && Number.isSafeInteger(value) && value > 0);
      }
      const values = keys.map(key => o.scores[key] ?? 0);
      const max = Math.max(...values);
      assert.ok(max > 0);
      count(shapes, Object.values(o.scores).sort((a,b) => b-a).join('+'));
      return { values, primary: values.map(value => value === max ? value : 0) };
    });
  });
  if (frozen) assert.equal(frozen.length, len * radix);
  const fixtures = prior.checks.map(({ positions, winners, points }) => [positions, winners, points]);
  fixtures.push(...(extra[id] ?? []));
  const fixed = fixtures.map(([vector, names, expected]) => {
    const picks = [...vector].map(n => +n-1);
    const { result, report } = run(test, picks);
    assert.equal(result.score, expected);
    assert.deepEqual(report.winners.map(w => w.name), names);
    const selected = choices(test, picks);
    const detail = report.winners.map(w => {
      const contributing = selected.filter(o => o.scores[w.key]);
      const main = contributing.filter(o => o.scores[w.key] === Math.max(...Object.values(o.scores)));
      const primary = main.reduce((s,o) => s + o.scores[w.key], 0);
      assert.equal(contributing.reduce((s,o) => s + o.scores[w.key], 0), expected);
      for (const row of w.basis?.contributions ?? w.evidence) {
        const option = selected.find(o => o.id === row.optionId);
        assert.equal(option.text, row.text);
        assert.equal(option.scores[w.key], row.weight);
      }
      if (w.basis) {
        if (test.nearScoreGap) assert.equal(w.basis.counted, true);
        else assert.equal(w.basis.primary, main.length);
        assert.equal(w.basis.score, expected);
        assert.deepEqual(w.basis.contributions.map(r => r.optionId).sort(), contributing.map(o => o.id).sort());
      }
      if (['3421422313','1111113311'].includes(vector)) assert.equal(primary, 0);
      return { key: w.key, main: primary, secondary: expected - primary,
        reported: w.basis?.contributions.length ?? w.evidence.length };
    });
    return { vector, score: expected, detail, near: (report.near ?? []).map(w => w.key) };
  });
  if (id === 'ei-person') assert.deepEqual(fixed.find(r => r.vector === '1114331').near, ['familiar','open']);
  const sheets = radix ** len;
  const outcomes = new Uint16Array(sheets);
  assert.ok(keys.length <= 16);
  const counts = () => Object.fromEntries(keys.map(k => [k, 0]));
  const wins = counts(), overtake = counts(), secondaryOnly = counts();
  const hist = {}, comparisons = variants(test, keys);
  const totals = Array(keys.length).fill(0), primary = [...totals], picks = [];
  const names = mask => keys.filter((_, i) => mask & (1 << i));
  let cursor = 0, ties = 0, near = 0;
  // V4.3's recursive enumeration, accumulating main and all points separately.
  function visit(depth) {
    if (depth < len) {
      for (let i = 0; i < radix; i++) {
        picks[depth] = i;
        const row = points[depth][i];
        for (let j = 0; j < keys.length; j++) {
          totals[j] += row.values[j];
          primary[j] += row.primary[j];
        }
        visit(depth + 1);
        for (let j = 0; j < keys.length; j++) {
          totals[j] -= row.values[j];
          primary[j] -= row.primary[j];
        }
      }
      return;
    }
    const report = check(test, keys, picks, totals);
    if (report.near?.length) near++;
    const full = leaders(totals);
    outcomes[cursor++] = full;
    count(hist, report.winners.length);
    if (single(full)) {
      const key = report.winners[0].key;
      wins[key]++;
      if (!(full & leaders(primary))) overtake[key]++;
      if (primary[keys.indexOf(key)] === 0) secondaryOnly[key]++;
    } else ties++;
    for (const { q, index, copy, probe, from, to, stats } of comparisons) {
      if (picks[q] !== index) continue;
      stats.selected++;
      const alt = totals.slice();
      alt[from] += stats.delta;
      if (to >= 0) alt[to] -= stats.delta;
      check(copy, keys, picks, alt);
      const alternate = leaders(alt);
      if (full !== alternate) {
        stats.changed++;
        const status = single(full) ? 'solo' : 'tie';
        count(stats.transitions, status + '→' + (single(alternate) ? 'solo' : 'tie'));
      }
      if (positions(picks) === probe.vector) {
        stats.witness = { vector: probe.vector, before: names(full), after: names(alternate), totals: [...totals], alternate: alt };
      }
    }
  }
  visit(0);
  assert.equal(cursor, sheets);
  assert.equal(sheets, prior.sheets);
  assert.equal(ties, prior.ties);
  assert.deepEqual(wins, prior.wins);
  assert.ok(Object.values(wins).every(n => n > 0));
  assert.equal(identity(test), baseline[id]);
  // Compare each unordered pair that differs on just one question, once.
  const pairs = sheets / radix * radix * (radix - 1) / 2;
  const changedPairs = {};
  for (let q = 0; q < len; q++) {
    const stride = radix ** (len - 1 - q);
    let total = 0, changed = 0;
    for (let n = 0; n < sheets; n++) {
      const digit = Math.floor(n / stride) % radix;
      for (let j = 1; j < radix - digit; j++) {
        total++;
        if (outcomes[n] !== outcomes[n + j * stride]) changed++;
      }
    }
    assert.equal(total, pairs);
    changedPairs[questions[q].id] = changed;
  }
  const copies = comparisons.map(r => r.stats);
  if (id === 'happiness-source') {
    assert.equal(copies[0].changed, historicalH.hiddenDecisive);
    assert.equal(copies[1].changed, historicalH.uniqueWithH02A);
  }
  for (const c of copies) assert.ok(c.witness && c.selected === sheets/radix);
  return { id, versions: test.versions, bank: identity(test), keys, shapes,
    ...(frozen && { frozenWeightMatches: frozen.length, rewrittenOptions: rewritten }),
    sheets, wins, ties, hist,
    near, overtake, secondaryOnly, pairsPerQuestion: pairs, changedPairs, fixed, copies };
}
const list = listCandidateTests();
assert.deepEqual(list.map(t => t.id), Object.keys(baseline));
const rows = list.map(inspect);
for (const name of files) assert.equal(fingerprints[name], hash(file('js/' + name + '.js')));
console.log(JSON.stringify({ node: process.version, manifest, fingerprints, completeEvidenceChecked: mode === '--complete', rows }, null, 2));
