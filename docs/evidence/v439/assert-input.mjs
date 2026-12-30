// Independent checks of the archived runs, without starting a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => readFileSync(new URL(path, import.meta.url));
const load = file => JSON.parse(read(file + '.json'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const scripts = new Set();
for (const version of ['before', 'after', 'final']) {
  const rows = load(version);
  assert.deepEqual(rows.map(run => run.events[0].profile + '-' + run.events[0].engine),
    ['five-chromium', 'five-webkit', 'v32-chromium', 'v32-webkit']);
  for (const run of rows) {
    const [meta, ...events] = run.events;
    scripts.add(meta.script);
    const { profile, engine } = meta;
    const current = version !== 'before';
    const profiles = load(version === 'final' ? 'profiles' : current ? 'intermediate-profiles' : '../v438/profiles');
    assert.equal(run.product, profiles.commit);
    assert.equal(meta.manifest, profiles.profiles.find(p => p.name === profile).manifest_sha256);
    if (profile === 'five') assert.equal(meta.loadedGuard, run.sourceGuard);
    assert.equal(run.command, 'MQ_INTERNAL_WEBKIT=' + Number(engine === 'webkit') +
      ' node tests/ci/product-candidate-touch-browser.mjs "$artifact" ' + profile);
    const outcomes = events.filter(row => 'passed' in row);
    assert.equal(new Set(outcomes.map(r => r.name)).size, 16);
    assert.equal(run.exit, current ? 0 : 1);
    if (!current) {
      for (const name of ['mouseStart', 'mouseNext']) {
        assert.equal(outcomes.find(row => row.name === name).passed, false);
      }
    } else {
      assert.ok(outcomes.every(r => r.passed));
      assert.deepEqual(events.filter(row => 'unchanged' in row).map(row => row.unchanged), [true, true]);
      const comparisons = events.filter(row => row.identicalReport);
      assert.deepEqual(comparisons.map(row => [row.mouse, row.expiresUnchanged]), [[false,true],[true,true]]);
      assert.equal(comparisons[0].identicalReport, comparisons[1].identicalReport);
    }
    const start = profile === 'five' ? 'A-01-D' : 'A-01-A';
    for (const [scenario, target] of Object.entries({
      'start-test': start, 'next-question': 'C-02-D', start, resume: 'A-02-A',
      'next-320-0': 'C-02-D', 'next-390-14': 'C-02-D', back: 'A-01-B',
      mouseBack: 'A-01-B', triple: start, edge: start, outside: start,
    })) {
      const cases = events.filter(row => row.scenario === scenario);
      assert.equal(cases.length, scenario === 'resume' ? 2 : 1);
      for (const row of cases) {
        const clicks = row.events.filter(e => e.type === 'click');
        assert.equal(clicks.length, scenario === 'triple' ? 3 : 2);
        assert.ok(clicks.slice(1).every(e => e.target === target));
        const downs = row.events.filter(e => e.type === 'pointerdown');
        assert.equal(downs.length, clicks.length);
        assert.ok(downs.every(e => e.pointer === row.input));
        if (row.input === 'touch') assert.ok(row.gaps.every(n => n >= 0 && n <= 350));
        else assert.equal(clicks[1].detail, 2);
        if (scenario === 'triple') assert.ok(clicks[2].time - clicks[0].time > 350);
        if (scenario === 'edge' || scenario === 'outside') {
          assert.equal(downs[1].x - downs[0].x, scenario === 'edge' ? 6 : 7);
        }
        if (current) {
          const expected = scenario === 'outside' ? start : scenario === 'resume' ? 'A-02-B'
            : ['back','mouseBack'].includes(scenario) ? 'A-01-C' : null;
          assert.equal(row.selected, expected, scenario);
          if (scenario !== 'outside') assert.equal(row.focus, 'heading', scenario);
        }
      }
    }
  }
}
const initial = load('final-first');
assert.deepEqual(initial.slice(0, 3), load('final').slice(0, 3));
const uncovered = initial[3];
assert.equal(uncovered.exit, 1);
assert.deepEqual(uncovered.events[0], load('final')[3].events[0]);
assert.deepEqual(uncovered.events.filter(e => e.passed === false).map(e => e.name), ['edge']);
assert.ok(uncovered.events.find(e => e.scenario === 'edge').gaps[0] > 350);
assert.equal(scripts.size, 1);
assert.equal([...scripts][0], hash(read('../../../tests/ci/product-candidate-touch-browser.mjs')));
console.log('Archived input matrix checked. No new device, CI or browser run.');
