import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createWriteStream } from 'node:fs';
import { cp, mkdtemp, readFile, realpath, rename, symlink, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { promisify } from 'node:util';
import { candidateManifestFile, verifyCandidateArtifact } from '../../scripts/build-candidate.mjs';
import { prepareCandidateNginx } from '../../scripts/prepare-candidate-nginx.mjs';
import { observeArtifactTraffic } from './product-browser.mjs';

const [artifact, parent = tmpdir(), publicOrigin, ...extra] = process.argv.slice(2);
assert.ok(artifact && !extra.length && (!publicOrigin || publicOrigin === 'https://mindquiz.example'),
  'Usage: MQ_NGINX_EXECUTABLE=nginx node tests/ci/candidate-nginx-browser.mjs <verified-artifact> [existing-evidence-directory] [https://mindquiz.example]');
const nginx = process.env.MQ_NGINX_EXECUTABLE || 'nginx';
const exec = promisify(execFile);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const record = (check, details) => console.log(JSON.stringify({ check, result: 'pass', ...details }));
const manifest = await verifyCandidateArtifact(artifact, { publicOrigin });
const work = await mkdtemp(join(await realpath(parent), 'candidate-nginx-'));
const release = join(work, 'release-copy');
const destination = join(work, 'server');
const detail = '/candidate/tests/spirit-animal';
const contentTypes = new Map([['html', 'text/html'], ['js', 'text/javascript'], ['css', 'text/css'], ['svg', 'image/svg+xml'], ['webp', 'image/webp']]);
const buttons = (page, action) => page.locator(`#modal-content [data-action="${action}"]`);
await cp(await realpath(artifact), release, { recursive: true });

const reservation = createServer();
reservation.listen(0, '127.0.0.1');
await once(reservation, 'listening');
const port = reservation.address().port;
await new Promise(done => reservation.close(done));
let credentials = {};
if (publicOrigin) {
  await assert.rejects(prepareCandidateNginx({ artifact: release, destination, port }), /public origin/i);
  await assert.rejects(prepareCandidateNginx({ artifact: release, destination, port, publicOrigin }), /certificate and key/);
  credentials = { cert: join(work, 'local-test-cert.pem'), key: join(work, 'local-test-key.pem') };
  await exec('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=mindquiz.example',
    '-addext', 'subjectAltName=DNS:mindquiz.example', '-out', credentials.cert, '-keyout', credentials.key]);
}
const settings = await prepareCandidateNginx({ artifact: release, destination, port, publicOrigin, ...credentials });
const origin = publicOrigin || `http://127.0.0.1:${port}`;
const raw = publicOrigin ? httpsRequest : httpRequest;

function request(path, { method = 'GET', authority = settings.hostname, headers = {} } = {}) {
  return new Promise((done, fail) => {
    const call = raw({ hostname: '127.0.0.1', port, path, method, headers: { Host: authority, ...headers },
      ...(publicOrigin ? { rejectUnauthorized: false, servername: settings.hostname } : {}),
    }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => done({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) }));
      response.on('error', fail);
    });
    call.on('error', fail);
    call.setTimeout(3000, () => call.destroy(new Error('Nginx HTTP request timed out.')));
    call.end();
  });
}

function headers(response) {
  assert.equal(response.headers['cache-control'], 'no-store');
  assert.equal(response.headers.etag, undefined);
  assert.equal(response.headers['referrer-policy'], 'no-referrer');
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  assert.equal(response.headers['x-robots-tag'], 'noindex, nofollow');
  assert.equal(response.headers['x-frame-options'], 'DENY');
  const csp = response.headers['content-security-policy'];
  for (const rule of ["default-src 'none'", "script-src 'self'", "connect-src 'none'", "object-src 'none'", "worker-src 'none'", "frame-ancestors 'none'"]) {
    assert.ok(csp.split('; ').includes(rule), rule);
  }
  assert.equal(response.headers['access-control-allow-origin'], undefined);
  assert.equal(response.headers['set-cookie'], undefined);
}

const args = ['-p', `${destination}/`, '-c', 'nginx.conf'];
const [version, checked] = await Promise.all([exec(nginx, ['-v']), exec(nginx, ['-t', ...args])]);
record('checked standalone nginx configuration', { work, version: version.stderr.trim(), configuration: checked.stderr.trim(), origin, publicOrigin: publicOrigin || null });
const processHandle = spawn(nginx, args, { stdio: ['ignore', 'ignore', 'pipe'] });
processHandle.stderr.pipe(createWriteStream(join(work, 'nginx.stderr')));
const serverExit = once(processHandle, 'close');
let browser;
try {
  let available;
  for (let attempt = 0; attempt < 40 && !available; attempt++) {
    try { available = await request('/'); } catch { await pause(50); }
  }
  assert.equal(available?.status, 200, 'Nginx did not serve the mounted release');
  const routes = new Map(Object.entries(manifest.routes));
  for (const id of manifest.testIds) routes.set(`/candidate/tests/${id}`, routes.get(`/candidate/tests/${id}/`));
  const files = new Map(manifest.files.map(file => [file.path, file]));
  for (const [url, file] of [...[...files].map(([name]) => [`/${name}`, name]), ...routes]) {
    const response = await request(url);
    assert.equal(response.status, 200, url);
    assert.equal(sha256(response.body), files.get(file).sha256, url);
    assert.equal(response.headers['content-type'].split(';')[0], contentTypes.get(file.split('.').at(-1)));
    headers(response);
  }
  const redirect = await request('/candidate');
  assert.equal(redirect.status, 302);
  assert.equal(redirect.headers.location, '/candidate/');
  const excluded = ['/api/user/me', '/admin.html', '/recharge.html', '/js/auth.js', '/artifact-manifest.json',
    '/js/', '/candidate/tests/not-a-test/', '/candidate/research/big-five/'];
  for (const path of excluded) {
    const response = await request(path);
    assert.equal(response.status, 404, path);
    headers(response);
  }
  assert.equal((await request('/', { authority: 'unconfigured.invalid' })).status, 404);
  const method = await request('/', { method: 'POST' });
  assert.equal(method.status, 405);
  assert.equal(method.headers.allow, 'GET, HEAD');
  headers(method);
  const head = await request(detail, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.body.length, 0);
  const conditional = await request('/js/candidate-boot.js', { headers: {
    'If-None-Match': '*', 'If-Modified-Since': 'Wed, 31 Dec 2036 00:00:00 GMT',
  } });
  assert.equal(conditional.status, 200);
  assert.equal(sha256(conditional.body), files.get('js/candidate-boot.js').sha256);
  record('exact static files, routes, boundaries and cache', { fileChecks: files.size, routeChecks: routes.size, denied: excluded, conditionalStatus: 200 });

  const asset = 'assets/p02-r03/brand-favicon.svg';
  const next = join(work, 'synthetic-next-release');
  await cp(release, next, { recursive: true });
  const nextAsset = Buffer.concat([await readFile(join(next, asset)), Buffer.from('\n<!-- Local cutover fixture -->\n')]);
  await writeFile(join(next, asset), nextAsset);
  const amended = structuredClone(manifest);
  Object.assign(amended.files.find(file => file.path === asset), { bytes: nextAsset.length, sha256: sha256(nextAsset) });
  await writeFile(join(next, candidateManifestFile), JSON.stringify(amended, null, 2) + '\n');
  await verifyCandidateArtifact(next, { publicOrigin });
  const swap = async version => {
    const pending = join(destination, 'pending');
    await symlink(version, pending, 'dir');
    await rename(pending, join(destination, 'release'));
  };
  const oldAsset = await request('/' + asset);
  const validators = { 'If-None-Match': '"previous-release"', 'If-Modified-Since': oldAsset.headers['last-modified'] };
  try {
    await swap(next);
    const changed = await request('/' + asset, { headers: validators });
    assert.equal(changed.status, 200);
    assert.equal(sha256(changed.body), sha256(nextAsset));
    headers(changed);
  } finally {
    await swap(release);
  }
  const rolledBack = await request('/' + asset, { headers: validators });
  assert.equal(rolledBack.status, 200);
  assert.deepEqual(rolledBack.body, oldAsset.body);
  record('same URL serves new verified bytes and rollback bytes', { asset, status: [200, 200, 200], priorValidators: true });

  const requireBrowser = createRequire(process.env.QA_BROWSER_DIR ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
  const { chromium } = requireBrowser('playwright');
  browser = await chromium.launch({ headless: true,
    executablePath: process.env.MQ_CHROMIUM_EXECUTABLE,
    args: publicOrigin ? ['--no-proxy-server', `--host-resolver-rules=MAP mindquiz.example 127.0.0.1:${port},MAP * ~NOTFOUND`] : [],
  });
  const context = await browser.newContext({ viewport: { width: 320, height: 600 }, isMobile: true, hasTouch: true,
    ignoreHTTPSErrors: Boolean(publicOrigin) });
  const verifyTraffic = observeArtifactTraffic(context, { origin, manifest });
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const opened = await page.goto(origin + detail);
  assert.equal(opened.status(), 200);
  await buttons(page, 'start-test').waitFor();
  assert.equal(new URL(page.url()).origin, origin);
  const address = await opened.serverAddr();
  assert.deepEqual(address, { ipAddress: '127.0.0.1', port });
  assert.equal((await page.reload()).status(), 200);
  await buttons(page, 'start-test').waitFor();

  const entry = 'js/candidate-entry.js';
  const isolated = join(work, 'candidate-entry.hold');
  await rename(join(release, entry), isolated);
  try {
    const missing = page.waitForResponse(response => new URL(response.url()).pathname === '/' + entry);
    await page.reload();
    assert.equal((await missing).status(), 404);
    const heading = page.getByRole('heading', { name: '候选体验未能加载' });
    await heading.waitFor();
    assert.ok(await heading.evaluate(node => document.activeElement === node && node.getBoundingClientRect().bottom <= innerHeight));
    await page.screenshot({ path: join(work, 'nginx-entry-missing-320.png') });
  } finally {
    await rename(isolated, join(release, entry));
  }
  const restored = page.waitForResponse(response => new URL(response.url()).pathname === '/' + entry);
  await page.getByRole('link', { name: '刷新页面' }).tap();
  assert.equal((await restored).status(), 200);
  await buttons(page, 'start-test').waitFor();
  await page.screenshot({ path: join(work, 'nginx-entry-restored-320.png') });
  record('browser direct and reload through actual nginx, resource 404 recovery', { address, missing: 404, restored: 200, viewport: [320, 600] });

  if (Object.hasOwn(manifest, 'publicOrigin')) {
    if (publicOrigin) await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
    await buttons(page, 'start-test').tap();
    for (let index = 1; index <= 10; index++) {
      const option = `A-${String(index).padStart(2, '0')}-A`;
      await page.locator(`#modal-content button[data-option-id="${option}"]`).tap();
      await buttons(page, 'next-question').tap();
    }
    await buttons(page, 'candidate-share').tap();
    await buttons(page, 'candidate-download').waitFor();
    await page.locator('#modal-content canvas[data-card-variant="invite"]').waitFor();
    if (publicOrigin) {
      await buttons(page, 'candidate-copy-link').tap();
      await page.getByText('已复制测试介绍链接。').waitFor();
      const url = await page.evaluate(() => navigator.clipboard.readText());
      assert.equal(url, origin + detail + '/');
      const recipient = await context.newPage();
      assert.equal((await recipient.goto(url)).status(), 200);
      await buttons(recipient, 'start-test').waitFor();
    } else {
      assert.equal(await buttons(page, 'candidate-copy-link').count(), 0);
    }
    record('actual candidate invitation origin contract', { configuredClipboard: publicOrigin ? origin + detail + '/' : null, pngPreviewRetained: true });
  }
  assert.deepEqual(pageErrors, []);
  const observed = await verifyTraffic();
  assert.deepEqual(await verifyCandidateArtifact(release, { publicOrigin }), manifest);
  record('nginx browser network scope and repaired artifact integrity', { staticRequests: observed.staticRequests, repairedMatchesManifest: true });
} finally {
  try { await browser?.close(); } finally {
    processHandle.kill('SIGTERM');
    const [exit, signal] = await serverExit;
    console.log(JSON.stringify({ check: 'nginx-process-exit', exit, signal }));
  }
}
