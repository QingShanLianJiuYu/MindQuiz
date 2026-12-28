// Check saved QA records offline. Does not run browsers or stand in for a fresh build.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const raw = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const rows = path => raw(path + '.jsonl').trim().split('\n').map(line => JSON.parse(line));
const json = path => JSON.parse(raw(path + '.json'));
const five = '2eeb2d1ce46835af41b3c6a3a9a2b7d783720f2c9c29bc6d65e00901462bd2e2';
const v32 = 'd098e2a146f0807553c12cb62122046b2dd872dfc8760a885e3043664fef7eef';
const previous = '2b5a4694882b164ac69e3a3e382cd1345e7f697b3c170ba6e1f148e2234bbdf1';

for (const scope of ['five','v32']) {
  const builds = json('../v433/hosted').groups;
  for (const engine of ['chromium', 'webkit']) {
    const [meta, ...visits] = rows('../v433/after/' + scope + '-' + engine + '/events');
    assert.equal(meta.digest, builds[(scope === 'five' ? 0 : 2) + Number(engine === 'webkit')].digest);
    assert.deepEqual(visits.pop(), { errors: [] });
    assert.equal(visits.length, 6);
    for (const i of [0, 3]) {
      const [request, paint, ready] = visits.slice(i, i + 3);
      assert.equal(request.requests.length, 1);
      assert.equal(request.extraBytes, 0);
      assert.deepEqual(paint.frames.map(f => f.opacity), ['1','1']);
      assert.ok(ready.focus && ready.decoded === (scope === 'five' ? 5 : 12));
    }
  }
  const log = rows('../v434/local/' + scope + '-history');
  assert.deepEqual(log.at(-2), { draftRelease: ['space-shift','mouse','space-rebuild-repeat'], additionalReads: 0 });
  assert.equal(log.at(-1).writes, 0);
}

for (const name of ['after/record','draft-after/record','local/rebuilt','local/touch','local/modifier',
  'local/webkit-draft-release','local/webkit-release']) {
  const log = rows('../v434/' + name);
  assert.equal(log[0].manifest, previous);
  assert.deepEqual(log.at(-1).errors, []);
  const cases = log.at(-1).cases;
  assert(cases.length && cases.every(c => c.disclosed === false));
  assert.equal(log.filter(r => r.event === 'fresh' && r.unchanged).length, cases.length);
}

const before = json('before/matrix');
const after = json('after/matrix');
assert.equal(before.manifest, previous);
assert.equal(after.manifest, five);
assert.deepEqual(Object.values(after.tests).map(r => r.checked), [527,4096,4096,16384,3125]);
assert.deepEqual(Object.values(after.tests).map(r => r.links), [0,0,669,7980,1400]);
for (const [name,a] of Object.entries(after.tests)) {
  assert.equal(a.oldHintAfterGenericOrNear, 0);
  for (const key of ['optionGrid','ties','winners','buttons','nearEntries','mixed','byWinnerAndButtonCount']) {
    assert.deepEqual(a[key], before.tests[name][key], name + '/' + key);
  }
}
for (const [engine, report, clicks, history, digest] of [
  ['chromium','record','double','five-history',five],
  ['webkit','webkit','double-webkit','v32-history',v32],
]) {
  const reading = rows('after/' + report);
  assert.equal(reading[0].digest, digest);
  assert.equal(reading[0].engine, engine);
  assert.deepEqual(reading.at(-1), { event: 'pass', attempts: 6, layouts: 18 });
  const targets = reading.filter(r => r.target);
  assert.equal(targets.length, 12);
  assert(targets.every(r => [r.link,r.target,r.copy].every(b => b.focus && !b.overflow)));
  const saved = rows('after/' + history);
  assert.equal(saved[0].digest, digest);
  assert.deepEqual(saved.slice(1).map(r => [r.reflection,r.history,r.invitationOnly]),
    [['143112',true,true],['344134',true,true]]);
  const series = rows('after/' + clicks);
  assert.equal(series[0].manifest,digest);
  const results = series.at(-1).results;
  assert.deepEqual(results.map(x => x.kind), ['narrow-touch','large-touch','narrow-mouse','save-mouse','save-touch']);
  assert(results.every(x => x.status === 'protected' && x.distance === 0 && x.dt <= 350));
  for (const {kind} of results) {
    const events = series.filter(x => x.kind === kind);
    const [press, enter, fresh] = ['double','enter','deliberate'].map(k => events.find(r => r.event === k));
    for (const state of [press.after,enter.enter]) assert(!state.writes.length && !state.local && !state.saved);
    assert.equal(enter.enter.focus,'action-text');
    const delivery = fresh.deliberate;
    assert.deepEqual([delivery.writes.length,delivery.local],kind.startsWith('save') ? [0,1] : [1,0]);
  }
}
console.log('Checked direct-entry frames, close releases, coverage, two engines and five repeated presses per engine.');
