import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const [prior, current, built, verified, output] = process.argv.slice(2);
const hash = raw => createHash('sha256').update(raw).digest('hex');
const receipt = async dir => JSON.parse(await readFile(join(dir, 'receipt.json')));
const original = await receipt(prior);
const updated = await receipt(current);
assert.equal(updated.commit, 'c0a22d75f6a6a91d9d861d9c751b4f4fc89f019a');
assert.equal(updated.engine, original.engine);
assert.equal(updated.version, original.version);
assert.deepEqual(updated.events, original.events);
assert.equal(updated.events.length, 9);
assert.deepEqual(updated.errors, []);
assert.deepEqual(updated.layoutConcerns, []);
const manifest = await readFile(join(built, 'artifact-manifest.json'));
assert.equal(updated.manifestSha256, hash(manifest));
assert.ok(manifest.equals(await readFile(join(verified, 'artifact-manifest.json'))));
const { files, testIds } = JSON.parse(manifest);
assert.equal(files.length, 45);
assert.equal(testIds.length, 5);
for (const file of files) {
  for (const root of [built, verified]) {
    const bytes = await readFile(join(root, file.path));
    assert.equal(hash(bytes), file.sha256);
    assert.equal(bytes.length, file.bytes);
  }
}
const {copy, views} = updated;
assert.equal(Object.keys(views).length, 18);
for (const [name, v] of Object.entries(views)) {
  assert.equal(hash(await readFile(join(current, name))), v.sha256);
  assert.equal(v.pageOverflow, 0);
  assert.equal(v.textOverflow, 0);
  assert.equal(v.outOfBounds, false);
  if (v.width === 320) assert.equal(v.rootFont, '32px');
}
assert.match(copy.privacy, /浏览器和地址.*端口.*不会清除其他地址/);
assert.match(copy.draftSaved, /同一地址.*24 小时.*同一浏览器和地址/);
assert.match(copy.summarySaved, /同一浏览器和地址/);
assert.match(copy.empty, /当前地址.*端口.*原地址/);
assert.match(copy.confirm, /当前地址.*摘要/);
assert.match(copy.cleared, /当前地址.*1 条摘要.*续答进度保留/);
assert.match(copy.draftCleared, /当前地址/);
assert.match(copy.historyDenied, /无法读取/);
assert.doesNotMatch(copy.historyDenied, /还没有摘要/);
const changed = Object.keys(copy).filter(k => copy[k] !== original.copy[k]);
const result = {
  engine: updated.engine, version: updated.version, commit: updated.commit, manifestSha256: updated.manifestSha256,
  identicalToCleanBuild: files.length + 1, sameBehaviorChecks: updated.events.length,
  screenshotsVerified: Object.keys(views).length, screenshotIssues: updated.layoutConcerns,
  copyChanges: Object.fromEntries(changed.map(k => [k, {before: original.copy[k], after: copy[k]}])),
};
await writeFile(output, JSON.stringify(result, null, 2) + '\n', {flag:'wx'});
console.log(JSON.stringify({engine: result.engine, changed, verified: result.identicalToCleanBuild}));
