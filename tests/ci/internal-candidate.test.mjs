import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { buildCandidate, candidateManifestFile, verifyCandidateArtifact } from '../../scripts/build-candidate.mjs';
import { buildInternalCandidate, internalManifestFile, verifyInternalCandidate } from '../../scripts/build-internal-candidate.mjs';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';

test('the internal seven-topic artifact is separate from the verified five-topic profile', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'mindquiz-internal-boundary-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const five = join(temp, 'five');
  const seven = join(temp, 'seven');
  const normal = await buildCandidate(five);
  const baseManifest = await readFile(join(five, candidateManifestFile));
  const internal = await buildInternalCandidate(seven, { baseArtifact: five });
  assert.deepEqual(internal.testIds, [...normal.testIds, 'logic-challenge', 'sequence-memory']);
  assert.equal(internal.baseFiveManifestSha256, createHash('sha256').update(baseManifest).digest('hex'));
  assert.deepEqual(await readFile(join(five, candidateManifestFile)), baseManifest);
  assert.deepEqual(await verifyCandidateArtifact(five), normal);
  assert.deepEqual((await verifyInternalCandidate(seven)).manifest, internal);
  await assert.rejects(() => verifyCandidateArtifact(seven));
  await assert.rejects(() => verifyInternalCandidate(five));

  for (const path of ['js/candidate-entry.js','js/productShare.js','js/productShareActions.js','js/productStorage.js']) {
    assert.deepEqual(await readFile(join(five, path)), await readFile(join(seven, path)));
  }
  for (const path of ['js/productLogic.js','js/productCorrectness.js','js/productLogicView.js',
    'js/productMemory.js','js/productMemoryController.js','js/productMemoryContent.js','js/productMemoryView.js']) {
    const checkedIn = new URL('../../' + path, import.meta.url);
    assert.deepEqual(await readFile(checkedIn), await readFile(join(seven, path)));
  }

  const site = await startInternalCandidate(seven);
  try {
    for (const path of ['/candidate/','/candidate/research/logic-challenge/','/candidate/research/sequence-memory/']) {
      const response = await fetch(site.origin + path);
      assert.equal(response.status, 200, path);
      assert.match(response.headers.get('content-security-policy'), /connect-src 'none'/);
      assert.match(response.headers.get('x-robots-tag'), /noindex/);
    }
    for (const path of ['/candidate/research/big-five/','/candidate/research/career-interests/',
      '/candidate/research/pair-planning/','/candidate/research/decision-checklist/','/api/user/me',
      '/admin.html','/recharge.html','/js/auth.js','/js/data.js','/internal-manifest.json']) {
      assert.equal((await fetch(site.origin + path)).status, 404, path);
    }
    assert.equal((await fetch(site.origin + '/api/user/me', { method: 'POST' })).status, 405);
  } finally {
    await site.close();
  }

  const internalManifest = join(seven, internalManifestFile);
  const original = await readFile(internalManifest);
  const altered = { ...internal, baseFiveManifestSha256: '0'.repeat(64) };
  await writeFile(internalManifest, JSON.stringify(altered));
  await assert.rejects(() => verifyInternalCandidate(seven), /verified five-topic base manifest/);
  await writeFile(internalManifest, original);

  const destination = join(seven, 'js', 'productBigFive.js');
  await copyFile(new URL('../../js/productBigFive.js', import.meta.url), destination);
  await assert.rejects(() => verifyInternalCandidate(seven), /missing or unexpected files/);
});

test('the internal builder rejects a base artifact with a configured public origin', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'mindquiz-internal-origin-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const five = join(temp, 'configured');
  const seven = join(temp, 'internal');
  await buildCandidate(five, { publicOrigin: 'https://mindquiz.example' });
  await assert.rejects(() => buildInternalCandidate(seven, { baseArtifact: five }), /expected public origin/);
  await assert.rejects(() => readFile(join(seven, internalManifestFile)), { code: 'ENOENT' });
});

test('V3 topics, new materials and story stay within the explicitly opted-in profile', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'mindquiz-v3-boundary-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const v3Only = [
    '/js/productCatalogDiscovery.js', '/js/productMemoryMaterials.js', '/js/productLogicSecondSet.js',
    '/candidate/research/logic-challenge-set-2/', '/candidate/tests/twilight-station-story/',
    '/js/productTwilightStoryContent.js', '/assets/internal-candidate/twilight-station-story.webp',
  ];
  const v31Only = [
    '/candidate/stories/tide-letter-story/', '/js/productTideStoryContent.js', '/assets/internal-candidate/tide-letter-story.webp',
    '/candidate/research/observation-challenge/', '/js/productObservationContent.js', '/assets/internal-candidate/observation-challenge.webp',
    '/js/productMemoryContinuation.js',
  ];
  const neverServed = ['/api/orders', '/admin.html', '/recharge.html', '/js/data.js',
    '/candidate/research/career-interests/', '/candidate/research/pair-planning/', '/candidate/research/big-five/',
    '/scripts/inspect-content-registry.mjs', '/Open-MindQuiz.cmd'];
  for (const profile of ['five', 'seven', 'extension', 'v3', 'v31']) {
    const root = join(temp, profile);
    const manifest = profile === 'five' ? await buildCandidate(root) : await buildInternalCandidate(root, { profile });
    const site = profile === 'five' ? await startCandidateArtifact({ root }) : await startInternalCandidate(root, { profile });
    try {
      const v3 = profile === 'v3' || profile === 'v31';
      assert.equal(manifest.testIds.length, { five:5, seven:7, extension:9, v3:10, v31:12 }[profile]);
      assert.equal(manifest.testIds.includes('twilight-station-story'), v3);
      assert.equal(manifest.testIds.includes('tide-letter-story'), profile === 'v31');
      assert.equal(manifest.testIds.includes('observation-challenge'), profile === 'v31');
      assert.equal(manifest.testIds.includes('logic-challenge-set-2'), false);
      for (const path of v3Only) assert.equal((await fetch(site.origin + path)).status, v3 ? 200 : 404, `${profile} ${path}`);
      for (const path of v31Only) assert.equal((await fetch(site.origin + path)).status, profile === 'v31' ? 200 : 404, `${profile} ${path}`);
      for (const path of neverServed) assert.equal((await fetch(site.origin + path)).status, 404, `${profile} ${path}`);
      if (profile === 'v31') {
        await assert.rejects(() => verifyInternalCandidate(root, { profile: 'v3' }), /Unexpected internal artifact entry/);
      }
      if (profile === 'v3') {
        assert.deepEqual(manifest.relatedPracticeIds, ['daily-reset-reflection']);
        await assert.rejects(() => verifyInternalCandidate(root, { profile:'extension' }),
          /Unexpected internal artifact entry: candidate\/(?:research\/logic-challenge-set-2|tests\/twilight-station-story)/);
        await assert.rejects(() => verifyCandidateArtifact(root));
      }
    } finally {await site.close();}
  }
});

test('an aliased system temp directory keeps verified V3.2 staging paths canonical', async t => {
  const work = await mkdtemp(join(await realpath(tmpdir()), 'mindquiz-internal-temp-'));
  t.after(() => rm(work, { recursive: true, force: true }));
  const nativeTemp = join(work, 'actual-temp');
  const alias = join(work, 'alias-temp');
  await mkdir(nativeTemp);
  await symlink(nativeTemp, alias, 'junction');

  const output = join(work, 'v32');
  const command = fileURLToPath(new URL('../../scripts/build-internal-candidate.mjs', import.meta.url));
  const run = promisify(execFile);
  const options = { env: { ...process.env, TMP: alias, TEMP: alias, TMPDIR: alias } };
  const built = await run(process.execPath, [command, '--internal-v32', output], options);
  const verified = await run(process.execPath, [command, '--verify-internal-v32', output], options);
  const manifest = JSON.parse(built.stdout);
  assert.equal(manifest.profile, 'mindquiz-internal-v32-v1');
  assert.equal(manifest.testIds.length, 12);
  assert.deepEqual(JSON.parse(verified.stdout), manifest);
});
