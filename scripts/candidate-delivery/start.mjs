import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, readFile, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startCandidateLoopback } from './loopback.mjs';

const expected = null;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

try {
  const args = process.argv.slice(2);
  if (args.length > 1 || args.some(arg => arg !== '--check')) throw new Error('用法为 node start.mjs [--check]');
  if (process.env.NODE_ENV === 'production') throw new Error('此体验包仅供本机验证。');
  const root = await realpath(fileURLToPath(new URL('./artifact', import.meta.url)));
  const manifestBytes = await readFile(join(root, expected.manifestFile));
  assert.equal(sha256(manifestBytes), expected.manifestSha256, '制品清单摘要与打包时的记录不一致。');
  const manifest = JSON.parse(manifestBytes);
  if (expected.profile === 'five') assert.equal(manifest.publicOrigin, null, '五项本机包需要默认分享配置。');
  else assert.equal(manifest.profile, expected.manifestProfile, '制品类型与打包时的记录不一致。');

  const files = new Map();
  for (const { path, bytes, sha256: checksum } of manifest.files) {
    // The frozen manifest is the only source of paths that can reach the listener.
    const file = join(root, path);
    assert.ok(await realpath(file) === file && (await lstat(file)).isFile(), '制品需要普通文件。');
    const contents = await readFile(file);
    assert.ok(contents.length === bytes && sha256(contents) === checksum, `制品文件校验失败 ${path}`);
    files.set(path, contents);
  }
  if (args.includes('--check')) {
    console.log(JSON.stringify({ profile: expected.profile, tests: manifest.testIds.length, verifiedFiles: files.size + 1 }));
  } else {
    const site = await startCandidateLoopback(manifest, files);
    console.log(site.origin + '/candidate/');
    const stop = () => site.close().catch(() => { process.exitCode = 1; });
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  }
} catch (error) {
  console.error('MindQuiz 体验包', error.message);
  process.exitCode = 1;
}
