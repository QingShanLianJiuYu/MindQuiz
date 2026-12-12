import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createWriteStream } from 'node:fs';
import { appendFile, copyFile, cp, mkdir, mkdtemp, readFile, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCandidate, candidateManifestFile, verifyCandidateArtifact } from '../../scripts/build-candidate.mjs';
import { projectedEntry, sourceFiles } from '../../scripts/candidate-build/policy.mjs';
import { observeArtifactTraffic } from './product-browser.mjs';

// Build and serve only disposable paths. This uses Python directory indexes so a
// local route rewrite cannot conceal a missing physical page.
const source = fileURLToPath(new URL('../../', import.meta.url));
assert.ok(process.argv.length <= 3, 'Usage: node tests/ci/candidate-deployment-rehearsal.mjs [existing evidence parent]');
const work = await mkdtemp(join(await realpath(process.argv[2] ?? tmpdir()), 'mindquiz-deploy-rehearsal-'));
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium } = requireBrowser('playwright');
const releaseA = join(work, 'release-a');
const releaseB = join(work, 'release-b');
const rebuild = join(work, 'rebuild-a');
const fault = join(work, 'fault-mirror');
const active = join(work, 'active');
const pending = join(work, 'pending');
const favicon = 'assets/p02-r03/brand-favicon.svg';
const catalog = '/candidate/';
const detail = '/candidate/tests/spirit-animal';
const historyKey = 'mindquiz.p02-r01.history';
const record = (page, name) => page.locator(`#modal-content [data-action="${name}"]`);
let probe = 0;
let hostNumber = 0;

async function log(check, actual = {}) {
  const line = JSON.stringify({ check, utc: new Date().toISOString(), ...actual });
  await appendFile(join(work, 'rehearsal.jsonl'), line + '\n');
  console.log(line);
}

async function activate(release) {
  await symlink(release, pending, 'dir');
  await rename(pending, active);
}

async function serve(port = 0) {
  const args = ['-u', '-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', active];
  const child = spawn('python3', args, { stdio: ['ignore', 'pipe', 'pipe'] });
  const processLog = `static-${++hostNumber}.stderr`;
  const stdout = createWriteStream(join(work, `static-${hostNumber}.stdout`));
  child.stdout.pipe(stdout);
  child.stderr.pipe(createWriteStream(join(work, processLog)));
  const closed = once(child, 'close');
  let timeout;
  let actualPort;
  try {
    actualPort = await Promise.race([
      new Promise(resolvePort => {
        let output = '';
        child.stdout.on('data', chunk => {
          output += String(chunk);
          const match = output.match(/Serving HTTP on 127\.0\.0\.1 port (\d+)/);
          if (match) resolvePort(Number(match[1]));
        });
      }),
      closed.then(([code, signal]) => { throw new Error(`Static server exited before binding (${code ?? signal})`); }),
      new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('Static server did not bind')), 5000); }),
    ]);
  } catch (error) {
    child.kill('SIGTERM');
    await closed.catch(() => {});
    throw error;
  } finally {
    clearTimeout(timeout);
  }
  await log('static-process-start', { pid: child.pid, port: actualPort, processLog });
  return {
    port: actualPort,
    pid: child.pid,
    origin: `http://127.0.0.1:${actualPort}`,
    async close() {
      child.kill('SIGTERM');
      const [exit, signal] = await closed;
      await log('static-process-stop', { pid: child.pid, exit, signal });
      assert.equal(signal, 'SIGTERM');
    },
  };
}

async function openPage(browser, site, narrow = false) {
  const context = await browser.newContext({
    viewport: narrow ? { width: 320, height: 600 } : { width: 1440, height: 900 },
    isMobile: narrow, hasTouch: narrow, reducedMotion: 'reduce',
  });
  const verifyTraffic = observeArtifactTraffic(context, site);
  await context.route('**/*', route => new URL(route.request().url()).origin === site.origin
    ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  return { context, page, async verify() {
    assert.deepEqual(pageErrors, []);
    return verifyTraffic();
  } };
}

async function openIntro(page, url) {
  assert.equal((await page.goto(url)).status(), 200);
  await record(page, 'start-test').waitFor();
  assert.equal(new URL(page.url()).pathname, detail);
}

async function openSavedSummary(page, origin, expected) {
  assert.equal((await page.goto(origin + catalog)).status(), 200);
  const saved = page.locator('#history-container [data-action="candidate-history"]');
  await saved.waitFor();
  assert.equal(await saved.count(), 1);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), historyKey), expected);
  await saved.click();
  await page.locator('.mq-history-reader').getByRole('heading', { name: '猫头鹰' }).waitFor();
}

async function assetDigest(page, origin) {
  // Use a real navigation to the asset. The product CSP correctly forbids page fetch().
  const response = await page.goto(`${origin}/${favicon}?rehearsal=${++probe}`);
  assert.equal(response.status(), 200);
  assert.match(response.headers()['content-type'], /image\/svg\+xml/);
  return createHash('sha256').update(await response.body()).digest('hex');
}

let host;
let browser;
await log('rehearsal-workspace', { work });
try {
  const original = await buildCandidate(releaseA);
  assert.deepEqual(await verifyCandidateArtifact(releaseA), original);
  assert.deepEqual(await buildCandidate(rebuild), original);
  assert.deepEqual(await verifyCandidateArtifact(rebuild), original);
  assert.deepEqual(await readFile(join(releaseA, candidateManifestFile)), await readFile(join(rebuild, candidateManifestFile)));

  const fixtureSource = join(work, 'fixture-source');
  for (const path of [...sourceFiles, 'js/main.js']) {
    const target = join(fixtureSource, path);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(join(source, path), target);
  }
  await appendFile(join(fixtureSource, favicon), '\n<!-- Synthetic local cutover marker vNext -->\n');
  const next = await buildCandidate(releaseB, { source: fixtureSource });
  assert.deepEqual(await verifyCandidateArtifact(releaseB), next);
  assert.deepEqual(next.files.map(file => file.path), original.files.map(file => file.path));
  const changed = next.files.filter((file, index) => file.sha256 !== original.files[index].sha256);
  assert.deepEqual(changed.map(file => file.path), [favicon]);
  const hashA = original.files.find(file => file.path === favicon).sha256;
  const hashB = changed[0].sha256;
  await log('clean-build-and-distinct-fixture', { result: 'pass', payloadFiles: original.files.length, fixtureChange: favicon, hashA, hashB });

  await cp(releaseA, fault, { recursive: true });
  const brokenFile = join(fault, projectedEntry);
  const entryBytes = await readFile(brokenFile);
  await rm(brokenFile);
  await assert.rejects(verifyCandidateArtifact(fault), /missing or unexpected files/);
  await log('partial-artifact-rejected', { result: 'pass', resource: projectedEntry });

  await activate(releaseA);
  host = await serve();
  const { origin, port, pid } = host;
  const site = { origin, manifest: original };
  browser = await chromium.launch({ headless: true,
    ...(process.env.MQ_CHROMIUM_EXECUTABLE ? { executablePath: process.env.MQ_CHROMIUM_EXECUTABLE } : {}),
  });
  const primary = await openPage(browser, site);
  const { page } = primary;
  for (const path of Object.keys(original.routes)) {
    const response = await fetch(origin + path, { redirect: 'manual' });
    assert.equal(response.status, 200, path);
    await response.arrayBuffer();
  }
  const redirect = await fetch(origin + detail, { redirect: 'manual' });
  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get('location'), detail + '/');
  await openIntro(page, origin + detail);
  assert.equal((await page.reload()).status(), 200);
  await record(page, 'start-test').waitFor();
  assert.equal(new URL(page.url()).pathname, detail);
  assert.equal((await page.goto(origin + catalog)).status(), 200);
  await page.locator('.test-card[data-test-id="spirit-animal"]').click();
  await record(page, 'start-test').waitFor();
  assert.equal(new URL(page.url()).pathname, detail);
  await log('physical-routes-and-refresh', { result: 'pass', routes: Object.keys(original.routes), redirect: 301, refresh: 200 });

  await record(page, 'start-test').click();
  for (let question = 1; question <= 10; question++) {
    const id = `A-${String(question).padStart(2, '0')}-A`;
    await page.locator(`#modal-content button[data-option-id="${id}"]`).click();
    await record(page, 'next-question').click();
  }
  await page.locator('#modal-content [data-result-key="owl"]').waitFor();
  const localSummary = () => page.evaluate(key => localStorage.getItem(key), historyKey);
  assert.equal(await localSummary(), null);
  await record(page, 'candidate-save').click();
  await page.locator('#modal-content .mq-report-tools [role="status"]').filter({ hasText: /已保存结果摘要/ }).waitFor();
  const saved = await localSummary();
  const [summary] = JSON.parse(saved);
  assert.deepEqual(Object.keys(summary).sort(), ['completedAt', 'testId', 'testName', 'version', 'winners']);
  assert.equal(summary.testId, 'spirit-animal');
  assert.deepEqual(summary.winners.map(winner => winner.key), ['owl']);

  const narrow = await openPage(browser, site, true);
  try {
    await activate(fault);
    const lost = narrow.page.waitForResponse(response => new URL(response.url()).pathname === `/${projectedEntry}`);
    assert.equal((await narrow.page.goto(origin + detail + '/')).status(), 200);
    assert.equal((await lost).status(), 404);
    const heading = narrow.page.getByRole('heading', { name: '候选体验未能加载' });
    await heading.waitFor();
    assert.ok(await heading.evaluate(node => node === document.activeElement && node.getBoundingClientRect().bottom <= innerHeight));
    assert.equal(await record(narrow.page, 'start-test').count(), 0);
    await narrow.page.screenshot({ path: join(work, 'entry-missing-320x600.png') });
    await writeFile(brokenFile, entryBytes, { flag: 'wx' });
    assert.deepEqual(await verifyCandidateArtifact(fault), original);
    const recovery = narrow.page.waitForResponse(response => new URL(response.url()).pathname === `/${projectedEntry}`);
    await narrow.page.getByRole('link', { name: '刷新页面' }).tap();
    assert.equal((await recovery).status(), 200);
    await record(narrow.page, 'start-test').waitFor();
    assert.equal(new URL(narrow.page.url()).pathname, detail);
    await narrow.page.screenshot({ path: join(work, 'entry-repaired-320x600.png') });
    await log('actual-missing-entry-repair', { result: 'pass', missing: 404, repaired: 200, ...await narrow.verify() });
  } finally {
    await activate(releaseA);
    await narrow.context.close();
  }

  await host.close();
  host = undefined;
  await assert.rejects(fetch(origin + catalog, { signal: AbortSignal.timeout(3000) }), error => error.cause?.code === 'ECONNREFUSED');
  host = await serve(port);
  assert.equal(host.origin, origin);
  assert.notEqual(host.pid, pid);
  await openSavedSummary(page, origin, saved);
  assert.equal(await assetDigest(page, origin), hashA);
  await log('same-origin-restart', { result: 'pass', pidBefore: pid, pidAfter: host.pid, port, offline: 'ECONNREFUSED', summaryRetained: true });

  const cutoverPid = host.pid;
  try {
    await activate(releaseB);
    await openIntro(page, origin + detail);
    assert.equal(await assetDigest(page, origin), hashB);
    await openSavedSummary(page, origin, saved);
  } finally {
    await activate(releaseA);
  }
  await openIntro(page, origin + detail);
  assert.equal(await assetDigest(page, origin), hashA);
  await openSavedSummary(page, origin, saved);
  assert.equal(host.pid, cutoverPid);
  assert.deepEqual(await verifyCandidateArtifact(releaseA), original);
  assert.deepEqual(await verifyCandidateArtifact(releaseB), next);
  await log('cutover-rollback-and-isolation', { result: 'pass', observed: [hashA, hashB, hashA], summaryRetained: true, ...await primary.verify() });
} catch (error) {
  await log('rehearsal-failed', { result: 'fail', error: String(error) });
  throw error;
} finally {
  try {
    await browser?.close();
  } finally {
    await host?.close();
  }
}
