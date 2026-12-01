import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json')
  : import.meta.url);
const { chromium } = requireBrowser('playwright');
const evidenceDir = process.env.MQ_SCALE_EVIDENCE_DIR ? resolve(process.env.MQ_SCALE_EVIDENCE_DIR) : null;
if (evidenceDir) await mkdir(evidenceDir, { recursive: true });

const researchPath = '/candidate/research/big-five/';
const researchCover = '/assets/p03-r02/big-five.webp';
const researchFiles = [
  '/js/productBigFive.js', '/js/productBigFiveItems.js', '/js/productScale.js', '/js/productScaleView.js',
  '/css/product-scale.css', researchCover,
];
const ordinary = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
const dimensions = [
  ['extraversion', /外向/],
  ['agreeableness', /宜人|亲和/],
  ['conscientiousness', /尽责/],
  ['emotionalStability', /情绪稳定/],
  ['intellectImagination', /智性|开放|想象/],
];
const itemCount = 50;
// Positive directions from the official IPIP numbered sample joined to the grouped key.
// https://ipip.ori.org/New_IPIP-50-item-scale.htm
// https://ipip.ori.org/newBigFive5broadKey.htm
const positive = new Set([
  1, 11, 21, 31, 41,
  7, 17, 27, 37, 42, 47,
  3, 13, 23, 33, 43, 48,
  9, 19,
  5, 15, 25, 35, 40, 45, 50,
]);
const edgeAnswers = (direct, reverse) => Array.from({ length: itemCount }, (_, i) => positive.has(i + 1) ? direct : reverse);
const mixed = [...'24351415232435141523243514152324351415232435141525'].map(Number);
const viewportCases = [
  { name: 'desktop', width: 1440, height: 900, style: 'keyboard', answers: Array(itemCount).fill(3), expected: [30, 30, 30, 30, 30] },
  { name: 'tablet', width: 768, height: 1024, style: 'touch', answers: edgeAnswers(1, 5), expected: [10, 10, 10, 10, 10] },
  { name: 'phone', width: 390, height: 844, style: 'touch', answers: edgeAnswers(5, 1), expected: [50, 50, 50, 50, 50] },
  { name: 'narrow', width: 320, height: 780, style: 'touch', answers: mixed, expected: [20, 17, 24, 21, 22] },
  { name: 'short-touch', width: 320, height: 600, style: 'touch', answers: mixed, expected: [20, 17, 24, 21, 22] },
];

const modal = page => page.locator('#modal-content');
const act = (page, name) => modal(page).locator(`[data-action="${name}"]`).first();
const heading = page => modal(page).locator('[data-quiz-heading]');
const option = (page, index, raw) => modal(page).locator(
  `[data-option-id="BF50-${String(index).padStart(2, '0')}-${raw}"]`,
);
const scoreCards = page => modal(page).locator('[data-scale-dimension]');
const viewport = testCase => ({ width: testCase.width, height: testCase.height });

function record(check, details) {
  console.log(JSON.stringify({ check, result: 'pass', ...details }));
}

async function capture(page, name) {
  if (!evidenceDir) return;
  await page.screenshot({ path: join(evidenceDir, `${name}.png`), animations: 'disabled' });
}

async function inspectLayout(page) {
  const layout = await page.evaluate(() => {
    const shell = document.getElementById('modal-content');
    return {
      client: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      modalClient: shell.clientWidth,
      modalScroll: shell.scrollWidth,
    };
  });
  assert.ok(layout.document <= layout.client + 1, 'page width ' + JSON.stringify(layout));
  assert.ok(layout.modalScroll <= layout.modalClient + 1, 'modal width ' + JSON.stringify(layout));
  return layout;
}

async function assertPublicCatalog(page, site) {
  await page.goto(site.url);
  const cards = page.locator('#test-cards-grid [data-test-id]');
  await cards.nth(4).waitFor();
  assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => node.dataset.testId)), ordinary);
  assert.equal(await page.locator('[href*="/candidate/research/"]').count(), 0, 'ordinary catalog exposes no research link');
}

async function assertNoSensitiveActions(page) {
  assert.equal(await modal(page).locator(
    '[data-action="candidate-draft"], [data-action="resume-test"], [data-action="candidate-share"], '+
    '[data-action="candidate-save"], [data-action="candidate-download"], [data-action="candidate-copy-link"]',
  ).count(), 0, 'research provides no save, draft, share, download or copy controls');
  assert.equal(await modal(page).locator('input:not([type=radio]), textarea, [contenteditable=true]').count(), 0,
    'research does not collect free text or contact details');
}

async function openIntro(page, site) {
  const response = await page.goto(site.origin + researchPath);
  assert.equal(response?.status(), 200);
  await act(page, 'start-test').waitFor();
  assert.equal(new URL(page.url()).pathname, researchPath);
  assert.match(await heading(page).innerText(), /大五|五维/);
  assert.match(await modal(page).innerText(), /研究候选/);
  assert.match(await modal(page).innerText(), /50\s*题/);
  assert.match(await modal(page).innerText(), /预计|估计|约\s*\d/);
  await assertNoSensitiveActions(page);
  await inspectLayout(page);
}

async function questionState(page, index, answered) {
  const position = modal(page).locator('[data-quiz-current]');
  await position.waitFor();
  assert.equal(await position.innerText(), String(index));
  const progress = modal(page).locator('#candidate-progress');
  const actual = await progress.evaluate(node => ({ value: node.value, max: node.max }));
  assert.deepEqual(actual, { value: answered, max: itemCount });
}

async function tabTo(page, target) {
  for (let step = 0; step < 12; step++) {
    if (await target.evaluate(node => node === document.activeElement)) {
      assert.equal(await target.evaluate(node => node.matches(':focus-visible')), true);
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('keyboard failed to reach ' + await target.innerText());
}

async function choose(page, index, raw, style) {
  const selected = option(page, index, raw);
  if (style === 'keyboard') {
    await tabTo(page, selected);
    await page.keyboard.press('Space');
  } else if (style === 'touch') await selected.tap();
  else await selected.click();
  assert.equal(await selected.getAttribute('aria-pressed'), 'true');
}

async function advance(page, style) {
  const next = act(page, 'next-question');
  if (style === 'keyboard') {
    await tabTo(page, next);
    await page.keyboard.press('Enter');
  } else if (style === 'touch') await next.tap();
  else await next.click();
}

async function requireMissing(page, index, answered) {
  // A different point from the preceding centered Next tap makes this an independent activation.
  await act(page, 'next-question').tap({ position: { x: 8, y: 20 } });
  const error = modal(page).getByRole('alert');
  await error.waitFor();
  assert.match(await error.innerText(), /选|作答|回答/);
  await questionState(page, index, answered);
  assert.equal(await scoreCards(page).count(), 0);
}

async function checkOptionLabels(page) {
  const buttons = modal(page).locator('.option-btn');
  assert.equal(await buttons.count(), 5);
  const labels = (await buttons.allTextContents()).map(value => value.trim());
  assert.equal(new Set(labels).size, 5, 'all five choices have distinguishable labels');
  assert.ok(labels.every(Boolean));
  assert.match(labels[2], /中立|中性|一般|不确定|说不准|之间|一半|都不是/);
  return labels;
}

async function invalidThenEdit(page, answer) {
  const first = option(page, 1, 1);
  const initial = await first.getAttribute('data-option-index');
  assert.equal(initial, '0');
  await first.evaluate(button => button.setAttribute('data-option-index', '99'));
  await first.tap();
  assert.equal(await first.getAttribute('aria-pressed'), 'false');
  await first.evaluate((button, original) => button.setAttribute('data-option-index', original), initial);
  await requireMissing(page, 1, 0);
  const other = answer === 1 ? 5 : 1;
  await choose(page, 1, other, 'touch');
  await advance(page, 'touch');
  await questionState(page, 2, 1);
  await act(page, 'go-back').tap();
  await questionState(page, 1, 1);
  assert.equal(await option(page, 1, other).getAttribute('aria-pressed'), 'true');
  await choose(page, 1, answer, 'touch');
  assert.equal(await option(page, 1, other).getAttribute('aria-pressed'), 'false');
  await questionState(page, 1, 1);
}

async function exitAndReopen(page, site) {
  await choose(page, 1, 5, 'touch');
  const next = act(page, 'next-question');
  const stale = await next.elementHandle();
  await next.scrollIntoViewIfNeeded();
  const box = await next.boundingBox();
  assert.ok(box);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await questionState(page, 2, 1);
  await act(page, 'close-modal').tap();
  const confirm = page.getByRole('alertdialog');
  await confirm.waitFor();
  assert.match(await confirm.innerText(), /未保存|清除|清空|丢失/);
  await confirm.locator('[data-confirm="cancel"]').tap();
  await questionState(page, 2, 1);
  await act(page, 'close-modal').tap();
  await confirm.locator('[data-confirm="exit"]').tap();
  await page.waitForURL(site.url);
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  await stale.evaluate(button => button.click());
  await stale.dispose();
  assert.equal(await scoreCards(page).count(), 0);
  assert.equal(await page.locator('#test-modal').isVisible(), false);
  await openIntro(page, site);
  await act(page, 'start-test').tap();
  await questionState(page, 1, 0);
  assert.equal(await option(page, 1, 5).getAttribute('aria-pressed'), 'false');
}

async function readReport(page, testCase) {
  const report = scoreCards(page);
  await report.nth(4).waitFor();
  assert.equal(await report.count(), 5);
  const ordered = await report.evaluateAll(nodes => nodes.map(node => node.dataset.scaleDimension));
  assert.deepEqual(ordered, dimensions.map(([id]) => id));
  const measured = [];
  for (const [index, [id, name]] of dimensions.entries()) {
    const tile = report.and(modal(page).locator(`[data-scale-dimension="${id}"]`));
    const scoreNode = tile.locator('[data-scale-score]');
    await scoreNode.waitFor();
    const scoreText = await scoreNode.innerText();
    const score = Number(scoreText.match(/\d+/)?.[0]);
    assert.equal(score, testCase.expected[index], `${id}: printed raw score ${scoreText}`);
    assert.match(await tile.getByRole('heading').innerText(), name);
    const accessible = await tile.ariaSnapshot();
    assert.match(accessible, name, 'dimension name is present in accessible text');
    assert.match(accessible, new RegExp(`\\b${score}\\b`), 'score is present in accessible text');
    const bar = await tile.locator('meter').evaluate(node => ({ min: node.min, max: node.max, value: node.value }));
    assert.deepEqual(bar, { min: 10, max: 50, value: score }, 'bar shares the true raw score and theoretical range');
    measured.push(score);
  }
  const reportText = await modal(page).innerText();
  assert.match(reportText, /10\s*[–—～~至到-]\s*50/);
  assert.match(reportText, /IPIP/);
  assert.match(reportText, /中文|简体/);
  assert.match(reportText, /常模|百分位/);
  assert.match(reportText, /限制|研究|诊断/);
  assert.doesNotMatch(reportText, /\d+(?:\.\d+)?\s*%|总人格分\s*[:：]\s*\d/);
  assert.equal(await modal(page).locator('.mq-scale-dimension-text').count(), 5, 'all dimensions have an interpretation');
  assert.equal(await modal(page).locator('[data-result-key]').count(), 0, 'scale does not use categorical winner blocks');
  await assertNoSensitiveActions(page);
  await inspectLayout(page);
  assert.equal(new URL(page.url()).pathname, researchPath);
  assert.equal(new URL(page.url()).search + new URL(page.url()).hash, '', 'URL does not embed scores or choices');
  return measured;
}

const localSentinel = 'mindquiz.p02-r01.history';
const sessionSentinel = 'mq-browser-placeholder';
const syntheticSummary = JSON.stringify([{
  testId: 'communication-style', testName: '浏览器验证用摘要',
  version: { content: 'fixture-content', scoring: 'fixture-scoring', report: 'fixture-report' },
  completedAt: '2026-01-01T00:00:00.000Z', winners: [{ key: 'direct', name: '已有摘要' }],
}]);

async function snapshotStorage(page) {
  return page.evaluate(async () => ({
    local: Object.fromEntries(Object.entries(localStorage)),
    session: Object.fromEntries(Object.entries(sessionStorage)),
    databases: (await indexedDB.databases()).map(database => database.name),
    caches: await caches.keys(),
  }));
}

async function runJourney(browser, site, testCase) {
  const context = await browser.newContext({
    viewport: viewport(testCase), isMobile: testCase.style === 'touch', hasTouch: testCase.style === 'touch',
    reducedMotion: 'reduce', acceptDownloads: true,
  });
  const traffic = [];
  const unexpected = [];
  const writes = [];
  await context.exposeBinding('mqObserveScaleStorage', (_source, write) => writes.push(write));
  await context.route('**/*', route => {
    const request = route.request();
    if (new URL(request.url()).origin === site.origin) return route.continue();
    unexpected.push('off-origin request ' + new URL(request.url()).hostname);
    return route.abort();
  });
  context.on('request', request => {
    const url = new URL(request.url());
    traffic.push({ path: url.pathname, search: url.search, method: request.method(), body: request.postData() !== null });
  });
  context.on('response', response => {
    if (response.status() >= 400) unexpected.push(`HTTP ${response.status()} ${new URL(response.url()).pathname}`);
  });
  const page = await context.newPage();
  const errors = [];
  const consoleMessages = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => consoleMessages.push({ type: message.type(), text: message.text() }));
  page.on('download', () => unexpected.push('unexpected research download'));
  try {
    await assertPublicCatalog(page, site);
    await page.evaluate(({ localSentinel, sessionSentinel, summary }) => {
      localStorage.setItem(localSentinel, summary);
      sessionStorage.setItem(sessionSentinel, 'existing unrelated storage');
    }, { localSentinel, sessionSentinel, summary: syntheticSummary });
    const before = await snapshotStorage(page);
    const cookies = await context.cookies();
    await context.addInitScript(() => {
      for (const method of ['setItem', 'removeItem', 'clear']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (key, ...args) {
          void globalThis.mqObserveScaleStorage({ method, key: typeof key === 'string' ? key : null });
          return Reflect.apply(original, this, [key, ...args]);
        };
      }
    });
    await openIntro(page, site);
    if (testCase.name !== 'tablet') await capture(page, testCase.name + '-intro');
    if (testCase.style === 'keyboard') {
      await tabTo(page, act(page, 'start-test'));
      await page.keyboard.press('Enter');
    } else await act(page, 'start-test').tap();
    await questionState(page, 1, 0);
    await assertNoSensitiveActions(page);
    const labels = await checkOptionLabels(page);
    if (testCase.name === 'phone') await invalidThenEdit(page, testCase.answers[0]);
    if (testCase.name === 'short-touch') await exitAndReopen(page, site);
    assert.equal(testCase.answers.length, itemCount);
    for (const [offset, answer] of testCase.answers.entries()) {
      const index = offset + 1;
      if (testCase.name === 'narrow' && index === itemCount) await requireMissing(page, index, offset);
      assert.equal(await modal(page).locator('[data-quiz-current]').innerText(), String(index));
      if (testCase.style === 'keyboard') assert.equal(await heading(page).evaluate(node => node === document.activeElement), true);
      await choose(page, index, answer, testCase.style);
      await questionState(page, index, index);
      if ([1, 25, 50].includes(index)) {
        await inspectLayout(page);
        if (index !== 25) await capture(page, testCase.name + '-q' + index);
      }
      await advance(page, testCase.style);
    }
    const scores = await readReport(page, testCase);
    await capture(page, testCase.name + '-report');
    if (testCase.width < 400) {
      await scoreCards(page).nth(3).scrollIntoViewIfNeeded();
      await capture(page, testCase.name + '-report-stability');
    }
    assert.deepEqual(await snapshotStorage(page), before);
    if (testCase.name === 'phone') {
      await act(page, 'close-modal').tap();
      await page.waitForURL(site.url);
      await page.locator('#test-modal').waitFor({ state: 'hidden' });
      assert.equal(await scoreCards(page).count(), 0);
    }
    if (testCase.name === 'narrow') {
      await page.reload();
      await act(page, 'start-test').waitFor();
      assert.equal(await scoreCards(page).count(), 0, 'refresh from a completed report clears it');
    }
    if (testCase.name === 'tablet') {
      await page.goBack();
      await page.waitForURL(site.url);
      await page.goForward();
      await act(page, 'start-test').waitFor();
      assert.equal(await scoreCards(page).count(), 0, 'browser back/forward does not restore a private report');
    }
    if (testCase.name === 'short-touch') {
      await act(page, 'restart-test').tap();
      await questionState(page, 1, 0);
      assert.equal(await modal(page).locator('[aria-pressed=true][data-option-id]').count(), 0);
      assert.equal(await scoreCards(page).count(), 0);
      await choose(page, 1, 5, 'touch');
      await advance(page, 'touch');
      await questionState(page, 2, 1);
      await page.reload();
      await act(page, 'start-test').waitFor();
      assert.equal(await scoreCards(page).count(), 0);
      assert.equal(await act(page, 'resume-test').count(), 0);
    }
    assert.deepEqual(await snapshotStorage(page), before, 'research leaves existing history and unrelated storage unchanged');
    assert.deepEqual(await context.cookies(), cookies);
    assert.deepEqual(writes, [], 'no localStorage or sessionStorage mutations even if later reversed');
    assert.deepEqual([...errors, ...unexpected], []);
    assert.ok(consoleMessages.every(({ type, text }) => type !== 'error' &&
      !/BF50-\d{2}-[1-5]|["']?(?:answers|responses|optionIds|allScores)["']?\s*:/i.test(text)),
    'browser console contains no errors or response-bearing messages');
    assert.ok(traffic.every(r => r.method === 'GET' && !r.body && !r.search), 'research sends no answer-bearing request');
    const apiPaths = [...new Set(traffic.map(r => r.path).filter(path => path.startsWith('/api/')))];
    assert.ok(apiPaths.every(path => ['/api/health', '/api/user/me'].includes(path)), 'no research API or analytics request');
    record('complete research browser journey', {
      viewport: [testCase.width, testCase.height], input: testCase.style, answersSubmitted: itemCount, labels, scores,
      requests: traffic.length, apiPaths, storageWrites: writes.length, consoleMessages: consoleMessages.length,
      invalidOptionAndEdit: testCase.name === 'phone', incompleteFinal: testCase.name === 'narrow',
      reportReload: testCase.name === 'narrow', reportBackForward: testCase.name === 'tablet',
      exitRestartAndReload: testCase.name === 'short-touch', noPrivateActions: true,
    });
    return traffic.map(r => r.path);
  } finally {
    await context.close();
  }
}

async function verifyBoundaries(browser, disabled, enabled, enabledPaths) {
  const page = await browser.newPage();
  try {
    await assertPublicCatalog(page, disabled);
    await assertPublicCatalog(page, enabled);
    assert.ok(researchFiles.every(path => enabledPaths.includes(path)), 'research browser actually requested each resource');
    for (const path of [researchPath, ...researchFiles]) {
      assert.equal((await fetch(enabled.origin + path)).status, 200, 'enabled ' + path);
      assert.equal((await fetch(disabled.origin + path)).status, 404, 'disabled ' + path);
    }
    assert.equal((await fetch(disabled.origin + researchPath + '?research=1')).status, 404);
    await page.goto(enabled.url + 'tests/big-five');
    await heading(page).waitFor();
    assert.match(await heading(page).innerText(), /没有找到|未开放|不可用/);
    assert.equal(await act(page, 'start-test').count(), 0);
    record('opt-in capability and default catalog boundaries', { ordinary, privateFiles: researchFiles, disabledPaths: [researchPath, ...researchFiles] });
  } finally {
    await page.close();
  }
}

async function verifyCoverFailure(browser, site) {
  const page = await browser.newPage({ viewport: { width: 320, height: 600 }, hasTouch: true, isMobile: true });
  try {
    let requests = 0;
    await page.route('**' + researchCover, route => {
      requests++;
      return route.fulfill({ status: 503, body: 'Intentional local artwork fixture' });
    });
    await openIntro(page, site);
    await modal(page).locator('.mq-scale-cover').waitFor({ state: 'detached' });
    await modal(page).getByRole('heading', { name: '方法与使用范围' }).waitFor();
    assert.ok(requests > 0);
    await capture(page, 'short-touch-cover-503');
    await act(page, 'start-test').tap();
    await questionState(page, 1, 0);
    record('research cover failure leaves real intro and first question usable', { viewport: [320, 600], requests, injectedStatus: 503 });
  } finally {
    await page.close();
  }
}

const disabled = await startProductCandidate();
let enabled;
let browser;
try {
  enabled = await startProductCandidate({ enableResearch: true });
  browser = await chromium.launch({
    headless: true,
    ...(process.env.MQ_CHROMIUM_EXECUTABLE ? { executablePath: process.env.MQ_CHROMIUM_EXECUTABLE } : {}),
  });
  const paths = [];
  for (const testCase of viewportCases) paths.push(...await runJourney(browser, enabled, testCase));
  await verifyBoundaries(browser, disabled, enabled, paths);
  await verifyCoverFailure(browser, enabled);
} finally {
  await browser?.close();
  await enabled?.close();
  await disabled.close();
}
