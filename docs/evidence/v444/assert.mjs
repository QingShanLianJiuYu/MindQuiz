// Check archived receipts only. No network, browser, launch or owner approval.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url));
const json = path => JSON.parse(read(path + '.json'));
const rows = path => read(path + '.jsonl').toString().trim().split('\n').map(line => JSON.parse(line));
const digest = path => createHash('sha256').update(read(path)).digest('hex');
const old = json('../v443/profiles');
const current = json('profiles');
assert.equal(current.compared_with, old.commit);
assert.equal(current.profiles.length, 6);
for (const [i, profile] of current.profiles.entries()) {
  const previous = old.profiles[i];
  for (const key of ['name', 'catalog', 'file_count']) {
    assert.deepEqual(profile[key], previous[key]);
  }
  const changed = ['js/quizModal.js'];
  assert.equal(profile.manifest_sha256 !== previous.manifest_sha256, Boolean(changed.length));
  assert.deepEqual(profile.changed_from_651ff4e, changed);
}
for (const key of ['workbench_template_sha256','workbench_assets']) {
  assert.deepEqual(current[key], old[key]);
}
const byName = new Map(current.profiles.map(p => [p.name, p]));
assert.notEqual(old.workbench_entry_sha256, current.workbench_entry_sha256);
const rollback = rows('rollback/events');
assert.deepEqual(rollback[0].inputs.map(x => x.manifest),
  [old.profiles[0].manifest_sha256, current.profiles[0].manifest_sha256]);
assert.deepEqual(rollback[0].changed, current.profiles[0].changed_from_651ff4e);
const last = rollback.at(-1);
assert.deepEqual([last.result,last.firstHistoryRetained,last.tieRetained,last.downloads,last.errors],
  ['pass',true,true,4,[]]);
for (const [root, profiles, run] of [['',current,52723742941]]) {
  const plan = json(root + 'launch/plan');
  const owner = json(root + 'owner-guide');
  const windows = json(root + 'windows');
  assert.equal(owner.source, profiles.commit);
  assert.equal(plan.product, owner.source);
  assert.equal(plan.pin, owner.script);
  assert.equal(plan.script_sha256, owner.sha256);
  assert.equal(plan.profiles, digest(root + 'profiles.json'));
  assert.equal(plan.focus, createHash('sha256').update(read('../v435/launch/focus.mjs')).update('\n').digest('hex'));
  assert.equal(windows.run, run);
  assert.equal(windows.checkout, plan.guide);
  assert.equal(windows.attempt, 1);
  assert.equal(windows.event, 'push');
  assert.equal(windows.ownerReceived, false);
  assert.equal(owner.owner_received, false);
  const scopes = ['five','v32','workbench'];
  assert.deepEqual(owner.checks.map(c => c.scope), scopes);
  for (const {scope, ...check} of owner.checks) {
    const profile = byName.get(scope === 'workbench' ? 'v32' : scope);
    assert.deepEqual(check, { manifest: profile.manifest_sha256, response: 200, script_sha256: owner.sha256,
      ctrlC: true, pwshExit: 0, listenerClosed: true, scratchRemoved: true });
    const path = root + 'launch/' + scope + '/';
    assert.deepEqual(json(path + 'result').errors, []);
    if (scope === 'workbench') continue;
    const focus = json(path + 'focus');
    assert.deepEqual([focus.heldWrites,focus.explicitMockWrites,focus.storageEmpty,focus.errors],[0,1,true,[]]);
    const [meta,...steps] = rows(path + 'tour-chromium');
    assert.equal(meta.source, owner.source);
    assert.equal(meta.manifest, check.manifest);
    assert.ok(steps.some(s => s.matchedBoth && s.saved === 2 && s.recovered === 2));
    if (scope === 'five') {
      const cards = json(path + 'cards');
      assert.equal(cards.withdrawal, true);
      for (const variant of ['invite','role']) {
        const event = steps.find(s => s.variant === variant);
        assert.equal(event.sha256, cards[variant].sha256);
        assert.equal(event.file, cards[variant].name);
      }
      assert.deepEqual(steps.find(s => s.result === '狐狸').credits,
        ['辅分 +2','辅分 +2','辅分 +1','辅分 +1','辅分 +1']);
    }
  }
  assert.deepEqual(windows.checks.map(c => c.scope).sort(), [...byName.keys(),'workbench','pair-turn'].sort());
  for (const c of windows.checks) {
    assert.deepEqual([c.home,c.foreignHost,c.post,c.privateFiles],[200,403,405,404]);
    if (c.scope === 'pair-turn') {
      assert.equal(c.source,'be2e3ad0f3bf5b5bc866e0a87c3197d854cfc75b');
      assert.equal(c.files,15);
      assert.equal(c.practiceSha256,'0ed2d1ae4bb94f9a8f2371b26e25d2b70ccaee77368d768a55efaa1673453d5d');
    } else {
      const p = byName.get(c.scope === 'workbench' ? 'v32' : c.scope);
      assert.deepEqual([c.source,c.files,c.manifestSha256],[owner.source,p.file_count,p.manifest_sha256]);
    }
  }
}

const rotations = json('report-rotation');
assert.equal(rotations.runs.length, 9);
const names = ['candidate-share', 'candidate-save', 'candidate-share-toggle', 'candidate-download'];
for (const [index, run] of rotations.runs.entries()) {
  const fixed = index >= 4 && index < 8;
  assert.equal(run.stage, fixed ? 'after' : index === 8 ? 'trace' : 'red');
  assert.equal(run.exit, fixed ? 0 : 1);
  assert.equal(run.engine, index % 2 ? 'webkit' : 'chromium');
  assert.equal(run.scope, index % 4 < 2 ? 'five' : 'v32');
  assert.equal(run.manifest, (fixed ? current : old).profiles[index % 4 < 2 ? 0 : 2].manifest_sha256);
  assert.equal(run.observations.length, 16);
  let misses = 0;
  for (const [i, [name, percent, viewport, top, bottom, hit, visible]] of run.observations.entries()) {
    assert.equal(name, names[Math.floor(i / 2) % 4]);
    assert.equal(percent, i < 8 ? 100 : 200);
    assert.equal(viewport.height, i % 2 ? 568 : 320);
    assert.equal(visible, hit && top >= 0 && bottom <= viewport.height);
    if (!visible) misses++;
  }
  assert.equal(misses, fixed ? 0 : index % 2 ? 5 : 6);
  if (!fixed) continue;
  assert.equal(run.pairs.length, 6);
  for (const pair of run.pairs) {
    const clicks = pair.presses.filter(e => e.type === 'click');
    assert.deepEqual(clicks.map(e => e.target), ['candidate-share', pair.sharePair]);
    assert.equal(pair.focused, 'H2');
  }
  assert.deepEqual(run.explicit.map(e => e.downloads), [0,0,1,0,0,1]);
}
const followup = json('windows-history');
assert.equal(followup.run, 52724304186);
assert.equal(followup.checkout, '7b7992e9c6cb8412bb451a75fbbed4401d5ab58b');
const staticFields = rows => rows.map(({ scope, source, files, manifestSha256, practiceSha256, home, privateFiles }) =>
  ({ scope, source, files, manifestSha256, practiceSha256, home, privateFiles }));
assert.deepEqual(staticFields(followup.checks), staticFields(json('windows').checks));
const journeys = json('exploration');
assert.equal(journeys.length, 2);
for (const [i, suite] of journeys.entries()) {
  assert.deepEqual(suite.map(row => row.id), current.profiles[0].catalog);
  assert.deepEqual(suite.map(row => row.answers), ['3421422313','444314','344134','4141143','11111']);
  assert.deepEqual(suite.map(row => row.headings.length), [1,1,2,1,5]);
  for (const row of suite) {
    assert.equal(row.eng, i === 0 ? 'chromium' : 'webkit');
    assert.deepEqual([...row.topics].sort(), current.profiles[0].catalog.filter(id => id !== row.id).sort());
    assert.equal(row.invite, row.id === 'spirit-animal' ? '心测-邀请卡-灵魂动物.png' : 'mindquiz-' + row.id + '.png');
  }
}
const quality = json('quality-52723013930');
assert.equal(quality.head_sha, current.commit);
assert.equal(quality.id, 52723013930);
assert.equal(quality.event, 'workflow_dispatch');
assert.equal(quality.path, '.github/workflows/quality.yml');
assert.equal(quality.head_branch, 'codex/mindquiz-development');
assert.equal(quality.run_attempt, 1);
assert.equal(quality.conclusion, 'success');
assert.equal(new Set(quality.jobs.map(j => j.name)).size, 6);
assert.ok(quality.jobs.every(job => job.conclusion === 'success'));
assert.equal(quality.supplement.job, 163173273853);
assert.deepEqual(quality.supplement.digests, [0,2].map(i => current.profiles[i].manifest_sha256));
for (const [scope, group] of [quality, quality.supplement].entries()) {
  assert.equal(group.reportActions.length, 32);
  for (const [i, row] of group.reportActions.entries()) {
    const sample = rotations.runs[4 + scope * 2 + Math.floor(i / 16)];
    assert.equal(row.engine, sample.engine);
    assert.equal(row.module, sample.loaded);
    assert.deepEqual([row.rotatedReport, row.percent, row.viewport], sample.observations[i % 16].slice(0, 3));
    assert.ok(row.hit && row.visible);
  }
  assert.equal(group.pairs.length, 12);
  for (const pair of group.pairs) {
    assert.equal(pair.focused, 'H2');
    const clicks = pair.presses.filter(e => e.type === 'click');
    assert.deepEqual(clicks.map(e => e.target), ['candidate-share', pair.sharePair]);
  }
}
const previous = json('../v443/quality-52720886993');
for (const key of ['drafts','touch']) {
  assert.deepEqual(quality[key].map(row => row.passed), previous[key].map(row => row.passed));
}
assert.deepEqual(quality.supplement.checks.map(row => row.passed), quality.touch.map(row => row.passed));
assert.equal(quality.short.length, 16);
assert.ok(quality.short.every(row => row.focused && row.box.visible));
assert.deepEqual(quality.heldEscape, previous.heldEscape);
console.log('Archived report rotation and delivery checks passed. No new launch or approval.');
