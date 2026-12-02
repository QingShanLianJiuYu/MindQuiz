import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json')
  : import.meta.url);
const { chromium } = requireBrowser('playwright');
const output = process.env.MQ_MEMORY_EVIDENCE_DIR;
if (output) await mkdir(output, { recursive: true });

const route = '/candidate/research/sequence-memory/';
const files = ['/css/product-memory.css', '/js/productMemory.js', '/js/productMemoryContent.js',
  '/js/productMemoryView.js', '/js/productMemoryController.js'];
const targets = ['649', '397', '5817', '75213', '86624'];
const wrong = ['111', '111', '2222', '44444', '11111'];
const mixed = ['649', '379', '8888', '75213', '86264'];
const defaults = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
const views = [
  { label: 'desktop', width: 1440, height: 900, keyboard: true, answers: targets, expected: [20, 5] },
  { label: 'tablet', width: 768, height: 1024, answers: wrong, expected: [0, 0] },
  { label: 'phone', width: 390, height: 844, answers: mixed, expected: [13, 2] },
  { label: 'narrow', width: 320, height: 780, answers: mixed, expected: [13, 2] },
  { label: 'short', width: 320, height: 600, answers: targets, expected: [20, 5] },
];

const root = page => page.locator('main[data-memory-research]');
const action = (page, name) => root(page).locator(`[data-action="memory-${name}"]`).first();
const digit = (page, id) => root(page).locator(`[data-digit="${id}"]`);
const heading = page => root(page).locator('[data-memory-heading]');

function passed(check, details) {
  console.log(JSON.stringify({ check, result: 'pass', ...details }));
}

async function picture(page, name) {
  if (output) await page.screenshot({ path: join(output, name + '.png'), animations: 'disabled' });
}

async function stage(page, phase) {
  await page.locator(`main[data-memory-research][data-memory-stage="${phase}"]`).waitFor();
  if (phase !== 'study') assert.equal(await root(page).locator('[data-memory-stimulus]').count(), 0);
}

async function fit(page) {
  const [width, scroll] = await page.evaluate(() => [document.documentElement.clientWidth, document.documentElement.scrollWidth]);
  assert.ok(scroll <= width + 1, 'page must fit viewport: ' + [width, scroll]);
}

async function operate(page, control, keyboard) {
  if (!keyboard) return control.tap();
  for (let step = 0; step <= 18; ++step) {
    if (await control.evaluate(node => node === document.activeElement)) {
      assert.ok(await control.evaluate(node => node.matches(':focus-visible')));
      await page.keyboard.press('Enter');
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('keyboard did not reach ' + await control.innerText());
}

async function positions(page) {
  return (await root(page).locator('[data-memory-positions] [data-memory-value]').allTextContents()).join('').replaceAll('·', '');
}

async function stimulus(page) {
  return (await root(page).locator('[data-memory-stimulus] [data-memory-value]').allTextContents()).join('');
}

async function readCount(scope, key) {
  return Number((await scope.locator(`[data-memory-${key}]`).innerText()).match(/\d+/)?.[0]);
}

async function snapshot(page) {
  return page.evaluate(async () => ({
    local: Object.entries(localStorage), session: Object.entries(sessionStorage),
    cache: await caches.keys(), indexed: (await indexedDB.databases()).map(database => database.name),
  }));
}

async function syntheticVisibility(page, hidden) {
  await page.evaluate(value => {
    const original = Object.getOwnPropertyDescriptor(document, 'hidden');
    Object.defineProperty(document, 'hidden', { configurable: true, value });
    document.dispatchEvent(new Event('visibilitychange'));
    if (original) Object.defineProperty(document, 'hidden', original);
    else delete document.hidden;
  }, hidden);
}

async function checkCovered(page, keyboard, expected) {
  const secondTab = await page.context().newPage();
  await secondTab.bringToFront();
  const actualVisibility = await page.evaluate(() => document.hidden);
  if (!actualVisibility) await syntheticVisibility(page, true);
  await stage(page, 'covered');
  await secondTab.close();
  await page.bringToFront();
  await stage(page, 'covered');
  await operate(page, action(page, 'resume'), keyboard);
  await stage(page, 'study');
  assert.equal(await stimulus(page), expected);
  return actualVisibility ? 'real tab switching' : 'controlled visibilitychange; live navigation separately tested';
}

async function checkFeedback(scope, expected, supplied) {
  const flags = await scope.locator('[data-memory-position-match]').evaluateAll(rows => rows.map(row => row.dataset.memoryPositionMatch));
  assert.deepEqual(flags, [...expected].map((number, index) => String(number === supplied[index])));
  const differences = [...expected].flatMap((number, index) => number === supplied[index] ? [] : [index + 1]);
  const summary = scope.locator('..').locator('[data-memory-differences]');
  assert.equal(await summary.count(), differences.length > 0 ? 1 : 0, 'different positions are named before the table');
  if (differences.length) {
    assert.equal(await summary.innerText(), `与原顺序不同的位置是第 ${differences.join('、')} 位。`);
  }

  const rows = await scope.locator('tbody tr').evaluateAll(nodes => nodes.map(node => [...node.querySelectorAll('td')].map(cell => cell.textContent.trim())));
  for (const [index, cells] of rows.entries()) {
    assert.ok(cells.includes(expected[index]) && cells.includes(supplied[index]), 'the row explains the expected and entered digit');
  }
}

async function shortExitCheck(page, site) {
  await action(page, 'exit').tap();
  const dialog = page.locator('dialog[open]');
  await dialog.getByRole('button', { name: '继续练习' }).tap();
  await stage(page, 'recall');
  assert.equal(await positions(page), '');
  await action(page, 'exit').tap();
  await dialog.getByRole('button', { name: '退出并清除' }).tap();
  await page.waitForURL(site.url);
  await page.goBack();
  await stage(page, 'intro');
  await action(page, 'begin').tap();
  await stage(page, 'study');
  await action(page, 'cover').tap();
  await stage(page, 'recall');
  assert.equal(await positions(page), '');
}

async function journey(browser, site, testCase) {
  const { label, width, height, answers, expected, keyboard } = testCase;
  const context = await browser.newContext({ viewport: { width, height }, isMobile: !keyboard, hasTouch: !keyboard, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto(site.url);
    await page.evaluate(() => {
      localStorage.setItem('mq-memory-fixture', 'prior content');
      sessionStorage.setItem('mq-memory-fixture', 'prior tab');
    });
    const before = await snapshot(page);
    const cookies = await context.cookies();
    const changes = [];
    const traffic = [];
    const errors = [];
    await context.exposeBinding('captureMemoryStorage', (_source, method) => changes.push(method));
    await context.addInitScript(() => {
      for (const name of ['setItem', 'removeItem', 'clear']) {
        const original = Storage.prototype[name];
        Storage.prototype[name] = function (...args) {
          void globalThis.captureMemoryStorage(name);
          return Reflect.apply(original, this, args);
        };
      }
    });
    await context.route('**/*', req => {
      if (new URL(req.request().url()).origin !== site.origin) {
        errors.push('unexpected cross-origin resource');
        return req.abort();
      }
      return req.continue();
    });
    page.on('request', req => {
      const url = new URL(req.url());
      traffic.push([url.pathname, req.method(), url.search, req.postData()]);
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', event => { if (event.type() === 'error') errors.push(event.text()); });
    page.on('download', () => errors.push('unexpected export'));

    assert.equal((await page.goto(site.origin + route))?.status(), 200);
    await stage(page, 'intro');
    assert.match(await page.title(), /数字顺序练习 · MindQuiz 心测/);
    assert.match(await root(page).innerText(), /不限时/);
    await fit(page);
    await picture(page, label + '-intro');
    const intro = await root(page).innerText();
    await operate(page, action(page, 'begin'), keyboard);
    let visibility = null;

    for (const [index, answer] of answers.entries()) {
      await stage(page, 'study');
      assert.equal(await stimulus(page), targets[index]);
      await fit(page);
      if (index === 0) await picture(page, label + '-study');
      if (label === 'phone' && index === 0) visibility = await checkCovered(page, keyboard, targets[index]);
      const cover = action(page, 'cover');
      if (label === 'short' && index === 0) {
        await cover.scrollIntoViewIfNeeded();
        const location = await cover.boundingBox();
        const point = [location.x + location.width / 2, location.y + location.height / 2];
        await page.touchscreen.tap(...point);
        await page.touchscreen.tap(...point);
      } else {
        await operate(page, cover, keyboard);
      }
      await stage(page, 'recall');
      assert.equal(await positions(page), '');
      assert.equal(await digit(page, '1').getAttribute('aria-disabled'), 'false');
      await fit(page);
      if (index === 0) {
        await picture(page, label + '-recall');
        if (label === 'narrow') {
          const submit = action(page, 'submit');
          assert.equal(await submit.isDisabled(), true);
          await submit.scrollIntoViewIfNeeded();
          const box = await submit.boundingBox();
          await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
          await stage(page, 'recall');
          assert.equal(await positions(page), '');
        }
        if (label === 'short') await shortExitCheck(page, site);
      }
      if (label === 'phone' && index === 0) {
        await digit(page, '3').tap();
        await digit(page, '2').tap();
        assert.equal(await positions(page), '32');
        await action(page, 'backspace').tap();
        assert.equal(await positions(page), '3');
        await action(page, 'clear').tap();
        assert.equal(await positions(page), '');
      }
      for (const id of answer) {
        if (keyboard) await page.keyboard.press(id);
        else await digit(page, id).tap();
      }
      assert.equal(await positions(page), answer);
      if (keyboard && index === 0) {
        for (const nextAction of ['backspace', 'clear', 'submit']) {
          await page.keyboard.press('Tab');
          assert.ok(await action(page, nextAction).evaluate(node => node === document.activeElement),
            'the filled keypad stays out of the sequential tab order');
        }
        await page.keyboard.press('Backspace');
        assert.ok(await action(page, 'submit').isDisabled());
        assert.ok(await root(page).locator('[data-digit]').evaluateAll(keys => keys.every(key => key.tabIndex === 0)));
        await page.keyboard.press(answer.at(-1));
        assert.equal(await positions(page), answer);
      }
      if (index === 4 && (label === 'short' || keyboard)) {
        if (keyboard) await page.keyboard.press('1');
        else await digit(page, '1').tap({ force: true });
        assert.equal(await positions(page), answer, 'full sequence refuses one extra digit');
      }
      await operate(page, action(page, 'submit'), keyboard);
      await stage(page, 'feedback');
      await checkFeedback(root(page).locator('[data-memory-feedback]'), targets[index], answer);
      if (index === 4) await picture(page, label + '-feedback');
      await operate(page, action(page, 'next'), keyboard);
    }
    await stage(page, 'summary');
    await fit(page);
    await picture(page, label + '-report');
    const report = root(page);
    assert.equal(await readCount(report, 'correct-positions'), expected[0]);
    assert.equal(await readCount(report, 'exact-rounds'), expected[1]);
    assert.equal(await readCount(report, 'total-positions'), 20);
    assert.equal(await readCount(report, 'total-rounds'), 5);
    assert.equal(await report.locator('[data-memory-review]').count(), 5);
    const reviewIndex = Math.max(0, answers.findIndex((answer, index) => answer !== targets[index]));
    const quickReview = root(page).getByRole('button', { name: `核对第 ${reviewIndex + 1} 轮`, exact: true });
    assert.equal(await quickReview.count(), 1, 'report gives the reader a direct path to the suggested round review');
    const bounds = await quickReview.boundingBox();
    assert.ok(bounds?.height >= 44 && bounds.y >= 0 && bounds.y + bounds.height <= height,
      'the suggested round review has a first-screen touch target');
    const review = report.locator('[data-memory-review]').nth(reviewIndex);
    const heading = review.locator(':scope > summary');
    const reportUrl = page.url();
    await operate(page, quickReview, keyboard);
    assert.ok(await heading.evaluate(node => node === document.activeElement));
    assert.equal(await review.getAttribute('open'), '');
    await heading.press('Enter');
    assert.equal(await review.getAttribute('open'), null);
    await quickReview.click();
    assert.equal(await review.getAttribute('open'), '');
    assert.ok(await heading.evaluate(node => node === document.activeElement));
    assert.equal(page.url(), reportUrl, 'report review leaves the visitor URL untouched');
    assert.equal(await action(page, 'restart').innerText(), '用同一组数字再练');
    await checkFeedback(review.locator('[data-memory-feedback]'), targets[reviewIndex], answers[reviewIndex]);
    await picture(page, label + '-suggested-review');
    assert.match(intro, /把原来的数字和你的输入逐位对照/);
    assert.equal(await report.locator('input,textarea,[contenteditable],[data-action*="share"],[data-action*="save"]').count(), 0);
    const url = new URL(page.url());
    assert.equal(url.search + url.hash, '');
    if (label === 'short') {
      await action(page, 'restart').tap();
      await stage(page, 'study');
      await action(page, 'cover').tap();
      await digit(page, '6').tap();
      await page.reload();
    } else if (label === 'tablet') {
      await page.goBack();
      await page.waitForURL(site.url);
      await page.goForward();
    } else {
      await page.reload();
    }
    await stage(page, 'intro');
    assert.deepEqual(await snapshot(page), before);
    assert.deepEqual(await context.cookies(), cookies);
    assert.deepEqual(changes, []);
    assert.deepEqual(errors, []);
    assert.ok(traffic.every(([path, method, query, body]) => !path.startsWith('/api/') && method === 'GET' && !query && body === null));
    assert.ok(files.every(path => traffic.some(row => row[0] === path)));
    passed('complete ordered-memory practice', { viewport: [width, height], input: keyboard ? 'keyboard' : 'touch',
      rounds: 5, correctPositions: expected[0], exactRounds: expected[1], visibility, staticGets: traffic.length, storageWrites: changes.length, apiRequests: 0 });
  } finally {
    await context.close();
  }
}

async function isolation(browser, defaultSite, enabled, mixedSite) {
  const page = await browser.newPage();
  try {
    for (const [site, allowed] of [[defaultSite, false], [enabled, true], [mixedSite, true]]) {
      for (const path of [route, ...files]) assert.equal((await fetch(site.origin + path)).status, allowed ? 200 : 404);
      await page.goto(site.url);
      const cards = page.locator('#test-cards-grid [data-test-id]');
      await cards.nth(4).waitFor();
      assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => node.dataset.testId)), defaults);
      assert.equal(await page.locator('a[href*="/candidate/research/"]').count(), 0);
    }
    assert.equal((await fetch(mixedSite.origin + '/candidate/research/big-five/')).status, 200);
    assert.equal((await fetch(mixedSite.origin + '/candidate/research/logic-challenge/')).status, 200);
    assert.equal((await fetch(enabled.origin + '/candidate/research/logic-challenge/')).status, 404);
    assert.equal((await fetch(enabled.origin + '/candidate/research/big-five/')).status, 404);
    passed('memory research is independently opt-in', { defaultCatalog: defaults.length, protectedResources: files.length });
  } finally {
    await page.close();
  }
}

async function unavailable(browser, site) {
  const page = await browser.newPage({ viewport: { width: 320, height: 600 }, isMobile: true, hasTouch: true });
  const pattern = '**/js/productMemoryController.js';
  try {
    await page.route(pattern, req => req.fulfill({ status: 503, body: 'controlled module failure' }));
    await page.goto(site.origin + route);
    const alert = page.getByRole('alert');
    await alert.waitFor();
    assert.equal(await alert.getByRole('heading').evaluate(node => node === document.activeElement), true);
    await picture(page, 'short-unavailable');
    await page.unroute(pattern);
    const navigation = page.waitForNavigation();
    await page.getByRole('button', { name: '刷新页面' }).tap();
    await navigation;
    await stage(page, 'intro');
    passed('memory startup recovers after module 503', { device: [320, 600] });
  } finally {
    await page.close();
  }
}

const sites = [];
let browser;
try {
  for (const flags of [{}, { enableMemory: true }, { enableMemory: true, enableLogic: true, enableResearch: true }]) {
    sites.push(await startProductCandidate(flags));
  }
  browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
  await isolation(browser, ...sites);
  for (const testCase of views) await journey(browser, sites[1], testCase);
  await unavailable(browser, sites[1]);
} finally {
  await browser?.close();
  await Promise.all(sites.map(site => site.close()));
}
