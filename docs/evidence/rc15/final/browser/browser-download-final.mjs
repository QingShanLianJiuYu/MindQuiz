import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';

const [receiptPath, trustedCommit, ...extra] = process.argv.slice(2);
assert.ok(receiptPath && /^[a-f0-9]{40}$/.test(trustedCommit ?? '') && !extra.length,
  'Usage: node browser-download-final.mjs <fresh package receipt JSON> <trusted full commit>');
const receipt = JSON.parse(await readFile(receiptPath));
const approved = [
  'spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role', 'relationship-plans',
  'logic-challenge', 'sequence-memory', 'study-recall-practice', 'twilight-station-story',
];
assert.equal(receipt.profile, 'v3');
assert.equal(receipt.source.commit, trustedCommit);
assert.equal(receipt.source.checkoutDirty, false);
assert.deepEqual([...receipt.testIds].sort(), [...approved].sort());
const run = promisify(execFile);
const require = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium } = require('playwright');
const expectedBytes = await readFile(receipt.archive);
const filename = basename(receipt.archive);
const evidence = process.env.MQ_DELIVERY_SCREEN_DIR;
if (evidence) await mkdir(evidence, { recursive: true });
const capture = (page, name) => evidence && page.screenshot({ path: join(evidence, name + '.png') });
const delivery = createServer((req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><a href="/${filename}">下载 MindQuiz 体验包</a>`);
    return;
  }
  if (req.url !== '/' + filename || req.method !== 'GET') { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${filename}"` });
  res.end(expectedBytes);
});
delivery.listen(0, '127.0.0.1');
await once(delivery, 'listening');
const receiver = await mkdtemp(join(tmpdir(), 'mindquiz-receiver-'));
let browser;
let app;
let stopped;
try {
  browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
  const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(12_000);
  await page.goto(`http://127.0.0.1:${delivery.address().port}/`);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: '下载 MindQuiz 体验包', exact: true }).tap(),
  ]);
  assert.equal(download.suggestedFilename(), filename);
  const local = join(receiver, filename);
  await download.saveAs(local);
  const delivered = await readFile(local);
  assert.equal(createHash('sha256').update(delivered).digest('hex'), receipt.zipSha256);
  const unpacked = join(receiver, 'unpacked');
  await mkdir(unpacked);
  await run('unzip', ['-q', local, '-d', unpacked]);
  const embeddedReceipt = JSON.parse(await readFile(join(unpacked, 'receipt.json')));
  assert.deepEqual(embeddedReceipt.source, receipt.source);
  assert.equal(embeddedReceipt.manifestSha256, receipt.manifestSha256);
  const { stdout: verification } = await run(process.execPath, ['start.mjs', '--check'], { cwd: unpacked });
  const verificationSummary = JSON.parse(verification);
  assert.deepEqual(verificationSummary, { profile: 'v3', tests: approved.length, verifiedFiles: receipt.staticFileCount });

  app = spawn(process.execPath, ['start.mjs'], { cwd: unpacked, stdio: ['ignore', 'pipe', 'pipe'] });
  stopped = once(app, 'exit');
  const url = await new Promise((resolve, reject) => {
    let output = '';
    app.stdout.on('data', data => {
      output += data;
      const found = output.match(/http:\/\/127\.0\.0\.1:\d+\/candidate\//)?.[0];
      if (found) resolve(new URL(found));
    });
    app.once('exit', code => reject(new Error('Unpacked launcher exited ' + code)));
    app.once('error', reject);
  });
  const requests = [];
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => requests.push({ url: new URL(request.url()), method: request.method() }));
  await page.route('**/*', route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
  await page.goto(url.href);
  const cards = page.locator('.mq-test[data-test-id], .mq-test[data-internal-practice]');
  await cards.nth(approved.length - 1).waitFor();
  const displayedIds = await cards.evaluateAll(nodes => nodes.map(node => node.dataset.testId ?? node.dataset.internalPractice));
  assert.equal(displayedIds.length, approved.length);
  assert.deepEqual([...displayedIds].sort(), [...approved].sort());
  await capture(page, 'downloaded-v3-directory');

  const modal = page.locator('#modal-content');
  const control = action => modal.locator(`[data-action="${action}"]`);
  async function answer(prefix, letters) {
    for (const [index, letter] of [...letters].entries()) {
      assert.equal(await modal.locator('[data-quiz-current]').innerText(), String(index + 1));
      const id = prefix + String(index + 1).padStart(2, '0') + '-' + letter;
      const choice = modal.locator(`[data-option-id="${id}"]`);
      await choice.tap();
      assert.equal(await choice.getAttribute('aria-pressed'), 'true');
      await control('next-question').tap();
    }
  }

  await page.locator('.mq-test[data-test-id="twilight-station-story"]').tap();
  assert.equal(new URL(page.url()).pathname, '/candidate/tests/twilight-station-story');
  await control('start-test').tap();
  assert.equal(await control('candidate-draft').count(), 0);
  await answer('TS-', 'AAABCCDD');
  const ending = modal.locator('[data-result-key="sound"]');
  await ending.waitFor();
  assert.match(await ending.innerText(), /故事的尾声/);
  assert.equal(await control('candidate-save').count(), 0);
  await capture(page, 'downloaded-v3-story');
  await control('candidate-share').tap();
  const card = modal.locator('.mq-share-preview canvas');
  await card.waitFor();
  assert.equal(await card.getAttribute('data-card-theme'), 'twilight-station-story');
  assert.equal(await card.getAttribute('data-card-variant'), 'invite');

  await page.goto(url.href);
  await page.locator('[data-internal-practice="logic-challenge"]').tap();
  assert.match(await modal.locator('[data-logic-set]').innerText(), /第一套.*16 道原题/);
  const secondLogicPath = '/candidate/research/logic-challenge-set-2/';
  const secondLink = modal.locator('a[data-logic-set-link]');
  assert.equal(await secondLink.getAttribute('href'), secondLogicPath);
  await Promise.all([
    page.waitForURL(current => current.pathname.replace(/\/$/, '') === secondLogicPath.slice(0, -1)),
    secondLink.tap(),
  ]);
  assert.equal(new URL(page.url()).pathname.replace(/\/$/, ''), secondLogicPath.slice(0, -1));
  assert.match(await modal.locator('[data-logic-set]').innerText(), /第二套.*8 道新题/);
  await control('start-test').tap();
  await answer('LG2-', 'BACDADCB');
  await modal.locator('[data-logic-correct-count]').waitFor();
  assert.equal(await modal.locator('[data-logic-correct-count]').innerText(), '8');
  assert.equal(await modal.locator('[data-logic-total]').innerText(), '8');
  await capture(page, 'downloaded-v3-second-logic');

  await page.goto(url.href);
  await Promise.all([
    page.waitForURL(current => current.pathname.replace(/\/$/, '') === '/candidate/research/sequence-memory'),
    page.locator('[data-internal-practice="sequence-memory"]').tap(),
  ]);
  assert.equal(new URL(page.url()).pathname.replace(/\/$/, ''), '/candidate/research/sequence-memory');
  const memory = page.locator('main[data-memory-research]');
  const memoryControl = action => memory.locator(`[data-action="memory-${action}"]`).first();
  await memoryControl('new').tap();
  const material = memory.locator('[data-memory-material-id]');
  assert.equal(await material.getAttribute('data-memory-material-id'), 'SM-NEW-01');
  assert.equal(await material.getAttribute('data-memory-material-mode'), 'new');
  assert.deepEqual(await memory.locator('[data-memory-stimulus] [data-memory-value]').allTextContents(), ['2', '7', '4']);
  await memoryControl('cover').tap();
  assert.equal(await memory.locator('[data-memory-stimulus]').count(), 0);
  for (const digit of ['2', '7', '4']) await memory.locator(`[data-digit="${digit}"]`).tap();
  await memoryControl('submit').tap();
  const feedback = memory.locator('[data-memory-feedback="SM-NEW-01-01"]');
  await feedback.waitFor();
  assert.equal(await feedback.locator('[data-memory-position-match="true"]').count(), 3);
  await capture(page, 'downloaded-v3-new-memory');

  assert.ok(requests.every(item => item.url.origin === url.origin && item.method === 'GET' && !item.url.pathname.startsWith('/api/')));
  assert.deepEqual(await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage) })),
    { local: [], session: [] });
  assert.deepEqual(await page.context().cookies(), []);
  assert.deepEqual(pageErrors, []);
  console.log(JSON.stringify({
    source: trustedCommit, profile: receipt.profile, sha256: receipt.zipSha256, bytes: delivered.length,
    node: process.version, chromium: browser.version(), viewport: [390, 844], localAttachmentDownloaded: true,
    verifiedBeforeLaunch: verificationSummary,
    cards: displayedIds.length, displayedIds,
    story: { id: 'twilight-station-story', chaptersPlayed: 8, ending: 'sound', invite: 'generic', save: false },
    logic: { route: secondLogicPath, correct: 8, total: 8 },
    memory: { set: 'SM-NEW-01', firstRound: 'SM-NEW-01-01', correctPositions: 3, total: 3 },
    onlyLoopbackRuntimeGetRequests: requests.length, apiRequests: 0, localStorageKeys: 0, sessionStorageKeys: 0, cookies: 0,
  }));
} finally {
  await browser?.close();
  if (app) { app.kill('SIGTERM'); await stopped; }
  await new Promise(done => delivery.close(done));
  await rm(receiver, { recursive: true, force: true });
}
