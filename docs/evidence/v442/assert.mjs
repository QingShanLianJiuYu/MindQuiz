// Check archived receipts only. No network, browser, launch or owner approval.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url));
const json = path => JSON.parse(read(path + '.json'));
const rows = path => read(path + '.jsonl').toString().trim().split('\n').map(line => JSON.parse(line));
const digest = path => createHash('sha256').update(read(path)).digest('hex');
const old = json('../v441/profiles');
const current = json('profiles');
assert.equal(current.compared_with, old.commit);
assert.equal(current.profiles.length, 6);
for (const [i, profile] of current.profiles.entries()) {
  const previous = old.profiles[i];
  for (const key of ['name', 'catalog', 'file_count']) {
    assert.deepEqual(profile[key], previous[key]);
  }
  const changed = ['five','six','v32'].includes(profile.name) ? ['js/candidate-entry.js'] : [];
  assert.equal(profile.manifest_sha256 !== previous.manifest_sha256, Boolean(changed.length));
  assert.deepEqual(profile.changed_from_1c2b095, changed);
}
for (const key of ['workbench_template_sha256','workbench_assets']) {
  assert.deepEqual(current[key], old[key]);
}
const byName = new Map(current.profiles.map(p => [p.name, p]));
assert.notEqual(old.workbench_entry_sha256, current.workbench_entry_sha256);
const rollback = rows('rollback/events');
assert.deepEqual(rollback[0].inputs.map(x => x.manifest),
  [old.profiles[0].manifest_sha256, current.profiles[0].manifest_sha256]);
assert.deepEqual(rollback[0].changed, current.profiles[0].changed_from_1c2b095);
const last = rollback.at(-1);
assert.deepEqual([last.result,last.firstHistoryRetained,last.tieRetained,last.downloads,last.errors],
  ['pass',true,true,4,[]]);
for (const [root, profiles, run] of [['',current,52717500436]]) {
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

const held = json('held');
assert.equal(held.script, digest('escape.mjs'));
assert.deepEqual(held.events.map(e => e.stage), ['before','before','after','after']);
assert.deepEqual(held.events.map(e => e.version), ['141.0.7390.37','26.0','141.0.7390.37','26.0']);
for (const event of held.events) {
  const before = event.stage === 'before';
  assert.equal(event.manifest, (before ? old : current).profiles[0].manifest_sha256);
  const open = {visible: true, focus: 'cancel'};
  const closed = {visible: false, focus: 'A-02-B'};
  assert.deepEqual(event.initial, open);
  assert.deepEqual(event.repeated, before ? closed : open);
  assert.deepEqual(event.fresh, before ? open : closed);
  assert.deepEqual(event.trace.map(e => [e.trusted,e.repeat]), [[true,false],[true,true],[true,false]]);
  assert.equal(event.unchanged, true);
}
assert.notEqual(held.events[0].loaded, held.events[2].loaded);
assert.equal(held.events[2].loaded, rows('launch/five/social-chromium')[0].matched['js/candidate-entry.js']);
const local = json('local-conflicts');
const reference = json('../v441/quality-52715589663').drafts;
const escapeEvent = {heldEscape: true, freshCancel: true, draftPreserved: true};
assert.equal(local.length, 4);
for (const [i, run] of local.entries()) {
  assert.equal(run.exit, 0);
  assert.match(run.log_sha256, /^[a-f0-9]{64}$/);
  assert.equal(run.profile, i < 2 ? 'five' : 'v32');
  assert.equal(run.digest, current.profiles[i < 2 ? 0 : 2].manifest_sha256);
  assert.equal(run.engine, i % 2 ? 'webkit' : 'chromium');
  assert.deepEqual(run.events, [escapeEvent]);
  assert.equal(run.passed.length, 47);
  assert.deepEqual(run.passed, reference[i].passed);
}
const hosted = [json('quality-52716923968'), json('quality-52718259517')];
for (const [index, q] of hosted.entries()) {
  assert.equal(q.head_sha, index ? 'f35132f427126a0e4de1baec037b364a7db130e2' : current.commit);
  assert.equal(q.id, index ? 52718259517 : 52716923968);
  assert.equal(q.run_attempt, 1);
  assert.equal(q.event, 'workflow_dispatch');
  assert.equal(q.head_branch, 'codex/mindquiz-development');
  assert.equal(q.path, '.github/workflows/quality.yml');
  assert.equal(q.conclusion, 'success');
  assert.equal(new Set(q.jobs.map(job => job.name)).size, 6);
  assert.ok(q.jobs.every(job => job.conclusion === 'success'));
  assert.deepEqual(q.heldEscape, Array(4).fill(escapeEvent));
  assert.equal(q.rotation.length, 8);
  assert.ok(q.rotation.every(row => row.visible && row.focused));
  assert.equal(q.heldLock, 4);
  assert.equal(q.returns.length, 4);
  assert.deepEqual(q.drafts.map(({digest, engine, passed}) => ({digest, engine, passed})),
    local.map(({digest, engine, passed}) => ({digest, engine, passed})));
  assert.equal(q.touch.length, 2);
  for (const item of q.touch) {
    assert.equal(item.manifest, current.profiles[0].manifest_sha256);
    assert.equal(item.passed.length, 16);
    assert.equal(item.reports.length, 2);
    assert.ok(item.reports.every(r => r.expiresUnchanged && r.identicalReport));
  }
}
const extra = hosted[1].supplement;
assert.equal(extra.job, 163157283990);
assert.deepEqual(extra.digests, [0, 2].map(i => current.profiles[i].manifest_sha256));
assert.deepEqual(extra.checks.map(c => c.engine), ['chromium', 'webkit']);
for (const [i, c] of extra.checks.entries()) {
  assert.equal(c.manifest, extra.digests[1]);
  assert.ok(c.loadedGuard);
  assert.deepEqual(c.passed, hosted[1].touch[i].passed);
  assert.deepEqual(c.reports.map(r => r.mouse), [false, true]);
  assert.ok(c.reports.every(r => r.expiresUnchanged && r.identicalReport === c.reports[0].identicalReport));
}
assert.deepEqual(extra.roles.map(r => r.engine), ['chromium', 'chromium', 'webkit', 'webkit']);
assert.deepEqual(extra.roles.map(r => r.touch), [true, false, true, false]);
assert.ok(extra.roles.every(r => r.manifest === extra.digests[1]));
assert.equal(extra.entries.length, 16);
for (let i = 0; i < 16; i += 4) {
  const [back, ...presses] = extra.entries.slice(i, i + 4);
  assert.ok(back.repeatedReturn && back.deliberateExit);
  assert.ok(presses.every(row => row.explicit && row.touch === back.touch));
  assert.deepEqual(presses.map(row => row.repeatedShare), ['LABEL', 'candidate-share-toggle', 'candidate-download']);
  assert.deepEqual(presses.map(row => row.downloads), [0, 0, 1]);
}
console.log('Archived Escape and delivery checks passed. No new launch or approval.');
