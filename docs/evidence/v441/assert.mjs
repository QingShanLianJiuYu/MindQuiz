// Check archived receipts only. No network, browser, launch or owner approval.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url));
const json = path => JSON.parse(read(path + '.json'));
const rows = path => read(path + '.jsonl').toString().trim().split('\n').map(line => JSON.parse(line));
const digest = path => createHash('sha256').update(read(path)).digest('hex');
const old = json('../v440/profiles');
const current = json('profiles');
assert.equal(current.compared_with, old.commit);
assert.equal(current.profiles.length, 6);
for (const [i, profile] of current.profiles.entries()) {
  const previous = old.profiles[i];
  for (const key of ['name', 'catalog', 'file_count']) {
    assert.deepEqual(profile[key], previous[key]);
  }
  assert.notEqual(profile.manifest_sha256, previous.manifest_sha256);
  const changed = ['js/quizModal.js'];
  assert.deepEqual(profile.changed_from_dddcbfd, changed);
}
for (const key of ['workbench_template_sha256','workbench_assets']) {
  assert.deepEqual(current[key], old[key]);
}
const byName = new Map(current.profiles.map(p => [p.name, p]));
assert.notEqual(old.workbench_entry_sha256, current.workbench_entry_sha256);
const rollback = rows('rollback/events');
assert.deepEqual(rollback[0].inputs.map(x => x.manifest),
  [old.profiles[0].manifest_sha256, current.profiles[0].manifest_sha256]);
assert.deepEqual(rollback[0].changed, current.profiles[0].changed_from_dddcbfd);
const last = rollback.at(-1);
assert.deepEqual([last.result,last.firstHistoryRetained,last.tieRetained,last.downloads,last.errors],
  ['pass',true,true,4,[]]);
for (const [root, profiles, run] of [['',current,52715823370]]) {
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

const focus = json('focus');
const seen = new Set();
for (const run of focus.runs) {
  const [meta, ...events] = run.events;
  const key = [run.before, run.profile, meta.engine].join('/');
  assert.ok(!seen.has(key));
  seen.add(key);
  assert.ok(['chromium','webkit'].includes(meta.engine));
  assert.ok(['five','v32'].includes(run.profile));
  assert.equal(meta.digest, (run.before ? old : current).profiles.find(p => p.name === run.profile).manifest_sha256);
  assert.equal(run.exit, Number(run.before));
  const checks = events.filter(e => e.scenario === 'rotated-return');
  assert.deepEqual(checks.map(e => e.kind), ['progress','history']);
  for (const e of checks) {
    assert.equal(e.focused, true);
    assert.equal(e.visible, !run.before);
    assert.equal(e.top >= 0 && e.bottom <= 320, !run.before);
  }
  if (!run.before) assert.deepEqual(events.filter(e => e.preserved && e.cleared).map(e => e.winners), [1,3]);
}
assert.equal(seen.size, 8);
const { before, after } = focus.otherViewports;
assert.equal(before.length, 5);
for (const [index, prior] of before.entries()) {
  const next = after[index];
  assert.ok(next.focus && next.top >= 0 && next.bottom <= next.height);
  if (prior.top >= 0 && prior.bottom <= prior.height) assert.deepEqual(next, prior);
}
console.log('Archived V4.41 rotation and delivery records agree. No new launch or approval.');
