// Validate exactly the index or a named commit, never the working copies.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [revision = '--staged', ...extra] = process.argv.slice(2);
if (extra.length || !/^(?:HEAD|--staged|[0-9a-f]{40})$/.test(revision)) {
  throw new Error('Usage: node scripts/check-handoff.mjs [--staged | HEAD | full-commit-sha]');
}
const root = fileURLToPath(new URL('..', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
const ref = revision === '--staged' ? '' : git('rev-parse', '--verify', revision + '^{commit}').trim();
const read = file => git('show', ref + ':docs/' + file);
const issues = [];
const seen = new Map();
for (const name of ['HANDOFF', 'PROJECT_STATE', 'QA', 'ISSUES', 'ROADMAP', 'RC15']) {
  const path = name + '.md';
  const body = read(path).trim();
  if (!/^# [^\r\n]+\r?\n/.test(body)) issues.push(path + ' lacks a Markdown title and body');
  if (seen.has(body)) issues.push(path + ' duplicates ' + seen.get(body));
  seen.set(body, path);
}
const queue = JSON.parse(read('TASK_QUEUE.json'));
const ids = new Set(queue.tasks.map(task => task.id));
if (!ids.size || ids.size !== queue.tasks.length) issues.push('Missing or duplicate task IDs');
for (const task of queue.tasks) {
  if (!/^MQD-\d+$/.test(task.id) || !queue.status_values.includes(task.status)) {
    issues.push(task.id + ' has invalid ID or status');
  }
  if (!task.next?.trim()) issues.push(task.id + ' has no next step');
  if (task.status === 'VERIFIED' && !task.evidence?.length) issues.push(task.id + ' has no evidence');
  for (const dep of task.depends_on ?? []) {
    if (!ids.has(dep) || dep === task.id) issues.push(task.id + ' has invalid dependency ' + dep);
  }
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else {
  console.log(ref || 'index', seen.size, 'handoff documents and', ids.size, 'task records checked');
}
