import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { dirname, join, posix, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeCandidatePublicOrigin } from '../js/productRoutes.js';
import { projectCandidateEntry } from './candidate-build/project-entry.mjs';

export const candidateManifestFile = 'artifact-manifest.json';
const repository = fileURLToPath(new URL('../', import.meta.url));
const templatesPath = fileURLToPath(new URL('./candidate-build/', import.meta.url));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const hashFormat = /^[0-9a-f]{64}$/;

async function loadPolicy() {
  try {
    return await import('./candidate-build/policy.mjs');
  } catch (error) {
    if (error.code === 'ERR_MODULE_NOT_FOUND' && error.message.includes("'acorn'")) {
      throw new Error('Run npm ci --prefix scripts/candidate-build before building or verifying the candidate artifact.', { cause: error });
    }
    throw error;
  }
}

function requiredPath(value) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('A candidate artifact directory is required.');
  return resolve(value);
}

async function readRegular(root, file) {
  const path = join(root, file);
  if (await realpath(path) !== path || !(await lstat(path)).isFile()) {
    throw new Error(`Expected a regular candidate file: ${file}`);
  }
  return readFile(path);
}

async function readTemplates(policy, publicOrigin) {
  const cache = new Map();
  const files = new Map();
  for (const [path, template] of Object.entries(policy.templates)) {
    if (!cache.has(template)) {
      const source = await readRegular(templatesPath, template);
      if (template === 'shell.html') {
        const originMarker = 'name="mindquiz-candidate-public-origin" content=""';
        const html = source.toString('utf8');
        assert.equal(html.split(originMarker).length, 2, 'Expected one candidate public origin declaration.');
        cache.set(template, Buffer.from(html.replace(originMarker,
          `name="mindquiz-candidate-public-origin" content="${publicOrigin ?? ''}"`)));
      } else {
        cache.set(template, source);
      }
    }
    files.set(path, cache.get(template));
  }
  return files;
}

function makeManifest(policy, files, imports, mainSha256, publicOrigin) {
  return {
    version: 1,
    testIds: [...policy.testIds],
    routes: { ...policy.routes },
    entry: policy.entry,
    publicOrigin,
    imports,
    source: { mainSha256 },
    files: policy.publicFiles.map(path => ({ path, bytes: files.get(path).length, sha256: sha256(files.get(path)) })),
  };
}

export async function buildCandidate(destination, { source = repository, publicOrigin } = {}) {
  const origin = normalizeCandidatePublicOrigin(publicOrigin);
  const target = requiredPath(destination);
  const root = await realpath(source);
  const parent = await realpath(dirname(target));
  if (parent !== dirname(target) || target === root || target.startsWith(root + sep)) {
    throw new Error('Use a new output directory outside the source repository under a real, existing parent directory.');
  }

  const policy = await loadPolicy();
  const files = await readTemplates(policy, origin);
  for (const path of policy.sourceFiles) files.set(path, await readRegular(root, path));
  const main = await readRegular(root, 'js/main.js');
  const projected = projectCandidateEntry(main.toString('utf8'), policy.parseModule);
  files.set(policy.projectedEntry, Buffer.from(projected));
  const imports = policy.inspectPublicFiles(files);
  const manifest = makeManifest(policy, files, imports, sha256(main), origin);

  // Only clean up directories created by this invocation. Existing output always fails.
  await mkdir(target);
  try {
    for (const { path } of manifest.files) {
      const output = join(target, path);
      await mkdir(dirname(output), { recursive: true });
      await writeFile(output, files.get(path), { flag: 'wx' });
    }
    await writeFile(join(target, candidateManifestFile), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
  } catch (error) {
    await rm(target, { recursive: true, force: true });
    throw error;
  }
  return manifest;
}

export async function verifyCandidateArtifact(directory, { publicOrigin } = {}) {
  const origin = normalizeCandidatePublicOrigin(publicOrigin);
  const root = requiredPath(directory);
  if (await realpath(root) !== root || !(await lstat(root)).isDirectory()) {
    throw new Error('Use a real candidate artifact directory.');
  }
  const policy = await loadPolicy();
  const expectedFiles = [...policy.publicFiles, candidateManifestFile].sort();
  const expectedDirs = new Set();
  for (const path of expectedFiles) {
    for (let parent = posix.dirname(path); parent !== '.'; parent = posix.dirname(parent)) expectedDirs.add(parent);
  }

  const actualFiles = [];
  async function list(path = '') {
    for (const entry of await readdir(join(root, path), { withFileTypes: true })) {
      const file = posix.join(path, entry.name);
      if (entry.isDirectory() && expectedDirs.has(file)) await list(file);
      else if (entry.isFile()) actualFiles.push(file);
      else throw new Error(`Unexpected candidate artifact entry: ${file}`);
    }
  }
  await list();
  assert.deepEqual(actualFiles.sort(), expectedFiles, 'Candidate artifact contains missing or unexpected files.');
  const manifest = JSON.parse(await readRegular(root, candidateManifestFile));
  assert.equal(manifest.publicOrigin, origin, 'Candidate artifact does not match the expected public origin.');
  const mainSha256 = manifest?.source?.mainSha256;
  assert.ok(typeof mainSha256 === 'string' && hashFormat.test(mainSha256), 'Invalid candidate source checksum.');

  const files = new Map();
  for (const path of policy.publicFiles) files.set(path, await readRegular(root, path));
  for (const [path, expected] of await readTemplates(policy, origin)) {
    assert.ok(expected.equals(files.get(path)), `Unexpected candidate shell file: ${path}`);
  }
  const imports = policy.inspectPublicFiles(files);
  const expected = makeManifest(policy, files, imports, mainSha256, origin);
  assert.deepEqual(manifest, expected, 'Candidate manifest disagrees with the routes, dependency closure, or on-disk checksums.');
  return expected;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const verify = args[0] === '--verify';
    const destination = args[Number(verify)];
    if (args.length !== 1 + Number(verify) || !destination || destination.startsWith('-')) {
      throw new Error('Usage: node scripts/build-candidate.mjs [--verify] /path/to/candidate-output');
    }
    const configuration = { publicOrigin: process.env.MQ_CANDIDATE_PUBLIC_ORIGIN };
    const manifest = await (verify ? verifyCandidateArtifact(destination, configuration) : buildCandidate(destination, configuration));
    console.log(JSON.stringify(manifest, null, 2));
  } catch (error) {
    console.error(`Candidate artifact: ${error.message}`);
    process.exitCode = 1;
  }
}
