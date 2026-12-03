import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const [receiptPath, trustedCommit, trustedDigest, ...extra] = process.argv.slice(2);
assert.ok(receiptPath && /^[a-f0-9]{40}$/.test(trustedCommit ?? '') &&
  /^[a-f0-9]{64}$/.test(trustedDigest ?? '') && !extra.length,
'Usage: node browser-download-v32.mjs <package receipt JSON> <trusted commit> <trusted ZIP SHA-256>');
const approved = [
  'spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role', 'relationship-plans',
  'twilight-station-story', 'logic-challenge', 'sequence-memory', 'study-recall-practice',
  'tide-letter-story', 'observation-challenge',
];
const receipt = JSON.parse(await readFile(receiptPath));
assert.equal(receipt.profile, 'v32');
assert.equal(receipt.manifestProfile, 'mindquiz-internal-v32-v1');
assert.equal(receipt.source.commit, trustedCommit);
assert.equal(receipt.source.checkoutDirty, false);
assert.equal(receipt.zipSha256, trustedDigest);
assert.deepEqual([...receipt.testIds].sort(), [...approved].sort());

const requireBrowser = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium } = requireBrowser('playwright');
const run = promisify(execFile);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const filename = basename(receipt.archive);
assert.equal(filename, `mindquiz-v32-${trustedCommit.slice(0, 12)}.zip`);
const archive = await readFile(receipt.archive);
assert.equal(sha256(archive), trustedDigest);
const receiver = await mkdtemp(join(fileURLToPath(new URL('./', import.meta.url)), 'receiver-v32-'));
const evidence = process.env.MQ_DELIVERY_SCREEN_DIR;
if (evidence) await mkdir(evidence, { recursive: true });
const capture = (page, name) => evidence && page.screenshot({ path: join(evidence, name + '.png'), animations: 'disabled' });

const delivery = createServer((request, response) => {
  if (request.headers.host !== `127.0.0.1:${delivery.address().port}`) {
    response.writeHead(403).end();
    return;
  }
  if (request.method !== 'GET') {
    response.writeHead(405).end();
    return;
  }
  if (request.url === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(`<!doctype html><a href="/${filename}">下载 MindQuiz 体验包</a>`);
  } else if (request.url === '/' + filename) {
    response.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Length': archive.length,
      'Content-Disposition': `attachment; filename="${filename}"` });
    response.end(archive);
  } else {
    response.writeHead(404).end();
  }
});
delivery.listen(0, '127.0.0.1');
await once(delivery, 'listening');
let browser;
let app;
let stop;
try {
  browser = await chromium.launch({ executablePath: process.env.MQ_CHROMIUM_EXECUTABLE, headless: true });
  const viewport = { width: 390, height: 844 };
  const page = await browser.newPage({ acceptDownloads: true, viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(12_000);
  await page.goto(`http://127.0.0.1:${delivery.address().port}/`);
  await capture(page, 'private-loopback-download-link');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: '下载 MindQuiz 体验包', exact: true }).tap(),
  ]);
  assert.equal(download.suggestedFilename(), filename);
  const received = join(receiver, filename);
  await download.saveAs(received);
  const bytes = await readFile(received);
  assert.equal(sha256(bytes), trustedDigest);
  const unpacked = join(receiver, '解压后的 MindQuiz 体验包');
  await mkdir(unpacked);
  await run('unzip', ['-q', received, '-d', unpacked]);
  const { archive: _archive, zipSha256: _digest, ...expectedEmbedded } = receipt;
  assert.deepEqual(JSON.parse(await readFile(join(unpacked, 'receipt.json'))), expectedEmbedded);
  const manifest = await readFile(join(unpacked, 'artifact', receipt.manifestFile));
  assert.equal(sha256(manifest), receipt.manifestSha256);
  const listing = (await run('unzip', ['-Z1', received])).stdout.trim().split('\n');
  assert.deepEqual(listing.filter(name => !name.startsWith('artifact/')).sort(),
    ['Open-MindQuiz.cmd', 'README.txt', 'loopback.mjs', 'receipt.json', 'start.mjs']);
  assert.equal(listing.length, receipt.staticFileCount + 5);

  const windowsLauncher = await readFile(join(unpacked, 'Open-MindQuiz.cmd'), 'utf8');
  assert.match(windowsLauncher, /process\.versions\.node/);
  assert.match(windowsLauncher, /%~dp0start\.mjs/);
  assert.ok(windowsLauncher.endsWith('\r\n'));
  assert.doesNotMatch(windowsLauncher, /(?<!\r)\n|[^\x00-\x7f]|PowerShell|ExecutionPolicy|\b(?:npm|curl|schtasks|setx)\b/i);
  assert.match(await readFile(join(unpacked, 'README.txt'), 'utf8'), /Open-MindQuiz\.cmd/);

  const start = join(unpacked, 'start.mjs');
  const checked = await run(process.execPath, [start, '--check'], { cwd: receiver });
  const verification = JSON.parse(checked.stdout);
  assert.deepEqual(verification, { profile: 'v32', tests: approved.length, verifiedFiles: receipt.staticFileCount });
  app = spawn(process.execPath, [start], { cwd: receiver, stdio: ['ignore', 'pipe', 'pipe'] });
  stop = once(app, 'exit');
  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Extracted launcher did not print a loopback URL')), 12_000);
    timer.unref();
    let stdout = '';
    app.stdout.on('data', data => {
      stdout += data;
      const address = stdout.match(/http:\/\/127\.0\.0\.1:\d+\/candidate\//)?.[0];
      if (address) {
        clearTimeout(timer);
        resolve(new URL(address));
      }
    });
    app.once('error', reject);
    stop.then(([code]) => reject(new Error('Extracted launcher exited ' + code)));
  });

  const requests = [];
  const errors = [];
  const storageWrites = [];
  await page.exposeBinding('mqNoteDeliveryWrite', (_, method) => storageWrites.push(method));
  await page.addInitScript(() => {
    for (const method of ['setItem', 'removeItem', 'clear']) {
      const native = Storage.prototype[method];
      Storage.prototype[method] = function (...args) {
        void globalThis.mqNoteDeliveryWrite(method);
        return Reflect.apply(native, this, args);
      };
    }
  });
  page.on('request', request => requests.push([request.method(), new URL(request.url())]));
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
  const home = url.href;
  const response = await page.goto(home);
  assert.match(response.headers()['content-security-policy'], /connect-src 'none'/);
  const cards = page.locator('#test-cards-grid .mq-test[data-test-id], #test-cards-grid .mq-test[data-internal-practice]');
  await cards.nth(approved.length - 1).waitFor();
  await page.getByRole('navigation', { name: '按主题浏览' }).waitFor();
  assert.equal(await page.locator('#tests-section .mq-section-head p').innerText(), '免登录 · 小测、练习和故事');
  const ids = await cards.evaluateAll(cards => cards.map(card => card.dataset.testId ?? card.dataset.internalPractice));
  assert.deepEqual([...ids].sort(), [...approved].sort());
  await capture(page, 'downloaded-v32-directory');

  async function openCard(id, pathname) {
    const card = cards.and(page.locator(`[data-test-id="${id}"], [data-internal-practice="${id}"]`));
    await card.waitFor();
    await Promise.all([
      page.waitForURL(current => current.pathname === pathname),
      card.tap(),
    ]);
  }
  async function tap(control) {
    await control.waitFor();
    await control.tap();
    // This smoke test exercises intentional choices, with time to read each new screen.
    await page.waitForTimeout(365);
  }

  const storyId = 'tide-letter-story';
  const storyRoute = '/candidate/stories/tide-letter-story/';
  await openCard(storyId, storyRoute);
  const story = page.locator('main[data-tide-phase]');
  assert.equal(await story.locator('#tide-heading').innerText(), '退潮邮亭');
  await tap(story.locator('[data-tide-action="start"]'));
  await tap(story.locator('[data-tide-option="TL-C01-BOARD"]'));
  assert.equal(await story.getAttribute('data-tide-node'), 'TL-S02');
  await capture(page, 'downloaded-v32-story-branch');
  await tap(story.locator('[data-tide-option="TL-C02-DRAW"]'));
  await page.locator('main[data-tide-phase="ending"][data-tide-node="TL-E01"]').waitFor();
  assert.equal(await story.locator('#tide-heading').innerText(), '海风坐在新地图上');
  assert.match(await story.innerText(), /石阶入口出现一张由路人接着画的地图。/);
  const effects = await story.locator('[data-tide-effect]').allTextContents();
  assert.deepEqual(effects, [
    '信到了石阶边。你可以画透明片，也可以把问句抄上白板。',
    '石阶入口出现一张由路人接着画的地图。',
  ]);
  assert.equal(await story.locator('[data-action*="save"],[data-tide-action*="save"]').count(), 0);
  await capture(page, 'downloaded-v32-story-ending');

  const observationId = 'observation-challenge';
  const observationRoute = '/candidate/research/observation-challenge/';
  await page.goto(home);
  await openCard(observationId, observationRoute);
  const modal = page.locator('#modal-content');
  const action = name => modal.locator(`[data-action="${name}"]`).first();
  await action('start-test').waitFor();
  assert.match(await modal.locator('[data-quiz-heading]').innerText(), /印样里，哪一格变了？/);
  await tap(action('start-test'));
  for (const [index, letter] of [...'BCAD'].entries()) {
    assert.equal(await modal.locator('[data-quiz-current]').innerText(), String(index + 1));
    const option = modal.locator(`[data-option-id="OBS-0${index + 1}-${letter}"]`);
    await tap(option);
    assert.equal(await option.getAttribute('aria-pressed'), 'true');
    await tap(action('next-question'));
  }
  const score = modal.locator('[data-observation-count]');
  await score.waitFor();
  assert.equal(await score.innerText(), '4');
  assert.equal(await modal.locator('[data-observation-review]').count(), 4);
  assert.equal(await modal.locator('[data-action*="save"],[data-action*="share"]').count(), 0);
  await capture(page, 'downloaded-v32-observation');

  const memoryRoute = '/candidate/research/sequence-memory/';
  await page.goto(home);
  await openCard('sequence-memory', memoryRoute);
  const memory = page.locator('main[data-memory-research]');
  const control = name => memory.locator(`[data-action="memory-${name}"]`).first();
  await tap(control('generate'));
  const material = memory.locator('[data-memory-material-id]');
  assert.equal(await material.getAttribute('data-memory-material-id'), 'SM-GENERATED-01');
  assert.equal(await material.getAttribute('data-memory-material-mode'), 'generated');
  const stimulus = memory.locator('[data-memory-stimulus]');
  const digits = await stimulus.locator('[data-memory-value]').allTextContents();
  assert.equal(digits.length, 3);
  assert.ok(digits.every(value => /^[1-9]$/.test(value)));
  await tap(control('cover'));
  assert.equal(await stimulus.count(), 0);
  for (const digit of digits) await tap(memory.locator(`[data-digit="${digit}"]`));
  await tap(control('submit'));
  const feedback = memory.locator('[data-memory-feedback="SM-GENERATED-01-01"]');
  await feedback.waitFor();
  assert.equal(await feedback.locator('[data-memory-position-match="true"]').count(), digits.length);
  await capture(page, 'downloaded-v32-generated-memory');
  await page.reload();
  await control('generate').waitFor();
  assert.equal(await material.count(), 0);

  const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  desktop.setDefaultTimeout(8000);
  const focusNetworkFailures = [];
  await desktop.route('**/*', interception => {
    const request = interception.request();
    const address = new URL(request.url());
    if (request.method() === 'GET' && address.origin === url.origin && !address.pathname.startsWith('/api/')) {
      return interception.continue();
    }
    focusNetworkFailures.push(address.href);
    return interception.abort();
  });
  await desktop.addInitScript(() => {
    const addListener = window.addEventListener;
    window.addEventListener = function (type, listener, options) {
      if (this === window && type === 'hashchange' && listener.name === 'focusTopic') {
        return addListener.call(this, type, event => {
          if (location.hash !== '#mq-topic-learning') return listener.call(window, event);
          window.releasePackagedTopicFocus = () => {
            const before = document.activeElement.id;
            listener.call(window, event);
            return { trustedHashEvent: event.isTrusted, before, after: document.activeElement.id };
          };
        }, options);
      }
      return addListener.call(this, type, listener, options);
    };
  });
  await desktop.goto(home);
  const learning = desktop.getByRole('navigation', { name: '按主题浏览' }).getByRole('link', { name: '认知与学习' });
  await learning.waitFor();
  for (let step = 0; step < 20 && !await learning.evaluate(node => node === document.activeElement); step += 1) {
    await desktop.keyboard.press('Tab');
  }
  assert.ok(await learning.evaluate(node => node === document.activeElement));
  await desktop.keyboard.press('Enter');
  await desktop.waitForURL(home + '#mq-topic-learning');
  await desktop.waitForFunction(() => typeof window.releasePackagedTopicFocus === 'function');
  await desktop.keyboard.press('Tab');
  const rapidTopicFocus = await desktop.evaluate(() => window.releasePackagedTopicFocus());
  assert.deepEqual(rapidTopicFocus, {
    trustedHashEvent: true, before: 'mq-practice-logic-challenge', after: 'mq-practice-logic-challenge',
  });
  await capture(desktop, 'downloaded-v32-rapid-topic-focus');
  await desktop.keyboard.press('Enter');
  await desktop.waitForURL(url.origin + '/candidate/research/logic-challenge/');
  await desktop.locator('#modal-content [data-action="start-test"]').waitFor();
  assert.deepEqual(focusNetworkFailures, []);
  await desktop.close();

  assert.ok(requests.every(([method, requested]) => method === 'GET' && requested.origin === url.origin &&
    !requested.pathname.startsWith('/api/')));
  assert.deepEqual(errors, []);
  assert.deepEqual(storageWrites, []);
  assert.deepEqual(await page.evaluate(async () => ({
    local: Object.keys(localStorage), session: Object.keys(sessionStorage),
    db: await indexedDB.databases(), caches: await caches.keys(),
  })), { local: [], session: [], db: [], caches: [] });
  assert.deepEqual(await page.context().cookies(), []);
  console.log(JSON.stringify({
    source: trustedCommit, profile: receipt.profile, zipSha256: trustedDigest, bytes: bytes.length,
    browser: browser.version(), node: process.version, viewport, localAttachmentDownloaded: true,
    unpackedPathWithSpacesAndChinese: true, verification, cards: ids.length, displayedIds: ids,
    story: { route: storyRoute, branch: 'TL-S02', ending: 'TL-E01', exactPathConsequences: effects },
    observation: { route: observationRoute, correct: 4, total: 4 },
    memory: { route: memoryRoute, material: 'SM-GENERATED-01', checkedFirstRound: 'SM-GENERATED-01-01', correct: 3, total: 3, reloadCleared: true },
    rapidTopicFocus, onlyLoopbackRuntimeGetRequests: requests.length, apiRequests: 0, storageWrites: 0, cookies: 0,
    windowsLauncher: 'ASCII/CRLF and static contract verified on Linux; not run on Windows',
  }));
} finally {
  await browser?.close();
  if (app) {
    app.kill('SIGTERM');
    await stop;
  }
  await new Promise(resolve => delivery.close(resolve));
}
