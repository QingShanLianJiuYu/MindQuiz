import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFile, cp, mkdtemp, readFile, realpath, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { verifyCandidateProvenance } from '../../scripts/provenance/candidate.mjs';

const repository = fileURLToPath(new URL('../../', import.meta.url));
const run = promisify(execFile);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const svg = 'assets/p02-r03/brand-favicon.svg';
const manifestFile = 'artifact-manifest.json';
const cli = 'scripts/build-candidate.mjs';

test('independently checks candidate bytes against the caller-approved checkout commit', async t => {
  const scratch = await mkdtemp(join(await realpath(tmpdir()), 'mindquiz-provenance-test-'));
  t.after(() => rm(scratch, { recursive: true, force: true }));
  const checkout = join(scratch, 'checkout');
  const npmCache = join(scratch, 'npm-cache');
  const artifact = join(scratch, 'artifact');
  const env = { ...process.env };
  delete env.MQ_CANDIDATE_PUBLIC_ORIGIN;
  const options = { cwd: checkout, env };
  await run('git', ['clone', '--quiet', '--shared', '--no-checkout', repository, checkout]);
  const commit = (await run('git', ['rev-parse', '--verify', 'HEAD^{commit}'], options)).stdout.trim();
  await run('git', ['checkout', '--quiet', '--detach', commit], options);
  await run('npm', ['ci', '--prefix', 'scripts/candidate-build', '--cache', npmCache, '--include=dev', '--ignore-scripts', '--no-audit', '--no-fund'], options);
  const { stdout } = await run(process.execPath, [cli, artifact], options);
  const expected = JSON.parse(stdout);
  const verify = (path = artifact, extra = {}) => verifyCandidateProvenance({ commit, checkout, npmCache, artifact: path, ...extra });

  await t.test('records the clean source commit, actual package lock and all public bytes', async () => {
    const receipt = await verify();
    const gitTree = (await run('git', ['rev-parse', 'HEAD^{tree}'], options)).stdout.trim();
    assert.deepEqual(receipt.source, { commit, tree: gitTree, checkoutDirty: false });
    // Independent size check catches accidentally archiving the evidence gallery
    // or the legacy site ZIP again, without a budget tied to today's artwork.
    const reference = join(scratch, 'build-inputs.tar');
    await run('git', ['archive', '--format=tar', '--output', reference, commit, '--',
      'assets', 'css', 'js', cli, 'scripts/candidate-build'], options);
    assert.equal(receipt.build.sourceArchiveBytes, (await stat(reference)).size);
    assert.equal(receipt.build.node, process.version);
    assert.match(receipt.build.npm, /^\d+\.\d+\.\d+$/);
    assert.equal(receipt.build.publicOrigin, null);
    const lock = await readFile(join(checkout, receipt.build.lockPath));
    assert.equal(receipt.build.lockSha256, sha256(lock));
    const acorn = JSON.parse(lock).packages['node_modules/acorn'];
    assert.deepEqual(receipt.build.packages, [{ path: 'node_modules/acorn', version: acorn.version, integrity: acorn.integrity }]);
    const manifest = await readFile(join(artifact, manifestFile));
    assert.equal(receipt.artifact.manifestSha256, sha256(manifest));
    assert.equal(receipt.artifact.comparedFiles, expected.files.length + 1);
    assert.equal((await run('git', ['status', '--porcelain'], options)).stdout, '');
  });

  await t.test('requires a full SHA and refuses a different real commit in the object store', async () => {
    const tree = (await run('git', ['rev-parse', 'HEAD^{tree}'], options)).stdout.trim();
    const { stdout: revision } = await run('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
      'commit-tree', tree, '-p', commit, '-m', 'different synthetic commit with the same tree'], options);
    await assert.rejects(verify(artifact, { commit: commit.slice(0, 12) }), /full 40-character Git commit SHA/);
    await assert.rejects(verify(artifact, { commit: revision.trim() }), /does not match checkout HEAD/);
  });

  await t.test('uses the separately supplied public origin for configured artifacts', async () => {
    const configured = join(scratch, 'configured');
    const publicOrigin = 'HTTPS://MindQuiz.EXAMPLE/';
    await run(process.execPath, [cli, configured], { ...options, env: { ...env, MQ_CANDIDATE_PUBLIC_ORIGIN: publicOrigin } });
    const receipt = await verify(configured, { publicOrigin });
    assert.equal(receipt.build.publicOrigin, 'https://mindquiz.example');
    assert.equal(receipt.artifact.manifestSha256, sha256(await readFile(join(configured, manifestFile))));
    await assert.rejects(verify(configured), /Artifact validation failed:.*expected public origin/s);
    await assert.rejects(verify(configured, { publicOrigin: 'https://other.example' }), /Artifact validation failed:.*expected public origin/s);
  });

  await t.test('rejects missing files and altered assets with unchanged manifests', async () => {
    const missing = join(scratch, 'missing');
    const altered = join(scratch, 'altered');
    await cp(artifact, missing, { recursive: true });
    await cp(artifact, altered, { recursive: true });
    await rm(join(missing, svg));
    await appendFile(join(altered, svg), '\n<!-- Synthetic SVG adjustment -->\n');
    await assert.rejects(verify(missing), /Artifact validation failed:.*missing or unexpected files/s);
    await assert.rejects(verify(altered), /Artifact validation failed:.*manifest disagrees/s);
  });

  await t.test('records dirty checkouts yet rejects internally valid artifacts from modified source', async () => {
    const changed = join(scratch, 'changed-source');
    await appendFile(join(checkout, svg), '\n<!-- Pilot fixture comment -->\n');
    const replay = await verify();
    assert.equal(replay.source.checkoutDirty, true);
    await run(process.execPath, [cli, changed], options);
    await run(process.execPath, [cli, '--verify', changed], options);
    await assert.rejects(verify(changed), /Artifact bytes differ from the trusted commit:.*brand-favicon\.svg/);
  });

  await t.test('compares the manifest bytes even when its parsed contents pass structural verification', async () => {
    const formatted = join(scratch, 'reformatted');
    await cp(artifact, formatted, { recursive: true });
    await appendFile(join(formatted, manifestFile), '\n');
    await run(process.execPath, [cli, '--verify', formatted], options);
    await assert.rejects(verify(formatted), /^Error: Artifact bytes differ from the trusted commit: artifact-manifest\.json$/);
  });
});
