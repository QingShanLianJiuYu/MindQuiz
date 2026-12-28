import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').trim();
const rows = file => read(file).split('\n').map(JSON.parse);
const original = rows('before/pair.jsonl').find(r => r.mode === 'denied');
assert.ok(original.switched && original.readBlocked && !original.kept && !original.afterGuard);
assert.deepEqual(original.prompts, []);
assert.match(original.status, /文件已核对/);
const [header, geometry, ...checks] = rows('after/checks.jsonl');
assert.ok(geometry.mode === "measure" && geometry.passed && geometry.beforeUnloadCancelled);
assert.deepEqual(geometry.overlap, original.overlap);
assert.deepEqual(checks.pop(), { sourcesUnchanged: true, allPassed: true });
assert.equal(header.source['v32/internal-manifest.json'], '2e42260a914d408bfa52b4c2c58ede0a63cda5a6832587d58c51bd8afa59697b');
if (process.argv.includes('--source')) {
  for (const [file, hash] of Object.entries(header.source)) {
    if (file.startsWith('v32/')) continue;
    assert.equal(createHash('sha256').update(readFileSync(new URL('../../../' + file, import.meta.url))).digest('hex'), hash, file);
  }
}
assert.deepEqual(checks.map(r => r.mode).sort(), ['control', 'denied', 'mouse', 'snapshot', 'touch', 'triple', 'triple-single']);
for (const r of checks) {
  assert.ok(r.passed && r.prompts.length === 1 && !r.errors.length, r.mode);
  if (r.mode === 'snapshot') {
    assert.ok(r.manualScrollAlignment && r.explicitConfirmation && r.enterKept);
    continue;
  }
  assert.deepEqual(r.point, original.overlap);
  assert.equal(r.clicks.length, r.mode === 'control' ? 1 : r.mode.startsWith('triple') ? 3 : 2);
  r.clicks.forEach(([target, x, y], i) => {
    assert.equal(target, i ? 'confirm-download' : 'save-progress');
    assert.deepEqual([x,y], r.point);
  });
  assert.match(r.status, /请检查下载/);
  assert.ok(r.beforeUnloadCancelled && r.cancelledSwitch.guard && r.downloadCount === 1);
  assert.equal(r.cancelledSwitch.keptName, original.current.name);
  assert.equal(r.cancelledSwitch.keptSummary, original.current.summary);
  if (r.mode !== 'control') assert.ok(r.enterKept && r.focus === 'title');
  assert.ok(r.acceptDownloads ? r.explicitConfirmation : r.blockedByContext);
}
for (const engine of ['chromium', 'webkit']) {
  const run = JSON.parse(read(engine + '.json'));
  assert.equal(run.browser, engine);
  assert.deepEqual(run.repeatedExport, { unchecked: true, cancelledSwitch: true });
  assert.ok(run.sameRevision.cancel && run.sameRevision.replace && run.sameRevision.legacy);
}
console.log('7 independent checks, 2 progress browser runs, one failing baseline');
