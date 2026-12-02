import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFile, copyFile, lstat, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { buildCandidate, candidateManifestFile, verifyCandidateArtifact } from '../../scripts/build-candidate.mjs';
import { sourceFiles } from '../../scripts/candidate-build/policy.mjs';

const repository = fileURLToPath(new URL('../../', import.meta.url));
const command = join(repository, 'scripts/build-candidate.mjs');
const enrolledIds = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
const paths = {
  '/': 'index.html',
  '/candidate/': 'candidate/index.html',
  ...Object.fromEntries(enrolledIds.map(id => [`/candidate/tests/${id}/`, `candidate/tests/${id}/index.html`])),
};

async function workspace(t) {
  const dir = await mkdtemp(join(tmpdir(), 'mindquiz-candidate-build-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

async function sourceCopy(dir) {
  const source = join(dir, 'source');
  for (const file of [...sourceFiles, 'js/main.js', 'js/data.js', 'js/productScale.js']) {
    const target = join(source, file);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(join(repository, file), target);
  }
  return source;
}

test('emits a deterministic standalone artifact from the current source at different paths', async t => {
  const parent = await workspace(t);
  const alpha = join(parent, 'alpha');
  const beta = join(parent, 'beta');
  const built = await buildCandidate(alpha);
  const cli = spawnSync(process.execPath, [command, beta], { cwd: parent, encoding: 'utf8' });
  assert.equal(cli.status, 0, cli.stderr);
  assert.deepEqual(JSON.parse(cli.stdout), built);
  assert.deepEqual(await verifyCandidateArtifact(alpha), built);
  assert.deepEqual(await verifyCandidateArtifact(beta), built);
  assert.deepEqual(built.testIds, enrolledIds);
  assert.deepEqual(built.routes, paths);
  assert.deepEqual(built.imports[built.entry], ['js/candidate-entry.js']);
  assert.equal(Object.keys(built.imports).length, 17);
  assert.equal(built.files.length, 45);
  assert.deepEqual(built.files.filter(({ path }) => path.endsWith('.html')).map(({ path }) => path).sort(), Object.values(paths).sort());
  assert.ok(!built.files.some(({ path }) => /^(?:docs|tests|server)\/|(?:data|main|admin|recharge|productScale)\.(?:js|html)$/.test(path)));
  assert.deepEqual(await readFile(join(alpha, candidateManifestFile)), await readFile(join(beta, candidateManifestFile)));
  for (const { path, sha256 } of built.files) {
    const bytes = await readFile(join(alpha, path));
    assert.deepEqual(bytes, await readFile(join(beta, path)), path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, path);
  }
  assert.deepEqual(await readFile(join(alpha, 'js/quizAttemptLifecycle.js')), await readFile(join(repository, 'js/quizAttemptLifecycle.js')));
  assert.deepEqual(await readFile(join(alpha, 'js/productReportPresentation.js')), await readFile(join(repository, 'js/productReportPresentation.js')));
});

test('binds the optional HTTPS invitation origin to the explicitly expected artifact configuration', async t => {
  const dir = await workspace(t);
  const output = join(dir, 'public-fixture');
  const publicOrigin = 'https://mindquiz.example';
  const manifest = await buildCandidate(output, { publicOrigin: 'HTTPS://MindQuiz.EXAMPLE/' });
  assert.equal(manifest.publicOrigin, publicOrigin);
  for (const path of Object.values(manifest.routes)) {
    const html = await readFile(join(output, path), 'utf8');
    assert.match(html, /name="mindquiz-candidate-public-origin" content="https:\/\/mindquiz\.example"/);
  }
  await assert.rejects(verifyCandidateArtifact(output), /expected public origin/);
  await assert.rejects(verifyCandidateArtifact(output, { publicOrigin: 'https://other.example' }), /expected public origin/);
  assert.deepEqual(await verifyCandidateArtifact(output, { publicOrigin }), manifest);

  const excluded = ['http://mindquiz.example', 'https://localhost', 'https://app.localhost', 'https://127.0.0.1',
    'https://[::1]', 'https://app.local', 'https://app.internal', 'https://10.0.0.10',
    'https://mindquiz.example:443', 'https://mindquiz.example/candidate/', 'https://mindquiz.example/?answer=1',
    'https://mindquiz.example/#result', 'https://user@mindquiz.example', 'https://mindquiz.example\\evil.example',
    ' https://mindquiz.example', 'https://mindquiz.example\n', 'https://bad_label.example'];
  for (const invalid of excluded) {
    await assert.rejects(buildCandidate(join(dir, 'rejected'), { publicOrigin: invalid }), /bare HTTPS domain/, invalid);
  }
  await assert.rejects(lstat(join(dir, 'rejected')), { code: 'ENOENT' });
});

test('refuses static and dynamic dependencies outside the candidate closure', async t => {
  for (const [name, statement, rejection] of [
    ['static import', "import './data.js';", /Forbidden candidate dependency.*\.\/data\.js/],
    ['static re-export', "export * from './data.js';", /Forbidden candidate dependency.*\.\/data\.js/],
    ['dynamic import', "void import('./productScale.js');", /Unexpected dynamic dependency in js\/productView\.js/],
    ['remote operation', "void fetch('/candidate/');", /Unexpected remote operation in js\/productView\.js/],
  ]) {
    await t.test(name, async testContext => {
      const dir = await workspace(testContext);
      const source = await sourceCopy(dir);
      const output = join(dir, 'artifact');
      await appendFile(join(source, 'js/productView.js'), `\n${statement}\n`);
      await assert.rejects(buildCandidate(output, { source }), rejection);
      await assert.rejects(lstat(output), { code: 'ENOENT' });
    });
  }
});

test('fails closed on unexpected content, missing source, projection drift and undeclared resources', async t => {
  const dir = await workspace(t);
  const source = await sourceCopy(dir);
  const output = join(dir, 'artifact');
  const catalog = join(source, 'js/productContent.js');
  const main = join(source, 'js/main.js');
  const css = join(source, 'css/product-candidate.css');
  const art = join(source, 'js/productArt.js');
  const asset = join(source, 'assets/p02-r02/woodland.webp');
  const original = await readFile(catalog, 'utf8');
  const originalMain = await readFile(main, 'utf8');

  await writeFile(catalog, original.replace('const candidateTests = {', "const candidateTests = { 'unreviewed-test': spiritAnimal,"));
  await assert.rejects(buildCandidate(output, { source }), /Unexpected candidate test IDs/);
  await writeFile(catalog, original);
  await writeFile(main, originalMain.replace('const engine =', 'const renamedEngine ='));
  await assert.rejects(buildCandidate(output, { source }), /Expected one candidate projection source node: engine/);
  await writeFile(main, originalMain);
  await appendFile(css, '\n@import "https://example.invalid/style.css";\n');
  await assert.rejects(buildCandidate(output, { source }), /Undeclared stylesheet resource/);
  await copyFile(join(repository, 'css/product-candidate.css'), css);
  const originalArt = await readFile(art, 'utf8');
  await writeFile(art, originalArt.replace("file: 'woodland'", "file: 'unreviewed'"));
  await assert.rejects(buildCandidate(output, { source }), /artwork references do not match/);
  await writeFile(art, originalArt);
  await rm(asset);
  await assert.rejects(buildCandidate(output, { source }), { code: 'ENOENT' });
  assert.equal((await lstat(source)).isDirectory(), true);
  await assert.rejects(lstat(output), { code: 'ENOENT' });
});

test('verification rejects added files, forged route mappings and modified bytes', async t => {
  const dir = await workspace(t);
  const output = join(dir, 'artifact');
  const manifest = await buildCandidate(output);
  const manifestPath = join(output, candidateManifestFile);
  const original = await readFile(manifestPath);
  const extra = join(output, 'internal-evidence.txt');
  await writeFile(extra, 'Test-only marker');
  await assert.rejects(verifyCandidateArtifact(output), /missing or unexpected files/);
  await rm(extra);

  manifest.routes['/candidate/tests/spirit-animal/'] = '../index.html';
  await writeFile(manifestPath, JSON.stringify(manifest));
  await assert.rejects(verifyCandidateArtifact(output), /manifest disagrees/);
  await writeFile(manifestPath, original);

  const asset = join(output, 'assets/p02-r03/brand-favicon.svg');
  await appendFile(asset, '\n<!-- Different bytes -->\n');
  await assert.rejects(verifyCandidateArtifact(output), /manifest disagrees/);
  await copyFile(join(repository, 'assets/p02-r03/brand-favicon.svg'), asset);
  await verifyCandidateArtifact(output);
});

test('checks released IDs and artwork as used by the copied runtime', async t => {
  const parent = await workspace(t);
  const source = await sourceCopy(parent);
  const artifact = join(parent, 'artifact');
  const rejected = join(parent, 'rejected');
  await buildCandidate(artifact, { source });

  function replaceText(before, after) {
    return original => {
      const sourceText = original.toString('utf8');
      assert.equal(sourceText.split(before).length, 2);
      return Buffer.from(sourceText.replace(before, after));
    };
  }

  const definitions = /Candidate definition ID disagrees with registry entry/;
  const artwork = /Candidate artwork references do not match the released assets/;
  const cases = [
    ['base definition ID', 'js/productContent.js', replaceText("id: 'spirit-animal',", "id: 'spirit-animall',"), definitions],
    ['imported definition ID', 'js/productSocialContent.js', replaceText("id: 'ei-person',", "id: 'ei-personn',"), definitions],
    ['default artwork series', 'js/productArt.js', replaceText("series = 'p02-r02'", "series = 'p02-r03'"), artwork],
    ['portrait artwork series', 'js/productArt.js', replaceText("artUrl(key, 'p02-r03')", "artUrl(key, 'p02-r02')"), artwork],
    ['truncated WebP', 'assets/p02-r02/woodland.webp', original => original.subarray(0, 12), /Incomplete WebP container/],
  ];
  for (const [name, path, change, diagnostic] of cases) {
    await t.test(name, async () => {
      const sourceFile = join(source, path);
      const artifactFile = join(artifact, path);
      const original = await readFile(sourceFile);
      const modified = change(original);
      try {
        await writeFile(sourceFile, modified);
        await assert.rejects(buildCandidate(rejected, { source }), diagnostic);
        await assert.rejects(lstat(rejected), { code: 'ENOENT' });

        await writeFile(artifactFile, modified);
        await assert.rejects(verifyCandidateArtifact(artifact), diagnostic);
      } finally {
        await writeFile(sourceFile, original);
        await writeFile(artifactFile, original);
      }
    });
  }
  await verifyCandidateArtifact(artifact);
});

test('leaves existing destinations intact and refuses inventory symlinks', async t => {
  const dir = await workspace(t);
  const output = join(dir, 'artifact');
  await mkdir(output);
  const marker = join(output, 'marker');
  await writeFile(marker, 'untouched');
  await assert.rejects(buildCandidate(output), { code: 'EEXIST' });
  assert.equal(await readFile(marker, 'utf8'), 'untouched');

  const staged = join(dir, 'staged');
  await buildCandidate(staged);
  const path = join(staged, 'js/quizModal.js');
  await rm(path);
  await symlink(join(repository, 'js/quizModal.js'), path);
  await assert.rejects(verifyCandidateArtifact(staged), /Unexpected candidate artifact entry: js\/quizModal\.js/);
});

test('reports CLI usage and verification failures with a nonzero status', async t => {
  const dir = await workspace(t);
  for (const [args, diagnostic] of [
    [[], /Usage:/],
    [['--verify', join(dir, 'unknown')], /ENOENT/],
    [[join(dir, 'artifact'), '--typo'], /Usage:/],
  ]) {
    const processResult = spawnSync(process.execPath, [command, ...args], { cwd: dir, encoding: 'utf8' });
    assert.equal(processResult.status, 1);
    assert.match(processResult.stderr, diagnostic);
  }
});
