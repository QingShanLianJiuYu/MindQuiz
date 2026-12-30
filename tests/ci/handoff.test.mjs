import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test('checks the staged handoff even when disk content differs', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'mq-handoff-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = { ...process.env };
  for (const name of ['GIT_INDEX_FILE', 'GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR']) delete env[name];
  const options = { cwd, env, encoding: 'utf8' };
  const git = (...args) => execFileSync('git', args, options);
  const put = (name, data) => writeFileSync(join(cwd, 'docs', name), data);
  const run = message => {
    const before = git('ls-files', '--stage');
    const result = spawnSync(process.execPath, ['scripts/check-handoff.mjs', '--staged'], options);
    assert.equal(git('ls-files', '--stage'), before);
    assert.equal(result.status, message ? 1 : 0, result.stderr);
    if (message) assert.match(result.stderr, message);
  };
  git('init', '--quiet');
  mkdirSync(join(cwd, 'docs'));
  mkdirSync(join(cwd, 'scripts'));
  copyFileSync(new URL('../../scripts/check-handoff.mjs', import.meta.url), join(cwd, 'scripts/check-handoff.mjs'));
  for (const name of ['HANDOFF','PROJECT_STATE','QA','ISSUES','ROADMAP','RC15']) put(name + '.md', '# ' + name + '\nText');
  const row = { id: 'MQD-001', status: 'VERIFIED', evidence: ['fixture'], next: 'Review' };
  const queue = tasks => JSON.stringify({ status_values: ['VERIFIED'], tasks });
  put('TASK_QUEUE.json', queue([row]));
  git('add', 'docs');
  put('QA.md', queue([row]));
  run();
  git('add', 'docs/QA.md');
  put('QA.md', '# QA\nCorrect on disk');
  run(/QA\.md/);
  for (const [tasks, expected] of [
    [[row, row], /duplicate task/],
    [[{ ...row, depends_on: ['MQD-002'] }], /invalid dependency/],
    [[{ ...row, evidence: [] }], /no evidence/],
  ]) {
    put('TASK_QUEUE.json', queue(tasks));
    git('add', 'docs');
    run(expected);
  }
});
