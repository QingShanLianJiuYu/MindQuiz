import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildWorkbenchCandidate, startWorkbenchCandidate, verifyWorkbenchCandidate } from '../../scripts/build-workbench-candidate.mjs';
import { versionDraft } from '../../scripts/content-workbench/contract.js';
import { embed } from '../../scripts/content-workbench/site.mjs';
import { registry } from '../../scripts/content-registry/registrations.mjs';

const repository = fileURLToPath(new URL('../../', import.meta.url));
const base = join(repository, 'scripts/content-workbench');
const cli = join(repository, 'scripts/build-workbench-candidate.mjs');
const input = join(base, 'examples/resume-task.json');
const original = await readFile(input);
const draft = JSON.parse(original);
const register = JSON.parse(await readFile(join(base, 'admissions.json')));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const metadata = 'internal-manifest.json';
const work = await mkdtemp(join(await realpath(tmpdir()), 'mindquiz-standalone-d-'));
test.after(() => rm(work, { recursive: true, force: true }));

async function fresh(name) {
  const target = join(work, name);
  await buildWorkbenchCandidate(input, target);
  return target;
}

test('D is reproducible from an exact reviewed export and never grants formal approval', async () => {
  const target = join(work, '独立 内容');
  const copy = join(work, 'copy.json');
  await copyFile(input, copy);
  const receipt = await buildWorkbenchCandidate(copy, target);
  const { files, manifest, receipt: verified } = await verifyWorkbenchCandidate(target);
  assert.deepEqual(receipt, verified);
  const proof = register.find(row => row.sha256 === sha(original));
  assert.equal(proof.id, draft.id);
  assert.equal(proof.scope, 'internal-only');
  assert.equal(manifest.registration.source.review.sha256, sha(await readFile(join(repository, proof.review))));
  assert.equal(receipt.admission, proof.scope);
  assert.deepEqual(receipt.versions, draft.versions);
  assert.deepEqual(receipt.items.ids, draft.questions.map(item => item.id));
  assert.deepEqual(receipt.testIds, [draft.id]);
  assert.equal(receipt.manifestSha256, sha(await readFile(join(target, metadata))));
  assert.equal(receipt.engineering.fixedVectors, proof.vectors.length);
  assert.ok(receipt.engineering.fixedVectors > 0);
  assert.deepEqual(Object.keys(receipt.engineering.outcomes), Object.keys(draft.results));
  for (const outcome of Object.values(receipt.engineering.outcomes)) assert.equal(outcome.status, 'reachable');
  for (const section of ['rights', 'professional', 'privacy', 'release']) {
    assert.equal(receipt.readiness[section].status, 'pending');
  }
  assert.equal(receipt.readiness.source.status, 'recorded');
  assert.equal(receipt.readiness.privacy.storage, 'session-only');
  assert.equal(manifest.publication, 'pending');
  assert.deepEqual(manifest.recommendations, []);
  assert.deepEqual(manifest.routes, { '/': 'index.html' });
  const ids = new Set([draft.theme, ...Object.values(draft.results).map(item => item.asset)]);
  const art = [...ids].map(id => registry.find(row => row.id === id).cover);
  const whitelist = [
    'index.html', 'assets/p02-r03/brand-favicon.svg', 'css/product-brand.css', 'css/product-candidate.css', ...art,
    'internal/contract.js', 'internal/start.js', 'internal/runtime.js', 'internal/runtime.css',
    ...['tests', 'productView', 'productArt', 'productBrand', 'productContent', 'productReportPresentation',
      'quizModal', 'quizAttemptLifecycle'].map(name => 'js/' + name + '.js'),
  ].sort();
  assert.deepEqual([...files.keys()].sort(), whitelist);
  assert.deepEqual(manifest.files.map(item => item.path).sort(), whitelist);
  assert.deepEqual(Object.keys(manifest.imports).sort(), whitelist.filter(path => path.endsWith('.js')));
  for (const [path, imports] of Object.entries(manifest.imports)) {
    for (const file of imports) assert.ok(files.has(file), path + ' needs ' + file);
  }
  const second = join(work, 'rebuilt');
  const run = spawnSync(process.execPath, [cli, input, second], { encoding: 'utf8', cwd: work });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(JSON.parse(run.stdout), receipt);
  assert.deepEqual(await readFile(join(second, metadata)), await readFile(join(target, metadata)));
  assert.deepEqual(await readFile(copy), original);
});

test('the local server exposes verified bytes, never the manifest, editor or a write endpoint', async t => {
  const target = await fresh('loopback');
  const site = await startWorkbenchCandidate(target);
  t.after(() => site.close());
  assert.equal(new URL(site.url).hostname, '127.0.0.1');
  const manifest = JSON.parse(await readFile(join(target, metadata)));
  for (const file of manifest.files) {
    const response = await fetch(site.url + file.path);
    assert.equal(response.status, 200, file.path);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.has('set-cookie'), false);
    assert.equal(sha(Buffer.from(await response.arrayBuffer())), file.sha256);
  }
  const home = await fetch(site.url, { method: 'HEAD' });
  assert.equal(home.status, 200);
  assert.equal((await home.arrayBuffer()).byteLength, 0);
  const csp = home.headers.get('content-security-policy');
  for (const policy of ["default-src 'none'", "script-src 'self'", "connect-src 'none'", "frame-ancestors 'none'",
    "object-src 'none'", "form-action 'none'", "base-uri 'none'"]) assert.ok(csp.includes(policy));
  for (const path of [metadata, 'scripts/content-workbench/admissions.json', 'docs/evidence/v33/cases/admissions.json', 'internal/editor.js', 'content-workbench/',
    'content-workbench/runtime.js', 'content-inspector/', 'candidate/', 'js/data.js', 'js/productStorage.js',
    'scripts/content-workbench/examples/resume-task.json', 'api/health', 'admin.html', 'recharge.html',
    '%2e%2e%2findex.html', 'internal/%2e%2e%2findex.html']) {
    assert.equal((await fetch(site.url + path)).status, 404, path);
  }
  for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS']) {
    const rejected = await fetch(site.url, { method });
    assert.equal(rejected.status, 405);
    assert.equal(rejected.headers.get('allow'), 'GET, HEAD');
  }
  const foreignHost = await new Promise((done, fail) => {
    request(site.url, { headers: { Host: 'other.invalid' } }, response => {
      response.resume();
      done(response.statusCode);
    }).on('error', fail).end();
  });
  assert.equal(foreignHost, 403);
  const foreignOrigin = await fetch(site.url, { headers: { Origin: 'https://other.invalid' } });
  assert.equal(foreignOrigin.headers.has('access-control-allow-origin'), false);
  await foreignOrigin.arrayBuffer();

  // Neither a replacement on disk nor an extra undeclared file can change a live snapshot.
  const initial = await readFile(join(target, 'index.html'));
  await writeFile(join(target, 'index.html'), 'changed');
  await writeFile(join(target, 'extra.js'), 'unregistered');
  assert.deepEqual(Buffer.from(await (await fetch(site.url)).arrayBuffer()), initial);
  assert.equal((await fetch(site.url + 'extra.js')).status, 404);
  await assert.rejects(startWorkbenchCandidate(target));
});

test('valid edits, stale versions, relabelled approvals and duplicate fields cannot inherit admission', async () => {
  const source = join(work, 'draft.json');
  const destination = join(work, 'denied');
  async function reject(bytes, reason) {
    await writeFile(source, bytes);
    await assert.rejects(buildWorkbenchCandidate(source, destination), reason);
    await assert.rejects(lstat(destination), { code: 'ENOENT' });
  }
  const revised = structuredClone(draft);
  revised.questions[0].question += '？';
  await reject(JSON.stringify(revised), /版本/);
  await reject(JSON.stringify(await versionDraft(revised)), /准入/);
  const rescored = structuredClone(draft);
  const weights = rescored.questions[0].options[0].scores;
  const [key] = Object.keys(weights);
  weights[key] = weights[key] === 1 ? 2 : 1;
  const newScoring = await versionDraft(rescored);
  assert.notEqual(newScoring.versions.scoring, draft.versions.scoring);
  await reject(JSON.stringify(newScoring), /准入/);
  await reject(JSON.stringify({ ...draft, revision: draft.revision + 1 }), /准入/);
  await reject(JSON.stringify({ ...draft, publication: 'approved' }), /发行/);
  await reject(JSON.stringify({ ...draft, review: 'approved' }), /字段/);
  await reject('{"id":"other",' + JSON.stringify(draft).slice(1), /重复/);
  await reject(JSON.stringify({ ...draft, theme: 'https://other.invalid/image.webp' }), /素材/);
  await reject(Buffer.alloc(256 * 1024 + 1), /大小/);

  // Independently check the HTML encoder even though a newly changed draft cannot build.
  const untrusted = await versionDraft({ ...draft, summary: '</div><img src="/untrusted"> & $& &lt;' });
  await reject(JSON.stringify(untrusted), /准入/);
  const html = embed(await readFile(join(base, 'candidate.html')), untrusted).toString();
  assert.doesNotMatch(html, /<img src="\/untrusted"/);
  const text = html.match(/<div hidden id="snapshot">([^<]+)<\/div>/u)?.[1];
  // The snapshot lives in a normal HTML text node. Resolve entities once,
  // exactly as the browser does before JSON.parse(snapshot.textContent).
  assert.doesNotMatch(text, /&(?!lt;|amp;)/u);
  assert.deepEqual(JSON.parse(text.replaceAll('&lt;', '<').replaceAll('&amp;', '&')), untrusted);
});

test('existing data, repository, production mode and symlink destinations are protected', async () => {
  const existing = await fresh('existing');
  const before = await readFile(join(existing, metadata));
  await assert.rejects(buildWorkbenchCandidate(input, existing), { code: 'EEXIST' });
  assert.deepEqual(await readFile(join(existing, metadata)), before);
  await verifyWorkbenchCandidate(existing);
  await assert.rejects(buildWorkbenchCandidate(input, base), /仓库外/);
  await assert.rejects(buildWorkbenchCandidate(input, input), /仓库外/);
  assert.deepEqual(await readFile(input), original);
  const production = join(work, 'production');
  for (const args of [[input, production], ['--verify', existing], ['--serve', existing]]) {
    const result = spawnSync(process.execPath, [cli, ...args], {
      encoding: 'utf8', env: { ...process.env, NODE_ENV: 'production' }, timeout: 5000,
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /内部复核/);
  }
  await assert.rejects(lstat(production), { code: 'ENOENT' });
  const direct = join(work, 'direct.json');
  await symlink(input, direct);
  await assert.rejects(buildWorkbenchCandidate(direct, join(work, 'from-link')), /普通文件/);
  const outer = join(work, 'external');
  await mkdir(outer);
  const alias = join(work, 'alias');
  await symlink(outer, alias, 'dir');
  await assert.rejects(buildWorkbenchCandidate(input, join(alias, 'child')), /真实父目录/);
  await assert.rejects(buildWorkbenchCandidate(input, alias), { code: 'EEXIST' });
  assert.deepEqual(await readdir(outer), []);
  const linked = join(work, 'linked-output');
  await symlink(existing, linked, 'dir');
  await assert.rejects(verifyWorkbenchCandidate(linked));
});

test('verification rebuilds the reviewed bytes even if a modified file matches its forged manifest', async () => {
  const target = await fresh('forgery');
  const file = join(target, 'internal/runtime.js');
  const manifest = JSON.parse(await readFile(join(target, metadata)));
  const originalBytes = await readFile(file);
  const replacement = Buffer.from(originalBytes);
  replacement[0] ^= 1;
  await writeFile(file, replacement);
  await assert.rejects(verifyWorkbenchCandidate(target), /候选文件/);
  manifest.files.find(row => row.path === 'internal/runtime.js').sha256 = sha(replacement);
  await writeFile(join(target, metadata), JSON.stringify(manifest, null, 2) + '\n');
  await assert.rejects(verifyWorkbenchCandidate(target), /清单/);
  await assert.rejects(startWorkbenchCandidate(target), /清单/);
});

test('verification rejects extra paths, missing files and symlinks even to byte-identical originals', async () => {
  const target = await fresh('tree');
  const moved = join(work, 'held.js');
  const path = join(target, 'internal/start.js');
  await rename(path, moved);
  await assert.rejects(verifyWorkbenchCandidate(target), /文件缺失/);
  await symlink(moved, path);
  await assert.rejects(verifyWorkbenchCandidate(target), /链接/);
  await rm(path);
  await rename(moved, path);
  await mkdir(join(target, 'extra'));
  await assert.rejects(verifyWorkbenchCandidate(target), /未登记/);
});

test('an interrupted directory remains untouched and only one concurrent build can create a new target', async () => {
  const partial = join(work, 'partial');
  await mkdir(partial);
  await writeFile(join(partial, 'index.html'), 'unfinished');
  await assert.rejects(startWorkbenchCandidate(partial), { code: 'ENOENT' });
  await assert.rejects(buildWorkbenchCandidate(input, partial), { code: 'EEXIST' });
  assert.equal(await readFile(join(partial, 'index.html'), 'utf8'), 'unfinished');

  const shared = join(work, 'concurrent');
  const attempts = await Promise.allSettled([buildWorkbenchCandidate(input, shared), buildWorkbenchCandidate(input, shared)]);
  assert.deepEqual(attempts.map(result => result.status).sort(), ['fulfilled', 'rejected']);
  assert.equal(attempts.find(result => result.status === 'rejected').reason.code, 'EEXIST');
  assert.deepEqual((await verifyWorkbenchCandidate(shared)).receipt, attempts.find(result => result.status === 'fulfilled').value);
});
