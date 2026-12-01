import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium } = requireBrowser('playwright');
const evidence = process.env.MQ_DECISION_CHECKLIST_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });

const path = '/candidate/research/decision-checklist/';
const files = ['/js/productDecisionChecklist.js', '/js/productDecisionChecklistContent.js', '/css/product-decision-checklist.css'];
const ordinary = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
const expected = [
  ['DCU-01-time', /试摆一轮/, /把三件放回原处/],
  ['DCU-02-materials', /每件是否都有明确的归还时段/, /时段查不到，就先放原位/],
  ['DCU-03-others', /一位愿意帮忙/, /问一位就停/],
  ['DCU-04-restore', /逐一指认/, /就先不移动/],
];
const cases = [
  ['desktop', 1440, 900, true, 0], ['tablet', 768, 1024, false, 1], ['phone', 390, 844, false, 2],
  ['narrow', 320, 780, false, 3], ['short', 320, 600, false, 0],
];

const root = page => page.locator('main[data-decision-checklist]');
const act = (page, name) => root(page).locator(`[data-action="decision-${name}"]`).first();

function pass(check, details) {
  console.log(JSON.stringify({ check, result: 'pass', ...details }));
}

async function stage(page, stageName) {
  await page.locator(`main[data-decision-checklist][data-decision-stage="${stageName}"]`).waitFor();
  const [width, scroll] = await page.evaluate(() => [document.documentElement.clientWidth, document.documentElement.scrollWidth]);
  assert.ok(scroll <= width + 1);
  if (stageName === 'choose') assert.equal(await root(page).locator('[data-decision-check]').count(), 0);
}

async function operate(page, node, key) {
  if (!key) return node.tap();
  for (let step = 0; step < 14; step++) {
    if (await node.evaluate(el => el === document.activeElement)) {
      assert.ok(await node.evaluate(el => el.matches(':focus-visible')));
      await page.keyboard.press('Enter');
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('Keyboard cannot reach ' + await node.innerText());
}

async function capture(page, tag) {
  if (evidence) await page.screenshot({ path: join(evidence, tag + '.png'), animations: 'disabled' });
}

async function snapshot(page) {
  return page.evaluate(async () => ({
    local: Object.entries(localStorage), session: Object.entries(sessionStorage),
    databases: (await indexedDB.databases()).map(db => db.name), cache: await caches.keys(),
  }));
}

async function journey(browser, site, testCase) {
  const [name, width, height, keyboard, selection] = testCase;
  const [id, action, stop] = expected[selection];
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: !keyboard, isMobile: !keyboard, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto(site.url);
    await page.evaluate(() => {
      localStorage.setItem('decision-earlier-test', 'synthetic');
      sessionStorage.setItem('decision-earlier-state', 'synthetic');
    });
    const before = await snapshot(page);
    const cookies = await context.cookies();
    const errors = [];
    const requests = [];
    const writes = [];
    await context.exposeBinding('decisionStorageWrite', (_source, method) => writes.push(method));
    await context.addInitScript(() => {
      for (const method of ['clear', 'setItem', 'removeItem']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (...args) {
          void globalThis.decisionStorageWrite(method);
          return Reflect.apply(original, this, args);
        };
      }
    });
    await context.route('**/*', request => {
      if (new URL(request.request().url()).origin === site.origin) return request.continue();
      errors.push('off-origin request');
      return request.abort();
    });
    page.on('request', request => {
      const url = new URL(request.url());
      requests.push([url.pathname, request.method(), url.search, request.postData()]);
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('download', () => errors.push('unexpected export'));
    assert.equal((await page.goto(site.origin + path))?.status(), 200);
    await stage(page, 'choose');
    assert.equal(await root(page).locator('[data-decision-option]').count(), 4);
    const staticChecklist = root(page).locator('[data-decision-static]');
    await operate(page, staticChecklist.locator('summary'), keyboard);
    assert.equal(await staticChecklist.locator('li').count(), 4);
    assert.equal(await staticChecklist.getAttribute('open'), '');
    await capture(page, name + '-static');
    await operate(page, staticChecklist.locator('summary'), keyboard);
    const selected = root(page).locator(`[data-decision-option="${id}"]`);
    if (name === 'phone') {
      await selected.evaluate(button => button.dataset.decisionOption = 'unknown-case');
      await root(page).locator('[data-decision-option="unknown-case"]').tap();
      await stage(page, 'choose');
      await root(page).locator('[data-decision-option="unknown-case"]').evaluate((button, id) => button.dataset.decisionOption = id, id);
    }
    if (name === 'short') {
      await selected.scrollIntoViewIfNeeded();
      const box = await selected.boundingBox();
      const point = [box.x + box.width / 2, box.y + box.height / 2];
      await page.touchscreen.tap(...point);
      await page.touchscreen.tap(...point);
    } else {
      await operate(page, selected, keyboard);
    }
    await stage(page, 'checklist');
    assert.match(await root(page).locator('[data-decision-check]').innerText(), action);
    assert.match(await root(page).locator('[data-decision-stop]').innerText(), stop);
    assert.equal(await root(page).locator('input,textarea,[contenteditable],[data-action*="share"],[data-action*="save"]').count(), 0);
    assert.equal(new URL(page.url()).search + new URL(page.url()).hash, '');
    await capture(page, name + '-checklist');
    if (name === 'tablet') {
      await page.goBack();
      await page.waitForURL(site.url);
      await page.goForward();
    } else if (name === 'short') {
      await page.reload();
    } else {
      await operate(page, act(page, 'clear'), keyboard);
    }
    await stage(page, 'choose');
    assert.equal(await staticChecklist.getAttribute('open'), null);
    assert.deepEqual(await snapshot(page), before);
    assert.deepEqual(await context.cookies(), cookies);
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    assert.ok(requests.every(([route, method, query, body]) => !route.startsWith('/api/') && method === 'GET' && !query && body === null));
    pass('one selected uncertainty gives a concrete check and stop', { viewport: [width, height], input: keyboard ? 'keyboard' : 'touch',
      caseId: id, staticQuestions: 4, actualClearing: true, requests: requests.length, apiRequests: 0, storageWrites: writes.length });
  } finally {
    await context.close();
  }
}

async function boundaries(browser, disabled, enabled) {
  const page = await browser.newPage();
  try {
    for (const [site, expectedStatus] of [[disabled, 404], [enabled, 200]]) {
      for (const route of [path, ...files]) assert.equal((await fetch(site.origin + route)).status, expectedStatus);
      await page.goto(site.url);
      const cards = page.locator('#test-cards-grid [data-test-id]');
      await cards.nth(4).waitFor();
      assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => node.dataset.testId)), ordinary);
    }
    pass('decision checklist is separately gated', { defaultCatalogSize: ordinary.length, gatedResources: files.length });
  } finally {
    await page.close();
  }
}

const disabled = await startProductCandidate();
let enabled;
let browser;
try {
  enabled = await startProductCandidate({ enableDecisionChecklist: true });
  browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
  await boundaries(browser, disabled, enabled);
  for (const testCase of cases) await journey(browser, enabled, testCase);
} finally {
  await browser?.close();
  await enabled?.close();
  await disabled.close();
}
