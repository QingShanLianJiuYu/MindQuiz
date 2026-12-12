import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { buildInternalCandidate, verifyInternalCandidate } from '../../scripts/build-internal-candidate.mjs';
import { registry } from '../../scripts/content-registry/registrations.mjs';
import { artifactReadiness, contentReadiness } from '../../scripts/content-registry/readiness.mjs';
import { validateArtifactRegistry } from '../../scripts/content-registry/validate.mjs';

const work = await mkdtemp(join(tmpdir(), 'mindquiz-registry-fixture-'));
test.after(() => rm(work, { recursive: true, force: true }));
const directory = join(work, 'v3');
const profile = { profile: 'v3' };
await buildInternalCandidate(directory, profile);
const artifact = await verifyInternalCandidate(directory, profile);

function fixture() {
  return { manifest: structuredClone(artifact.manifest), files: new Map(artifact.files), rows: structuredClone(registry) };
}

function replace(files, path, before, after) {
  const source = files.get(path).toString('utf8');
  assert.ok(source.includes(before), `Missing test fixture marker in ${path}`);
  files.set(path, Buffer.from(source.replace(before, () => after)));
}

test('readonly registry reports actual V3 catalog, variants and related-only practice', async () => {
  const report = await validateArtifactRegistry(artifact.manifest, artifact.files);
  assert.deepEqual(report.entries.map(row => row.id), [...artifact.manifest.testIds, 'daily-reset-reflection']);
  const find = id => report.entries.find(row => row.id === id);
  assert.deepEqual(find('twilight-station-story').recommendations, ['relationship-plans', 'spirit-animal']);
  assert.equal(find('twilight-station-story').storage, 'session-only');
  assert.equal(find('spirit-animal').assets.length, 13);
  assert.equal(find('logic-challenge').items.count, 16);
  const [logicSet] = find('logic-challenge').variants;
  assert.equal(logicSet.items.count, 8);
  assert.equal(logicSet.route, '/candidate/research/logic-challenge-set-2/');
  assert.equal(find('sequence-memory').variants.length, 3);
  assert.deepEqual(find('sequence-memory').recommendations, ['study-recall-practice']);
  assert.equal(find('daily-reset-reflection').placement, 'related');
  assert.ok(find('ei-person').recommendations.includes('daily-reset-reflection'));
  assert.ok(report.entries.every(row => row.publication === 'pending'));
  assert.equal(report.artifact.verification, 'artifact-integrity-verified');
  assert.deepEqual(find('spirit-animal').readiness.source.emittedAssets[0],
    artifact.manifest.files.find(file => file.path === find('spirit-animal').assets[0]));
  assert.ok(find('relationship-plans').readiness.implementation.files.some(file => file.path === 'js/productRelationshipContent.js'));
  assert.ok(find('sequence-memory').readiness.implementation.files.some(file => file.path === 'js/productMemoryView.js'));
  for (const { readiness } of report.entries) {
    assert.equal(readiness.implementation.status, 'implemented');
    assert.equal(readiness.source.status, 'recorded');
    assert.equal(readiness.experience.status, 'no-exact-flow-receipt');
    for (const axis of ['rights', 'privacy', 'professional', 'release']) assert.equal(readiness[axis].status, 'pending');
  }

  assert.equal(artifact.manifest.files.some(file => /registry|(^|\/)admin\.html|(^|\/)docs\//u.test(file.path)), false);
});

const broken = [
  ['duplicate test ID', /manifest catalog: duplicate ID/u, ({ manifest }) => manifest.testIds.push(manifest.testIds[0])],
  ['duplicate registration ID', /registered entries: duplicate ID/u, ({ rows }) => rows.push(rows[0])],
  ['wrong route', /missing, wrong or unadmitted route/u,
    ({ manifest }) => { manifest.routes['/candidate/tests/spirit-animal/'] = 'candidate/index.html'; }],
  ['unreviewed route leak', /missing, wrong or unadmitted route/u,
    ({ manifest }) => { manifest.routes['/candidate/research/big-five/'] = 'candidate/index.html'; }],
  ['review status missing', /candidate review required/u, ({ rows }) => { rows[0].status = 'pending'; }],
  ['unsupported formal privacy status', /no formal signoff authority/u, ({ rows }) => { rows[0].approvals.privacy = 'approved'; }],
  ['unsupported formal release permission', /no formal signoff authority/u, ({ rows }) => { rows[0].approvals.rights = 'approved'; }],
  ['missing content version', /wrong version axes/u, ({ files }) => replace(files, 'js/productLogic.js',
    "        content: 'logic-challenge-p03-r03-content-v1',", '')],
  ['different valid WebP at the reviewed path', /emitted asset does not match reviewed provenance/u,
    ({ files, rows }) => files.set(rows[0].cover, files.get(rows[1].cover))],

  ['publication handed through', /cannot authorize public release/u, ({ rows }) => { rows[0].publication = 'approved'; }],
  ['asset rights absent', /missing assets rights review/u, ({ rows }) => { delete rows[0].rights.assets; }],
  ['incorrect cover', /cover disagrees with runtime art/u, ({ rows }) => { rows[0].cover = rows[1].cover; }],
  ['missing resource', /missing resource assets\/p02-r02\/woodland\.webp/u, ({ files, manifest, rows }) => {
    const cover = rows[0].cover;
    files.delete(cover);
    manifest.files = manifest.files.filter(file => file.path !== cover);
  }],
  ['incorrect format', /invalid WebP resource/u, ({ files, rows }) => files.set(rows[0].cover, Buffer.from('not an image'))],
  ['invalid recommendation', /invalid recommendation unavailable-test/u, ({ files }) => replace(files,
    'js/productCatalogDiscovery.js', "'happiness-source', 'twilight-station-story'", "'happiness-source', 'unavailable-test'")],
  ['duplicate theme', /duplicate theme assignment/u, ({ files }) => replace(files, 'js/productCatalogDiscovery.js',
    "tests: ['communication-style'", "tests: ['spirit-animal', 'communication-style'")],
  ['versions crossed', /scoring version looks like report/u, ({ files }) => replace(files,
    'js/productLogic.js', "scoring: 'logic-challenge-p03-r03-scoring-v1'", "scoring: 'wrong-report-v2'")],
  ['wrong engine', /wrong scoring mode/u, ({ files }) => replace(files, 'js/productLogic.js', "mode: 'correctness'", "mode: 'weighted'")],
  ['wrong weighted key', /invalid weight for unavailable-result/u, ({ files }) => replace(files,
    'js/productTwilightStoryContent.js', '{ sound: 1 }', "{ 'unavailable-result': 1 }")],
  ['wrong storage scope', /storage policy differs from registered scope/u, ({ rows }) => {
    rows.find(row => row.id === 'relationship-plans').privacy = 'opt-in-draft-and-summary';
  }],
];

for (const [title, expected, change] of broken) {
  test(`registry rejects ${title}`, async () => {
    const data = fixture();
    change(data);
    await assert.rejects(validateArtifactRegistry(data.manifest, data.files, { registrations: data.rows }), expected);
  });
}

const v31Directory = process.env.MQ_REGISTRY_V31_ARTIFACT;
if (v31Directory) {
  test('V3.1 registry reads the new real branches, observation key and seeded memory policy', async () => {
    const { manifest, files } = await verifyInternalCandidate(v31Directory, { profile: 'v31' });
    const report = await validateArtifactRegistry(manifest, files);
    assert.deepEqual([manifest.testIds.length, manifest.relatedPracticeIds.length], [12, 1]);
    const find = id => report.entries.find(row => row.id === id);
    assert.deepEqual(find('tide-letter-story').items, {
      unit: 'scenes', count: 3, ids: ['TL-S01', 'TL-S02', 'TL-S03'], endings: ['TL-E01', 'TL-E02', 'TL-E03', 'TL-E04'],
    });
    assert.deepEqual(find('tide-letter-story').recommendations, ['twilight-station-story']);
    assert.equal(find('tide-letter-story').scoring, 'branch-routing');
    assert.deepEqual([find('observation-challenge').scoring, find('observation-challenge').items.count], ['correctness', 4]);
    assert.equal(find('sequence-memory').generation.groupLimit, 12);
    assert.equal(find('sequence-memory').generation.sample.items.count, 5);
    assert.equal(find('sequence-memory').generation.versions.scoring, find('sequence-memory').versions.scoring);
  });

  test('a new V3.1 build does not inherit receipts from the archived V3.1 run', async () => {
    const { manifest, files } = await verifyInternalCandidate(v31Directory, { profile: 'v31' });
    const report = await validateArtifactRegistry(manifest, files);
    assert.notEqual(report.artifact.manifestSha256, '649bbd25b64cf65968a901704e6f85c3524cfd25391883b2997d7d35dd009035');
    for (const { readiness } of report.entries) {
      assert.equal(readiness.engineering.status, 'artifact-integrity-verified');
      assert.equal(readiness.experience.status, 'no-exact-flow-receipt');
      assert.equal(readiness.privacy.behavior, 'no-exact-storage-receipt');
      assert.equal(readiness.privacy.status, 'pending');
    }
    const { entries } = await validateArtifactRegistry({ ...manifest, baseFiveManifestSha256: '0'.repeat(64) }, files);
    assert.ok(entries.every(({ readiness }) => readiness.experience.status === 'no-exact-flow-receipt'));
  });

  test('V3.1 registry rejects branch, visual key and generated scorer changes', async () => {
    const { manifest, files } = await verifyInternalCandidate(v31Directory, { profile: 'v31' });

    assert.ok(!manifest.files.some(({path}) => /(^|\/)(?:admin\.html|content-registry|docs\/)/u.test(path)));

    const invalidBranch = new Map(files);
    replace(invalidBranch, 'js/productTideStoryContent.js', "next: 'TL-E01'", "next: 'TL-S01'");
    await assert.rejects(validateArtifactRegistry(manifest, invalidBranch), /cycle at TL-S01/u);
    const invalidObservation = new Map(files);
    replace(invalidObservation, 'js/productObservationContent.js', "round('OBS-01', 'B'", "round('OBS-01', 'C'");
    await assert.rejects(validateArtifactRegistry(manifest, invalidObservation), /OBS-01: observation answer disagrees/u);
    const invalidPolicy = new Map(files);
    replace(invalidPolicy, 'js/productMemoryContinuation.js', 'scoring: memoryTest.versions.scoring', "scoring: 'different-scoring-v1'");
    await assert.rejects(validateArtifactRegistry(manifest, invalidPolicy), /generated practice changes the scorer/u);
  });
}

// This exact manifest is the archived V3.1 input, independent of today's UI
// and shared modules. No historical product code runs in this evidence test.
test('only archived bytes match V3.1 receipts and a storage contradiction still fails', async () => {
  const manifest = JSON.parse(await readFile(new URL('./fixtures/v31-649bbd25-manifest.json', import.meta.url)));
  const realRoot = fileURLToPath(new URL('../../', import.meta.url));
  const context = await artifactReadiness('v31', manifest, realRoot);
  assert.equal(context.artifact.manifestSha256, '649bbd25b64cf65968a901704e6f85c3524cfd25391883b2997d7d35dd009035');
  const evidence = (ctx, id = 'tide-letter-story') =>
    contentReadiness(registry.find(row => row.id === id), {}, [], new Map(), ctx);
  const exact = await evidence(context);
  assert.equal(exact.engineering.status, 'exact-suite-verified');
  assert.equal(exact.experience.status, 'exact-internal-flow-observed');
  assert.equal(exact.privacy.behavior, 'exact-session-only-observed');
  assert.equal(exact.privacy.status, 'pending');
  assert.equal((await evidence(context, 'happiness-source')).experience.status, 'no-exact-flow-receipt');

  const changed = await artifactReadiness('v31', { ...manifest, baseFiveManifestSha256: '0'.repeat(64) }, realRoot);
  assert.equal((await evidence(changed)).engineering.status, 'artifact-integrity-verified');
  assert.equal((await evidence(changed)).experience.status, 'no-exact-flow-receipt');
  const successor = await artifactReadiness('v32', { ...manifest, profile: 'mindquiz-internal-v32-v1' }, realRoot);
  assert.equal(successor.artifact.verification, 'artifact-integrity-verified');
  assert.equal(successor.verifiedSuites, undefined);
  assert.notEqual(successor.artifact.manifestSha256, context.artifact.manifestSha256);

  const sourceRoot = join(work, 'altered-evidence');
  for (const { path } of exact.experience.evidence) {
    const target = join(sourceRoot, path);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(join(realRoot, path), target);
  }
  const failedReceipt = join(sourceRoot, 'docs/evidence/v31/final/product-tide-story-browser-chromium.jsonl');
  const original = await readFile(failedReceipt, 'utf8');
  assert.ok(original.includes('"writes":0'));
  await writeFile(failedReceipt, original.replace('"writes":0', '"writes":1'));
  await assert.rejects(evidence(await artifactReadiness('v31', manifest, sourceRoot)),
    /browser writes contradict session-only policy/u);
});
