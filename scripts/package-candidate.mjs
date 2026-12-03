import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { buildCandidate, candidateManifestFile } from './build-candidate.mjs';
import { buildInternalCandidate, internalManifestFile, verifyInternalCandidate } from './build-internal-candidate.mjs';
import { verifyCandidateProvenance } from './provenance/candidate.mjs';

const checkout = fileURLToPath(new URL('../', import.meta.url));
const toolkit = fileURLToPath(new URL('./candidate-delivery/', import.meta.url));
const run = promisify(execFile);
const profiles = new Set(['five', 'six', 'seven', 'extension', 'v3', 'v31', 'v32']);
const windowsProfiles = new Set(['v31', 'v32']);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

async function requireCleanCheckout(commit) {
  const git = async (...args) => (await run('git', ['--no-replace-objects', '-C', checkout, ...args])).stdout.trim();
  assert.equal(await git('rev-parse', '--verify', 'HEAD^{commit}'), commit, 'Trusted commit must match checkout HEAD.');
  assert.equal(await git('status', '--porcelain=v1', '--untracked-files=normal'), '', 'Use a clean checkout of the named source commit.');
}

function readme(profile, count, commit) {
  const windows = windowsProfiles.has(profile) ? '\n   Windows 解压全部文件后可双击 Open-MindQuiz.cmd。\n   若系统策略限制批处理，在同一目录打开终端并运行 node start.mjs。' : '';
  return `MindQuiz 心测 · 本机体验
范围 ${profile} · ${count} 项 · ${commit.slice(0, 12)}

1. 解压前核对 ZIP 的 SHA-256，与交接人另行提供的摘要核对。
   Windows PowerShell 可用 Get-FileHash .\\文件名.zip -Algorithm SHA256。
   macOS 可用 shasum -a 256 文件名.zip，Linux 可用 sha256sum 文件名.zip。
2. 解压 ZIP。在解包后的目录打开终端，安装 Node.js 22 后运行 node start.mjs。${windows}
3. 打开终端显示的本机地址。结束体验时按 Ctrl+C。
   如只检查文件，可运行 node start.mjs --check。

内容供经授权的本机体验。按交接范围保管 ZIP 和解包目录。
`;
}

export async function packageCandidate({ profile, commit, destination } = {}) {
  if (!profiles.has(profile) || !/^[0-9a-f]{40}$/.test(commit ?? '') || typeof destination !== 'string' || !destination.trim()) {
    throw new Error('Usage: node scripts/package-candidate.mjs <five|six|seven|extension|v3|v31|v32> <trusted-full-commit> <new-output-directory>');
  }
  const target = resolve(destination);
  const source = await realpath(checkout);
  assert.equal(await realpath(dirname(target)), dirname(target), 'Use a real, existing output parent.');
  assert.ok(target !== source && !target.startsWith(source + sep), 'Use a new output directory outside the checkout.');
  await requireCleanCheckout(commit);

  const scratch = await mkdtemp(join(await realpath(tmpdir()), 'mindquiz-delivery-'));
  try {
    const bundle = join(scratch, 'bundle');
    await mkdir(bundle);
    const artifact = join(bundle, 'artifact');
    const base = profile === 'five' ? artifact : join(scratch, 'five');
    const baseManifest = await buildCandidate(base, { publicOrigin: null });
    const baseProvenance = await verifyCandidateProvenance({ commit, artifact: base, checkout: source });
    assert.equal(baseProvenance.source.checkoutDirty, false);

    let manifest = baseManifest;
    let manifestFile = candidateManifestFile;
    if (profile !== 'five') {
      await buildInternalCandidate(artifact, { baseArtifact: base, profile });
      ({ manifest } = await verifyInternalCandidate(artifact, { profile }));
      manifestFile = internalManifestFile;
    }
    const manifestSha256 = sha256(await readFile(join(artifact, manifestFile)));
    const expected = { profile, manifestProfile: manifest.profile ?? null, manifestFile, manifestSha256 };
    const receipt = {
      ...expected,
      source: baseProvenance.source,
      build: baseProvenance.build,
      baseFiveManifestSha256: baseProvenance.artifact.manifestSha256,
      testIds: manifest.testIds,
      staticFileCount: manifest.files.length + 1,
    };
    const start = await readFile(join(toolkit, 'start.mjs'), 'utf8');
    const marker = 'const expected = null;';
    assert.equal(start.split(marker).length, 2);
    await writeFile(join(bundle, 'start.mjs'), start.replace(marker, () => `const expected = ${JSON.stringify(expected)};`));
    await copyFile(join(toolkit, 'loopback.mjs'), join(bundle, 'loopback.mjs'));
    await writeFile(join(bundle, 'README.txt'), readme(profile, manifest.testIds.length, commit));
    await writeFile(join(bundle, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
    const launchers = [];
    if (windowsProfiles.has(profile)) {
      const launcher = 'Open-MindQuiz.cmd';
      const source = await readFile(join(toolkit, launcher), 'ascii');
      await writeFile(join(bundle, launcher), source.replace(/\r?\n/g, '\r\n'), 'ascii');
      launchers.push(launcher);
    }

    await requireCleanCheckout(commit);
    const filename = `mindquiz-${profile}-${commit.slice(0, 12)}.zip`;
    const zip = join(scratch, filename);
    const archiveFiles = ['README.txt', 'start.mjs', 'loopback.mjs', 'receipt.json', ...launchers,
      'artifact/' + manifestFile, ...manifest.files.map(({ path }) => 'artifact/' + path)];
    if (process.platform === 'win32') {
      const tar = join(process.env.SystemRoot, 'System32', 'tar.exe');
      await run(tar, ['-a', '-c', '-f', zip, ...archiveFiles], { cwd: bundle });
    } else {
      await run('zip', ['-q', '-X', '-D', zip, ...archiveFiles], { cwd: bundle });
    }
    const archiveBytes = await readFile(zip);
    const checksum = sha256(archiveBytes);
    await mkdir(target, { mode: 0o700 });
    try {
      const privateFile = { flag: 'wx', mode: 0o600 };
      await writeFile(join(target, filename), archiveBytes, privateFile);
      await writeFile(join(target, filename + '.sha256'), checksum + '  ' + filename + '\n', privateFile);
    } catch (error) {
      await rm(target, { recursive: true, force: true });
      throw error;
    }
    return { archive: join(target, filename), zipSha256: checksum, ...receipt };
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [profile, commit, destination, ...extra] = process.argv.slice(2);
    if (extra.length) throw new Error('Supply only the profile, trusted commit and output directory.');
    console.log(JSON.stringify(await packageCandidate({ profile, commit, destination }), null, 2));
  } catch (error) {
    console.error('MindQuiz 体验包', error.message);
    process.exitCode = 1;
  }
}
