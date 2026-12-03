import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const hashPattern = /^[0-9a-f]{64}$/u;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = (path, bytes) => ({ path, bytes: bytes.length, sha256: sha256(bytes) });
const scopes = {
  weighted: 'entertainment-or-situational-reflection', branching: 'interactive-fiction',
  correctness: 'untimed-practice', observation: 'untimed-visual-practice', memory: 'untimed-recall-practice',
  recall: 'voluntary-study-practice', unscored: 'situational-reflection',
};
const archive = {
  v3: 'docs/evidence/v31/final', v31: 'docs/evidence/v31/final', v32: 'docs/evidence/v32/final',
};
const flowReceipts = {
  'tide-letter-story': { test: 'product-tide-story-browser', scope: 'four-fiction-endings-and-explicit-invitation',
    covers: row => row.playedEndings?.length === 4 && row.exitCleared === true && row.sameInvitation === true, writes: 'writes' },
  'sequence-memory': { test: 'product-memory-continuation-browser', scope: 'generated-memory-continuation',
    covers: row => row.check === 'generated continuation' && row.exitBackAndReloadCleared === true, writes: 'storageWrites' },
  'observation-challenge': { test: 'product-observation-browser', scope: 'four-observation-rounds',
    covers: row => row.result === 'pass' && row.changedPositions?.length === 4 && row.resumed === false, writes: 'answerStorageWrites' },
};
const tideExperience = {
  test: 'product-story-experience-browser', scope: 'four-fiction-endings-revisions-and-explicit-invitation', writes: 'writes',
  covers: row => new Set(row.complete?.map(item => item.ending)).size === 4 &&
    row.complete.every(item => item.changedMethod !== item.ending && item.changedLocation !== item.ending) &&
    row.exitCleared === true && row.sameGenericPng === true,
};
const browsers = ['chromium', 'webkit'];

async function evidenceFile(sourceRoot, path, optional = false) {
  assert.ok(/^docs\/(?:[\w-]+\/)*[\w.-]+$/u.test(path ?? ''), 'Invalid evidence path');
  try {
    const bytes = await readFile(resolve(sourceRoot, path));
    assert.ok(bytes.length > 0, `Empty evidence ${path}`);
    return { bytes, evidence: proof(path, bytes) };
  } catch (error) {
    if (optional && error.code === 'ENOENT') return null;
    throw error;
  }
}

// The archive can attach successful processes only to the exact artifact digest
// and source commit it recorded. A new profile/build gets no inherited pass.
export async function artifactReadiness(profile, manifest, sourceRoot) {
  const artifact = { profileId: manifest.profile, manifestSha256: sha256(JSON.stringify(manifest, null, 2) + '\n'),
    verification: 'artifact-integrity-verified' };
  const directory = archive[profile];
  if (!directory) return { artifact, sourceRoot };
  const definitions = await evidenceFile(sourceRoot, `${directory}/profiles.json`, true);
  if (!definitions) return { artifact, sourceRoot };
  const recorded = JSON.parse(definitions.bytes);
  const version = recorded.profiles?.find(row => row.name === profile && row.id === manifest.profile);
  if (version?.manifest_sha256 !== artifact.manifestSha256) return { artifact, sourceRoot };
  const run = await evidenceFile(sourceRoot, `${directory}/processes.json`, true);
  if (!run) return { artifact, sourceRoot };
  const { source_commit: commit, processes } = JSON.parse(run.bytes);
  if (!/^[0-9a-f]{40}$/u.test(commit ?? '') || commit !== recorded.commit || processes?.[`${profile}-verify`]?.exit !== 0) {
    return { artifact, sourceRoot };
  }
  // This is suite- and artifact-level evidence, separate from topic-level experience.
  const verifiedSuites = ['content', 'boundary'].filter(name => {
    const row = processes[name];
    return row?.exit === 0 && row.node_test_cases > 0 && row.node_test_cases === row.node_test_passes;
  });
  return { artifact, sourceRoot, profile, directory, processes, verifiedSuites, commit, evidence: [definitions.evidence, run.evidence] };
}

export function verifyFileIntegrity(manifest, files) {
  for (const { path, bytes, sha256: expected } of manifest.files) {
    const actual = files.get(path);
    assert.ok(actual?.length === bytes && hashPattern.test(expected) && sha256(actual) === expected,
      `Artifact checksum differs for ${path}`);
  }
}

function assetFingerprints(node, found) {
  if (!node || typeof node !== 'object') return;
  if (!Array.isArray(node)) {
    const path = node.path ?? node.asset;
    const sha = node.sha256 ?? node.derivative?.sha256;
    if (typeof path === 'string' && path.startsWith('assets/') && hashPattern.test(sha ?? '')) {
      assert.ok(!found.has(path) || found.get(path) === sha, `Conflicting recorded asset digests for ${path}`);
      found.set(path, sha);
    }
  }
  for (const value of Object.values(node)) assetFingerprints(value, found);
}

export async function sourceReadiness(record, assets, files, sourceRoot) {
  const { id } = record;
  assert.ok(['inherited-and-reviewed-candidate', 'mindquiz-original'].includes(record.sourceOrigin), `${id}: missing content source origin`);
  const docs = {};
  const fingerprints = new Map(Object.entries(record.assetDigests ?? {}));
  for (const kind of ['content', ...(assets.length ? ['assets'] : [])]) {
    const recordProof = record.rights?.[kind];
    assert.equal(recordProof?.status, 'internal-review-recorded', `${id}: missing ${kind} rights review`);
    const references = Array.isArray(recordProof.evidence) ? recordProof.evidence : [recordProof.evidence];
    assert.ok(references.length, `${id}: missing ${kind} rights evidence`);
    docs[kind] = [];
    for (const reference of references) {
      const evidence = await evidenceFile(sourceRoot, reference);
      docs[kind].push(evidence.evidence);
      if (kind === 'assets' && reference.endsWith('.json')) assetFingerprints(JSON.parse(evidence.bytes), fingerprints);
    }
  }
  const emittedAssets = assets.map(path => {
    const actual = proof(path, files.get(path));
    const expected = fingerprints.get(path);
    assert.ok(hashPattern.test(expected ?? ''), `${id}: no recorded digest for ${path}`);
    assert.equal(actual.sha256, expected, `${id}: emitted asset does not match reviewed provenance for ${path}`);
    return actual;
  });
  return { status: 'recorded', origin: record.sourceOrigin, scope: 'internal-candidate-only',
    contentEvidence: docs.content, assetEvidence: docs.assets ?? [], emittedAssets };
}

async function archiveExperience(record, context) {
  const rule = record.id === 'tide-letter-story' && context.profile === 'v32' ? tideExperience : flowReceipts[record.id];
  if (!rule || !context.directory || context.artifact.profileId === 'mindquiz-internal-v3-v1') return null;
  const paths = browsers.map(engine => `${rule.test}-${engine}`);
  if (paths.some(path => {
    const process = context.processes[path];
    const exactProfile = process?.profile === context.profile ||
      process?.command?.split(/\s+/u).some(argument => argument.endsWith('/' + context.profile));
    return process?.exit !== 0 || !exactProfile;
  })) return null;
  const evidence = await Promise.all(paths.map(path => evidenceFile(context.sourceRoot, `${context.directory}/${path}.jsonl`, true)));
  if (evidence.some(file => !file)) return null;
  for (const file of evidence) {
    const records = file.bytes.toString('utf8').trim().split('\n').map(line => JSON.parse(line));
    const journeys = records.filter(rule.covers);
    if (!journeys.some(row => row.viewport?.width === 320) || !journeys.some(row => row.viewport?.width >= 1000)) return null;
    assert.equal(record.privacy, 'session-only', `${record.id}: archived storage behavior differs from registry policy`);
    assert.ok(journeys.every(row => row[rule.writes] === 0), `${record.id}: browser writes contradict session-only policy`);
  }
  return { status: 'exact-internal-flow-observed', scope: rule.scope, engines: browsers,
    sourceCommit: context.commit, evidence: [...context.evidence, ...evidence.map(file => file.evidence)] };
}

export async function contentReadiness(record, source, modules, files, context) {
  const experience = await archiveExperience(record, context);
  const exactSuite = context.verifiedSuites?.length === 2;
  const engineering = exactSuite
    ? { status: 'exact-suite-verified', scope: 'profile-and-source', sourceCommit: context.commit,
        suites: context.verifiedSuites, evidence: context.evidence }
    : { status: 'artifact-integrity-verified', scope: 'emitted-files-only', evidence: [] };
  const implementation = [...new Set(modules)].map(path => {
    assert.ok(files.has(path), `${record.id}: unavailable content or report source ${path}`);
    return proof(path, files.get(path));
  });
  return { implementation: { status: 'implemented', files: implementation }, engineering,
    experience: experience ?? { status: 'no-exact-flow-receipt', evidence: [] }, source,
    rights: { status: record.approvals.rights }, professional: { status: record.approvals.professional, scope: scopes[record.mode] },
    privacy: { status: record.approvals.privacy, storage: record.privacy,
      behavior: experience ? 'exact-session-only-observed' : 'no-exact-storage-receipt' },
    release: { status: record.approvals.release } };
}
