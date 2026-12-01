import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium } = requireBrowser('playwright');
const entries = [
  {
    name: 'decision-checklist', url: 'decisionChecklistUrl', module: '/js/productDecisionChecklist.js',
    before: '[data-decision-stage="choose"]', action: '[data-decision-option="DCU-01-time"]',
    after: '[data-decision-stage="checklist"]',
  },
  {
    name: 'pair-planning', url: 'pairPlanUrl', module: '/js/productPairPlanController.js',
    before: '[data-pair-stage="intro"]', action: '[data-action="pair-begin"]', after: '[data-pair-stage="handoff"]',
  },
  {
    name: 'sequence-memory', url: 'memoryUrl', module: '/js/productMemoryController.js',
    before: '[data-memory-stage="intro"]', action: '[data-action="memory-begin"]', after: '[data-memory-stage="study"]',
  },
];
const catalogIds = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
const controllers = new Set(entries.map(entry => entry.module));

function pass(check, detail = {}) {
  console.log(JSON.stringify({ check, result: 'pass', ...detail }));
}

async function isolatedPage(browser, site, usePage, mobile = false) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 320, height: 600 } : { width: 1280, height: 900 },
    hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce',
  });
  try {
    const page = await context.newPage();
    const requests = [];
    const errors = [];
    page.on('request', request => requests.push(new URL(request.url()).pathname));
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => (
      new URL(route.request().url()).origin === site.origin ? route.continue() : route.abort()
    ));
    await usePage(page, requests);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const sites = [];
let browser;
try {
  const optedIn = await startProductCandidate({ enableDecisionChecklist: true, enablePairPlan: true, enableMemory: true });
  sites.push(optedIn);
  const decisionOnly = await startProductCandidate({ enableDecisionChecklist: true });
  sites.push(decisionOnly);
  browser = await chromium.launch({ executablePath: process.env.MQ_CHROMIUM_EXECUTABLE, headless: true });
  for (const entry of entries) {
    await isolatedPage(browser, optedIn, async (page, requests) => {
      assert.equal((await page.goto(optedIn[entry.url])).status(), 200);
      await page.locator(entry.before).waitFor();
      await page.locator(entry.action).click();
      await page.locator(entry.after).waitFor();
      assert.deepEqual(requests.filter(path => controllers.has(path)), [entry.module]);
      assert.equal(requests.some(path => path.startsWith('/api/')), false);
      pass('only the selected standalone controller loads and mounts', { feature: entry.name });
    });
  }

  await isolatedPage(browser, optedIn, async (page, requests) => {
    await page.goto(optedIn.url);
    const cards = page.locator('#test-cards-grid .mq-test');
    await cards.nth(4).waitFor();
    assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => node.dataset.testId)), catalogIds);
    assert.deepEqual(requests.filter(path => controllers.has(path)), []);
    assert.equal(await page.locator('head meta[name="keywords"]').count(), 0);
    assert.equal(await page.locator('head link[rel="canonical"], head meta[property="og:url"]').count(), 0);
    pass('ordinary catalog does not load standalone controllers', { cards: catalogIds.length });
  });

  await isolatedPage(browser, decisionOnly, async (page, requests) => {
    const dependency = '/js/data.js';
    let attempts = 0;
    await page.route(decisionOnly.origin + dependency, route => {
      if (++attempts === 1) return route.fulfill({ status: 503, body: 'unavailable fixture' });
      return route.continue();
    });
    assert.equal((await page.goto(decisionOnly.decisionChecklistUrl)).status(), 200);
    const recovery = page.locator('#mq-candidate-boot');
    const heading = recovery.getByRole('heading', { name: '候选体验未能加载' });
    await heading.waitFor();
    assert.ok(await heading.evaluate(node => node === document.activeElement && node.getBoundingClientRect().top < innerHeight));
    assert.equal(await page.locator('#start-random-test').isVisible(), false);
    assert.equal(await recovery.getByRole('link', { name: '返回测试目录' }).getAttribute('href'), '/candidate/');
    await recovery.getByRole('link', { name: '刷新页面' }).tap();
    await page.locator('[data-decision-stage="choose"]').waitFor();
    await page.locator('[data-decision-option="DCU-01-time"]').tap();
    await page.locator('[data-decision-stage="checklist"]').waitFor();
    assert.equal(await recovery.count(), 0);
    assert.equal(requests.filter(path => path === dependency).length, 2);
    pass('initial static dependency failure hides legacy and supports a real reload', { dependency });
  }, true);

  await isolatedPage(browser, decisionOnly, async (page, requests) => {
    const failurePath = '/js/productDecisionChecklistContent.js';
    const failureUrl = decisionOnly.origin + failurePath;
    await page.route(failureUrl, route => route.fulfill({ status: 503, body: 'unavailable fixture' }));
    assert.equal((await page.goto(decisionOnly.decisionChecklistUrl)).status(), 200);
    const recovery = page.locator('.mq-candidate-failure');
    const heading = recovery.getByRole('heading', { name: '候选体验未能加载' });
    await heading.waitFor();
    assert.ok(await heading.evaluate(node => document.activeElement === node && node.getBoundingClientRect().top < innerHeight));
    assert.equal(await page.locator('[data-decision-checklist]').count(), 0);
    assert.equal(await recovery.getByRole('link', { name: '返回测试目录' }).getAttribute('href'), '/candidate/');
    assert.deepEqual(requests.filter(path => controllers.has(path)), [entries[0].module]);
    assert.ok(requests.includes(failurePath));
    await page.unroute(failureUrl);
    await recovery.getByRole('button', { name: '刷新页面' }).tap();
    await page.locator(entries[0].before).waitFor();
    assert.deepEqual(requests.filter(path => controllers.has(path)), [entries[0].module, entries[0].module]);
    assert.equal(requests.some(path => path.startsWith('/api/')), false);
    pass('decision-only content failure recovers on a real reload', { viewport: [320, 600], failed: failurePath });
  }, true);
} finally {
  await Promise.all([browser?.close(), ...sites.map(site => site.close())]);
}
