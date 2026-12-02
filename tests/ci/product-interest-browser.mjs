import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTEREST_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const output = process.env.MQ_INTEREST_EVIDENCE_DIR;
if (output) await mkdir(output, { recursive: true });

const route = '/candidate/research/career-interests/';
const ipipRoute = '/candidate/research/big-five/';
const file = '/js/productCareerInterests.js';
const shared = ['/js/productScale.js', '/js/productScaleView.js', '/css/product-scale.css'];
const ordinary = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
const dimensionIds = ['realistic', 'investigative', 'artistic', 'social', 'enterprising', 'conventional'];
const mixed = [...'114535123255231455'].map(Number);
const cases = [
  ['desktop', 1440, 900, 'keyboard', Array(18).fill(3), Array(6).fill(9)],
  ['tablet', 768, 1024, 'touch', Array(18).fill(1), Array(6).fill(3)],
  ['phone', 390, 844, 'touch', Array(18).fill(5), Array(6).fill(15)],
  ['narrow', 320, 780, 'touch', mixed, [4, 6, 8, 11, 13, 15]],
  ['short', 320, 600, 'touch', mixed, [4, 6, 8, 11, 13, 15]],
];

const modal = page => page.locator('#modal-content');
const action = (page, name) => modal(page).locator(`[data-action="${name}"]`).first();
const option = (page, item, value) => modal(page).locator(`[data-option-id="CI18-${String(item).padStart(2, '0')}-${value}"]`);
const scores = page => modal(page).locator('[data-scale-dimension]');

function success(check, details) {
  console.log(JSON.stringify({ check, result: 'pass', ...details }));
}

async function picture(page, name) {
  if (output) await page.screenshot({ path: join(output, name + '.png'), animations: 'disabled' });
}

async function fit(page) {
  const measured = await page.evaluate(() => {
    const d = document.documentElement;
    const m = document.getElementById('modal-content');
    return [d.clientWidth, d.scrollWidth, m.clientWidth, m.scrollWidth];
  });
  assert.ok(measured[1] <= measured[0] + 1 && measured[3] <= measured[2] + 1, measured.join(','));
}

async function operate(page, button, input, key = 'Enter') {
  if (input === 'touch') return button.tap();
  for (let step = 0; step < 16; step++) {
    if (await button.evaluate(node => node === document.activeElement)) {
      assert.ok(await button.evaluate(node => node.matches(':focus-visible')));
      await page.keyboard.press(key);
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('Keyboard cannot reach: ' + await button.innerText());
}

async function position(page, item, count) {
  const current = modal(page).locator('[data-quiz-current]');
  await current.waitFor();
  assert.equal(await current.innerText(), String(item));
  assert.deepEqual(await modal(page).locator('#candidate-progress').evaluate(node => [node.value, node.max]), [count, 18]);
}

async function missing(page, item) {
  await action(page, 'next-question').tap({ position: { x: 8, y: 17 } });
  assert.match(await modal(page).getByRole('alert').innerText(), /选|回答|作答/);
  assert.equal(await scores(page).count(), 0);
  await position(page, item, item - 1);
}

async function changeAndValidate(page) {
  const invalid = option(page, 1, 1);
  const normal = await invalid.getAttribute('data-option-index');
  await invalid.evaluate(button => button.dataset.optionIndex = '99');
  await invalid.tap();
  assert.equal(await invalid.getAttribute('aria-pressed'), 'false');
  await invalid.evaluate((button, value) => button.dataset.optionIndex = value, normal);
  await action(page, 'next-question').tap({ position: { x: 8, y: 17 } });
  await position(page, 1, 0);
  assert.match(await modal(page).getByRole('alert').innerText(), /选|回答|作答/);
  await option(page, 1, 2).tap();
  await action(page, 'next-question').tap();
  await position(page, 2, 1);
  await action(page, 'go-back').tap();
  await position(page, 1, 1);
  assert.equal(await option(page, 1, 2).getAttribute('aria-pressed'), 'true');
}

async function rapidAndCanceledExit(page) {
  await option(page, 1, 4).tap();
  const next = action(page, 'next-question');
  await next.scrollIntoViewIfNeeded();
  const bounds = await next.boundingBox();
  const point = [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2];
  await page.touchscreen.tap(...point);
  await page.touchscreen.tap(...point);
  await position(page, 2, 1);
  await action(page, 'close-modal').tap();
  const dialogue = page.getByRole('alertdialog');
  await dialogue.locator('[data-confirm="cancel"]').tap();
  await position(page, 2, 1);
  await action(page, 'go-back').tap();
  await position(page, 1, 1);
}

async function storage(page) {
  return page.evaluate(async () => ({
    local: Object.entries(localStorage), session: Object.entries(sessionStorage),
    index: (await indexedDB.databases()).map(db => db.name), caches: await caches.keys(),
  }));
}

async function privacy(page) {
  assert.equal(await modal(page).locator('input,textarea,[data-action="candidate-save"],[data-action="candidate-draft"],[data-action*="share"],[data-action*="download"]').count(), 0);
  const url = new URL(page.url());
  assert.equal(url.search + url.hash, '');
}

async function readReport(page, expected) {
  await scores(page).nth(5).waitFor();
  assert.deepEqual(await scores(page).evaluateAll(rows => rows.map(row => row.dataset.scaleDimension)), dimensionIds);
  for (const [index, expectedScore] of expected.entries()) {
    const row = scores(page).nth(index);
    assert.equal(await row.locator('[data-scale-score]').getAttribute('data-scale-score'), String(expectedScore));
    assert.match(await row.ariaSnapshot(), new RegExp('\\b' + expectedScore + '\\b'));
    assert.deepEqual(await row.locator('meter').evaluate(node => [node.min, node.max, node.value]), [3, 15, expectedScore]);
  }
  assert.equal(await modal(page).locator('.mq-scale-dimension-text').count(), 6);
  const trial = modal(page).locator('.mq-scale-intro-head .mq-lead');
  assert.match(await trial.innerText(), /试十分钟.*哪一步还想接着做/);
  assert.ok(await trial.evaluate(node => node.getBoundingClientRect().bottom <= innerHeight), 'the short trial is visible above the fold');
  assert.match(await modal(page).locator('.mq-scale-results > p').innerText(), /可试可不试.*9 分.*不同的作答组合.*9 分/);
  const nextStep = await modal(page).locator('.mq-scale-reading > p').innerText();
  assert.match(nextStep, /两个方向.*分别做十分钟/);
  assert.match(nextStep, /问做过的人平时有哪些具体任务.*试其中一步/);
  const copy = await modal(page).innerText();
  assert.match(copy, /原始分/);
  assert.match(copy, /(?:行业|招聘|录用|胜任|能力)/);
  assert.match(copy, /兴趣|活动/);
  assert.doesNotMatch(copy, /\d+\s*%|五个维度|IPIP|好于|超越/);
  await privacy(page);
}

async function journey(browser, site, config) {
  const [name, width, height, input, answers, expected] = config;
  const context = await browser.newContext({ viewport: { width, height }, isMobile: input === 'touch', hasTouch: input === 'touch', reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto(site.url);
    await page.evaluate(() => {
      localStorage.setItem('mq-existing-fixture', 'synthetic');
      sessionStorage.setItem('mq-existing-fixture', 'tab');
    });
    const prior = await storage(page);
    const cookies = await context.cookies();
    const errors = [];
    const calls = [];
    const writes = [];
    await context.exposeBinding('interestStorageProbe', (_source, method) => writes.push(method));
    await context.addInitScript(() => {
      for (const name of ['clear', 'setItem', 'removeItem']) {
        const original = Storage.prototype[name];
        Storage.prototype[name] = function (...args) {
          void globalThis.interestStorageProbe(name);
          return Reflect.apply(original, this, args);
        };
      }
    });
    await context.route('**/*', request => {
      if (new URL(request.request().url()).origin === site.origin) return request.continue();
      errors.push('off-origin request');
      return request.abort();
    });
    page.on('request', req => {
      const url = new URL(req.url());
      calls.push([url.pathname, req.method(), url.search, req.postData()]);
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('download', () => errors.push('unexpected download'));
    assert.equal((await page.goto(site.origin + route))?.status(), 200);
    await action(page, 'start-test').waitFor();
    assert.match(await modal(page).innerText(), /18\s*题/);
    assert.match(await modal(page).locator('.mq-scale-intro-head .mq-lead').innerText(),
      /课程项目、志愿任务.*了解一类工作/);
    assert.ok(await modal(page).getByText('报告分别说明你对六类活动的尝试意愿，并给出每类活动的试做建议。', { exact: true }).isVisible());
    assert.doesNotMatch(await modal(page).innerText(), /IPIP|大五|从官方英文独立翻译/);
    assert.doesNotMatch(await modal(page).innerText(), /预计用时/);
    await privacy(page);
    await fit(page);
    await picture(page, `${name}-intro`);
    await operate(page, action(page, 'start-test'), input);
    await position(page, 1, 0);
    assert.deepEqual((await modal(page).locator('[data-option-id]').allTextContents()).map(label => label.trim()),
      ['很不想尝试', '不太想尝试', '可试可不试', '比较想尝试', '很想尝试']);
    if (name === 'phone') {
      await option(page, 1, 5).tap();
      await action(page, 'close-modal').tap();
      await page.getByRole('alertdialog').locator('[data-confirm="exit"]').tap();
      await page.waitForURL(site.url);
      await page.goto(site.origin + route);
      await action(page, 'start-test').tap();
      await position(page, 1, 0);
      assert.equal(await modal(page).locator('[aria-pressed="true"]').count(), 0);
      await changeAndValidate(page);
    }
    if (name === 'short') await rapidAndCanceledExit(page);

    for (const [index, value] of answers.entries()) {
      await position(page, index + 1, index === 0 && ['phone', 'short'].includes(name) ? 1 : index);
      assert.equal(await modal(page).locator('[data-option-id]').count(), 5);
      if (name === 'narrow' && index === 17) await missing(page, 18);
      await operate(page, option(page, index + 1, value), input, 'Space');
      assert.equal(await option(page, index + 1, value).getAttribute('aria-pressed'), 'true');
      await fit(page);
      if (index === 0 || index === 17) await picture(page, `${name}-q${index + 1}`);
      await operate(page, action(page, 'next-question'), input);
    }
    await readReport(page, expected);
    await fit(page);
    await picture(page, `${name}-report`);
    if (name === 'tablet') {
      await page.goBack();
      await page.waitForURL(site.url);
      await page.goForward();
      await action(page, 'start-test').waitFor();
    } else if (name === 'short') {
      await action(page, 'restart-test').tap();
      await position(page, 1, 0);
      await page.reload();
      await action(page, 'start-test').waitFor();
    } else {
      await operate(page, action(page, 'close-modal'), input);
      await page.waitForURL(site.url);
    }
    assert.equal(await scores(page).count(), 0);
    assert.deepEqual(await storage(page), prior);
    assert.deepEqual(await context.cookies(), cookies);
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    assert.ok(calls.every(([path, method, search, body]) => !path.startsWith('/api/') && !path.includes('productBigFive') && method === 'GET' && !search && body === null));
    success('completed career interests', { viewport: [width, height], input, items: 18, dimensionRaw: expected, sameOriginStatic: calls.length, apiCalls: 0, storageWrites: writes.length });
  } finally {
    await context.close();
  }
}

async function boundaries(browser, modes) {
  const page = await browser.newPage();
  try {
    for (const [index, site] of modes.entries()) {
      const career = index === 1 || index === 3;
      const ipip = index === 2 || index === 3;
      for (const path of [route, file]) assert.equal((await fetch(site.origin + path)).status, career ? 200 : 404);
      for (const path of shared) assert.equal((await fetch(site.origin + path)).status, career || ipip ? 200 : 404);
      for (const path of [ipipRoute, '/js/productBigFiveItems.js']) assert.equal((await fetch(site.origin + path)).status, ipip ? 200 : 404);
      await page.goto(site.url);
      const cards = page.locator('#test-cards-grid [data-test-id]');
      await cards.nth(4).waitFor();
      assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => node.dataset.testId)), ordinary);
      assert.equal(await page.locator('a[href*="/candidate/research/"]').count(), 0);
    }
    success('career uses shared scale resources with separate opt-in and bank', { modes: modes.length, defaultCatalog: ordinary.length });
  } finally {
    await page.close();
  }
}

const modes = [];
let browser;
try {
  for (const flags of [{}, { enableCareer: true }, { enableResearch: true }, { enableResearch: true, enableCareer: true }]) {
    modes.push(await startProductCandidate(flags));
  }
  browser = await engine.launch({ headless: true, executablePath });
  await boundaries(browser, modes);
  for (const config of cases) await journey(browser, modes[1], config);
} finally {
  await browser?.close();
  await Promise.all(modes.map(site => site.close()));
}
