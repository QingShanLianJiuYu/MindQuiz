import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const read = name => readFileSync(new URL(name, root));
const git = (...args) => execFileSync('git', args, { cwd: fileURLToPath(root) });
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const entry = 'scripts/candidate-delivery/Rebuild-MindQuiz.ps1';
const guide = read('docs/RC15.md').toString().split('## 历史版本')[0];
const command = guide.match(/```powershell\r?\n([\s\S]*?)```/)[1];
const script = read(entry).toString().replaceAll('\r\n', '\n');
const field = (text, key) => {
  const matches = [...text.matchAll(new RegExp('^ *[$]' + key + " = '([^']+)'", 'gm'))];
  assert.equal(matches.length, 1, 'Expected one active $' + key);
  return matches[0][1];
};

test('default owner instructions match the checked-in launcher and candidate inventory', () => {
  assert.equal(field(command, 'scope'), 'five');
  assert.equal(field(command, 'expected'), sha(script), 'The guide pins a different launcher');
  const url = new URL(field(command, 'url'));
  const revision = url.pathname.split('/')[3];
  assert.match(revision, /^[0-9a-f]{40}$/);
  assert.equal(url.href, 'https://raw.githubusercontent.com/QingShanLianJiuYu/MindQuiz/' + revision + '/' + entry);
  assert.ok(guide.includes('https://github.com/QingShanLianJiuYu/MindQuiz/blob/' + revision + '/' + entry));
  // The full checkout can additionally prove that the URL's Git blob matches.
  if (git('rev-parse', '--is-shallow-repository').toString().trim() === 'false') {
    assert.equal(sha(git('show', revision + ':' + entry)), field(command, 'expected'));
  }
  const inventory = guide.match(/\((evidence\/v[0-9]+\/profiles\.json)\)/)[1];
  const profiles = JSON.parse(read('docs/' + inventory));
  assert.equal(field(script, 'commit'), profiles.commit);
  assert.ok(guide.includes(profiles.commit));
  const rows = [...script.matchAll(/^ +['"]?([a-z0-9-]+)['"]? += @\{ Count = (\d+); +Files = (\d+); Digest = '([a-f0-9]+)'/gm)];
  const tuples = rows.map(([, name, count, files, digest]) => [name, Number(count), Number(files), digest]);
  assert.deepEqual(tuples, profiles.profiles.map(p => [p.name, p.catalog.length, p.file_count, p.manifest_sha256]));
  assert.equal(profiles.editor_css_sha256, profiles.workbench_assets['editor.css']);
  assert.match(profiles.workbench_entry_sha256, /^[0-9a-f]{64}$/);
  assert.notEqual(profiles.workbench_entry_sha256, profiles.workbench_template_sha256);
  assert.ok(script.includes("'index.html' = '" + profiles.workbench_template_sha256 + "'"));
  if (git('rev-parse', '--is-shallow-repository').toString().trim() === 'false') {
    assert.equal(sha(git('show', profiles.commit + ':scripts/content-workbench/index.html')), profiles.workbench_template_sha256);
  }
  for (const [file, digest] of Object.entries(profiles.workbench_assets)) {
    assert.ok(script.includes("'" + file + "' = '" + digest + "'"));
    if (git('rev-parse', '--is-shallow-repository').toString().trim() === 'false') {
      assert.equal(sha(git('show', profiles.commit + ':scripts/content-workbench/' + file)), digest);
    }
  }
  assert.ok(guide.includes(profiles.profiles.find(p => p.name === 'five').manifest_sha256));
  for (const name of [...profiles.profiles.map(p => p.name), 'workbench', 'pair-turn']) assert.ok(guide.includes('`' + name + '`'));
});

test('owner acceptance task references the same rebuild and its verification record', () => {
  const queue = JSON.parse(read('docs/TASK_QUEUE.json'));
  const current = queue.tasks.find(task => task.id === 'MQD-116').current_rebuild;
  assert.equal(current.script, new URL(field(command, 'url')).pathname.split('/')[3]);
  assert.equal(current.source, field(script, 'commit'));
  assert.match(current.checks, /^docs\/evidence\/v[0-9]+\/owner-guide\.json$/);
  const record = JSON.parse(read(current.checks));
  assert.equal(record.script, current.script);
  assert.equal(record.source, current.source);
  assert.equal(record.sha256, field(command, 'expected'));
});

// A local object can have exactly the expected bytes and still be missing
// from a fresh checkout of the guide branch. Check the actual delivery chain.
test('the guide carries the launcher and its product in its Git history', {
  skip: git('rev-parse', '--is-shallow-repository').toString().trim() === 'true'
    ? 'Ancestry requires a full checkout. The guide and inventory checks still run.' : false,
}, () => {
  const pin = new URL(field(command, 'url')).pathname.split('/')[3];
  const source = field(script, 'commit');
  for (const id of [pin, source]) assert.match(id, /^[0-9a-f]{40}$/);
  for (const [ancestor, tip] of [[pin, 'HEAD'], [source, pin]]) {
    assert.equal(git('merge-base', ancestor, tip).toString().trim(), ancestor,
      'Missing pinned commit ' + ancestor + ' from the history of ' + tip);
  }
});
