import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, realpath, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { normalizeCandidatePublicOrigin } from '../../js/productRoutes.js';
import { candidateManifestFile } from '../build-candidate.mjs';

const checkoutRoot = fileURLToPath(new URL('../../', import.meta.url));
const run = promisify(execFile);
const lockPath = 'scripts/candidate-build/package-lock.json';
const buildPath = 'scripts/build-candidate.mjs';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

async function git(checkout, ...args) {
  const { stdout } = await run('git', ['--no-replace-objects', '-C', checkout, ...args]);
  return stdout.trim();
}

async function installedPackages(source, lockBytes) {
  const lock = JSON.parse(lockBytes);
  const buildDirectory = dirname(join(source, lockPath));
  const packages = [];
  for (const [path, expected] of Object.entries(lock.packages).filter(([path]) => path).sort(([a], [b]) => a.localeCompare(b))) {
    const actual = JSON.parse(await readFile(join(buildDirectory, path, 'package.json')));
    if (actual.version !== expected.version) throw new Error(`Installed version disagrees with the build lock: ${path}`);
    packages.push({ path, version: actual.version, integrity: expected.integrity });
  }
  return packages;
}

async function checkBytes(actual, reference, manifest) {
  const paths = [candidateManifestFile, ...manifest.files.map(({ path }) => path)];
  const differences = [];
  for (const path of paths) {
    const [actualBytes, expectedBytes] = await Promise.all([readFile(join(actual, path)), readFile(join(reference, path))]);
    if (!actualBytes.equals(expectedBytes)) differences.push(path);
  }
  if (differences.length) throw new Error(`Artifact bytes differ from the trusted commit: ${differences.join(', ')}`);
  return paths.length;
}

export async function verifyCandidateProvenance({ commit, artifact, checkout = checkoutRoot, publicOrigin, npmCache } = {}) {
  if (typeof commit !== 'string' || !/^[0-9a-f]{40}$/.test(commit)) throw new Error('Supply the trusted full 40-character Git commit SHA.');
  if (typeof artifact !== 'string' || !artifact.trim()) throw new Error('Supply the candidate artifact directory.');
  const expectedOrigin = normalizeCandidatePublicOrigin(publicOrigin);
  const root = await realpath(checkout);
  if (await realpath(await git(root, 'rev-parse', '--show-toplevel')) !== root) throw new Error('Supply the root of the trusted Git checkout.');
  const head = await git(root, 'rev-parse', '--verify', 'HEAD^{commit}');
  if (head !== commit) throw new Error(`Trusted commit ${commit} does not match checkout HEAD ${head}.`);
  const tree = await git(root, 'rev-parse', '--verify', `${commit}^{tree}`);
  const dirty = Boolean(await git(root, 'status', '--porcelain=v1', '--untracked-files=normal'));
  const candidate = resolve(artifact);

  const temp = await mkdtemp(join(await realpath(tmpdir()), 'mindquiz-provenance-'));
  try {
    const source = join(temp, 'source');
    const archive = join(temp, 'source.tar');
    const rebuilt = join(temp, 'rebuilt');
    await mkdir(source);
    // Only the five-test builder runs in this second checkout. Keep its
    // inputs from the pinned tree, without unpacking the QA gallery and
    // historic ZIP a second time. Missing dependencies must fail the build.
    await git(root, 'archive', '--format=tar', '--output', archive, commit, '--',
      'assets', 'css', 'js', buildPath, 'scripts/candidate-build');
    const sourceArchiveBytes = (await stat(archive)).size;
    await run('tar', ['-xf', archive, '-C', source]);

    const lockBytes = await readFile(join(source, lockPath));
    const env = { ...process.env, PATH: [dirname(process.execPath), process.env.PATH].filter(Boolean).join(delimiter) };
    delete env.MQ_CANDIDATE_PUBLIC_ORIGIN;
    if (expectedOrigin) env.MQ_CANDIDATE_PUBLIC_ORIGIN = expectedOrigin;
    const options = { cwd: source, env };
    const npm = process.platform === 'win32'
      ? args => run(process.execPath, [join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'), ...args], options)
      : args => run('npm', args, options);
    const { stdout: npmVersion } = await npm(['--version']);
    await npm(['ci', '--prefix', dirname(lockPath), '--cache', npmCache ? resolve(npmCache) : join(temp, 'npm-cache'),
      '--include=dev', '--ignore-scripts', '--no-audit', '--no-fund']);
    const packages = await installedPackages(source, lockBytes);

    try {
      // Use the verifier shipped with the expected source, including its template and scope checks.
      await run(process.execPath, [buildPath, '--verify', candidate], options);
    } catch (error) {
      throw new Error(`Artifact validation failed: ${error.stderr?.trim() || error.message}`, { cause: error });
    }
    const { stdout } = await run(process.execPath, [buildPath, rebuilt], options);
    const manifest = JSON.parse(stdout);
    if ((manifest.publicOrigin ?? null) !== expectedOrigin) {
      throw new Error('The trusted builder did not produce the independently requested public origin.');
    }
    const comparedFiles = await checkBytes(candidate, rebuilt, manifest);

    return {
      version: 1,
      source: { commit, tree, checkoutDirty: dirty },
      build: { node: process.version, npm: npmVersion.trim(), publicOrigin: expectedOrigin,
        sourceArchiveBytes, lockPath, lockSha256: sha256(lockBytes), packages },
      artifact: { comparedFiles, manifestSha256: sha256(await readFile(join(rebuilt, candidateManifestFile))) },
    };
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [commit, artifact, checkout, ...extra] = process.argv.slice(2);
    if (!commit || !artifact || extra.length) throw new Error('Usage: node scripts/provenance/candidate.mjs <trusted-full-commit> <artifact-directory> [checkout-root]');
    const receipt = await verifyCandidateProvenance({ commit, artifact, checkout,
      publicOrigin: process.env.MQ_CANDIDATE_PUBLIC_ORIGIN || undefined });
    console.log(JSON.stringify(receipt, null, 2));
  } catch (error) {
    console.error(`Candidate provenance: ${error.message}`);
    process.exitCode = 1;
  }
}
