// Check archived receipts only. No network, browser, launch or owner approval.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url));
const json = path => JSON.parse(read(path + '.json'));
const rows = path => read(path + '.jsonl').toString().trim().split('\n').map(line => JSON.parse(line));
const digest = path => createHash('sha256').update(read(path)).digest('hex');
const old = json('../v442/profiles');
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
  assert.deepEqual(profile.changed_from_39f9bf0, changed);
}
for (const key of ['workbench_template_sha256','workbench_assets']) {
  assert.deepEqual(current[key], old[key]);
}
const byName = new Map(current.profiles.map(p => [p.name, p]));
assert.notEqual(old.workbench_entry_sha256, current.workbench_entry_sha256);
const rollback = rows('rollback/events');
assert.deepEqual(rollback[0].inputs.map(x => x.manifest),
  [old.profiles[0].manifest_sha256, current.profiles[0].manifest_sha256]);
assert.deepEqual(rollback[0].changed, current.profiles[0].changed_from_39f9bf0);
const last = rollback.at(-1);
assert.deepEqual([last.result,last.firstHistoryRetained,last.tieRetained,last.downloads,last.errors],
  ['pass',true,true,4,[]]);
for (const [root, profiles, run] of [['',current,52721402153]]) {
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

const input = json('rotation');
assert.equal(input.groups.length, 12);
for (const [i, group] of input.groups.entries()) {
  const stage = ['before','first','after'][Math.floor(i / 4)];
  assert.equal(group.stage, stage);
  assert.equal(group.engine, i % 2);
  const profile = i % 4 < 2 ? 0 : 2;
  assert.equal(group.profile, current.profiles[profile].name);
  if (stage !== 'first') {
    assert.equal(group.manifest, (stage === 'before' ? old : current).profiles[profile].manifest_sha256);
  }
  assert.equal(group.checks.length, 8);
  for (const [j, c] of group.checks.entries()) {
    assert.equal(c.engine, i % 2 ? 'webkit' : 'chromium');
    assert.equal(c.percent, j < 4 ? 100 : 200);
    assert.equal(c.target, j % 4 < 2 ? 'next-question' : 'candidate-draft');
    assert.equal(c.viewport.height, j % 2 ? 568 : 320);
    assert.ok(c.focused);
  }
  const failed = group.checks.filter(c => !c.box.visible);
  assert.equal(group.exit, stage === 'before' || (stage === 'first' && !group.engine) ? 1 : 0);
  assert.equal(Boolean(failed.length), group.exit === 1);
}
const q = json('quality-52720886993');
assert.equal(q.head_sha, current.commit);
assert.equal(q.id, 52720886993);
assert.equal(q.path, '.github/workflows/quality.yml');
assert.equal(q.run_attempt, 1);
assert.equal(q.event, 'workflow_dispatch');
assert.equal(q.head_branch, 'codex/mindquiz-development');
assert.equal(q.conclusion, 'success');
assert.equal(new Set(q.jobs.map(row => row.name)).size, 6);
assert.ok(q.jobs.every(row => row.conclusion === 'success'));
assert.equal(q.short.length, 16);
for (const [i, item] of q.short.entries()) {
  const local = input.groups[i < 8 ? 8 : 9].checks[i % 8];
  for (const key of ['engine','target','percent','viewport','focused']) assert.deepEqual(item[key], local[key]);
  assert.ok(item.box.visible);
}
const previousChecks = json('../v442/quality-52718259517');
for (const key of ['drafts','touch']) {
  assert.deepEqual(q[key].map(row => row.passed), previousChecks[key].map(row => row.passed));
}
assert.deepEqual(q.heldEscape, previousChecks.heldEscape);
assert.deepEqual(q.supplement.digests, [0,2].map(i => current.profiles[i].manifest_sha256));
assert.deepEqual(q.supplement.checks.map(row => row.passed), q.touch.map(row => row.passed));
assert.equal(q.supplement.entries.length, 16);
console.log('Archived rotation, quality and delivery checks passed. No new launch or approval.');
