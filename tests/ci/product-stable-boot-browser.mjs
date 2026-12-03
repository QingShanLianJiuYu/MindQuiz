import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const [artifact] = process.argv.slice(2);
assert.ok(artifact, 'Provide a verified internal artifact directory.');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const profile = process.env.MQ_STABLE_BOOT_PROFILE ?? 'v32';
const evidence = process.env.MQ_BOOT_EVIDENCE_DIR;
const site = await startInternalCandidate(artifact, { profile });
const browser = await engine.launch({ executablePath, headless: true });
const catalog = site.origin + '/candidate/';
const viewport = { width: 320, height: 600 };
const directory = page => page.locator('#test-cards-grid .mq-test');
const boot = page => page.locator('#mq-candidate-boot');
const topics = page => page.getByRole('navigation', { name: '按主题浏览' });
const modal = page => page.locator('#test-modal');
const intro = page => modal(page).locator('[data-action="start-test"]');
const screenshot = (page, label) => evidence && page.screenshot({ path: join(evidence, `${engine.name()}-${label}.png`) });

async function sample(name, run) {
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  const unexpected = [];
  page.on('pageerror', error => unexpected.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (request.method() !== 'GET' || url.origin !== site.origin || url.pathname.startsWith('/api/')) {
      unexpected.push([request.method(), request.url()]);
    }
  });
  try {
    const details = await run(page);
    assert.deepEqual(unexpected, []);
    console.log(JSON.stringify({ check: name, profile, engine: engine.name(), version: browser.version(), viewport, ...details, result: 'pass' }));
  } finally {
    await context.close();
  }
}

async function tabTo(page, control, limit = 18) {
  for (let i = 0; i < limit; i++) {
    if (await control.evaluate(node => node === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail('Native Tab could not reach the requested control.');
}

async function ready(page) {
  await topics(page).waitFor();
  assert.equal(await boot(page).count(), 0);
  assert.equal(await directory(page).count(), 12);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width);
}

try {
  if (evidence) await mkdir(evidence, { recursive: true });
  for (const fragment of ['', '#history-section']) {
    await sample(fragment ? 'startup focus at direct history anchor' : 'startup voice and catalog reveal', async (page) => {
      let resume;
      const held = new Promise(resolve => { resume = resolve; });
      const asset = site.origin + '/js/candidate-entry.js';
      const request = page.waitForRequest(asset);
      await page.route(asset, async route => {
        await held;
        return route.continue();
      });
      try {
        await page.goto(catalog + fragment, { waitUntil: 'commit' });
        await request;
        await boot(page).getByRole('status').waitFor();
        const refresh = boot(page).getByRole('link', { name: '刷新页面' });
        await tabTo(page, refresh);
        const geometry = await page.evaluate(() => {
          const panel = document.getElementById('mq-candidate-boot');
          return { panelTop: panel.getBoundingClientRect().top, bodyTop: document.body.getBoundingClientRect().top };
        });
        assert.equal(geometry.panelTop, 48);
        assert.equal(geometry.bodyTop, 0);
        assert.equal(await directory(page).count(), 0);
        assert.equal(await page.locator('.mq-hero h1').count(), 0);
        await screenshot(page, fragment ? 'history-loading' : 'catalog-loading');
        resume();
        await ready(page);
        const heading = page.locator(fragment ? '#history-container h2' : '.mq-hero h1');
        await page.waitForFunction(selector => document.querySelector(selector) === document.activeElement,
          fragment ? '#history-container h2' : '.mq-hero h1');
        const box = await heading.boundingBox();
        assert.ok(box.y >= 0 && box.y + box.height <= viewport.height);
        if (fragment) {
          assert.equal(new URL(page.url()).hash, fragment);
          assert.ok(await page.evaluate(() => scrollY) > 0);
        } else {
          const lateCover = directory(page).last().locator('img');
          assert.equal(await lateCover.getAttribute('src'), null);
          assert.ok(await lateCover.getAttribute('data-catalog-src'));
          const priorityCover = directory(page).first().locator('img');
          assert.equal(await priorityCover.getAttribute('fetchpriority'), 'high');
          await page.waitForFunction(() => document.querySelector('#test-cards-grid img[fetchpriority="high"]')?.naturalWidth > 0);
        }
        await screenshot(page, fragment ? 'history-ready' : 'catalog-ready');
        return { loading: geometry, focusedHeading: await heading.innerText(), headingTop: box.y, lazyArtRetained: !fragment };
      } finally {
        resume();
      }
    });
  }

  for (const path of ['/css/product-candidate.css', '/js/productCatalogDiscovery.js']) {
    await sample('dependency 503 and user reload', async (page) => {
      const url = site.origin + path;
      const responses = [];
      page.on('response', response => {
        if (response.url() === url) responses.push(response.status());
      });
      let allowRecovery = false;
      await page.route(url, route => {
        if (allowRecovery) return route.continue();
        return route.fulfill({ status: 503, headers: { 'Cache-Control': 'no-store' }, body: 'Temporary local test failure' });
      });
      await page.goto(catalog);
      const heading = boot(page).getByRole('heading', { name: '候选体验未能加载' });
      await heading.waitFor();
      assert.ok(await heading.evaluate(node => node === document.activeElement && node.getBoundingClientRect().top < innerHeight));
      assert.equal(await directory(page).count(), 0);
      await screenshot(page, path.endsWith('.css') ? 'styles-failed' : 'module-failed');
      const beforeReload = responses.slice();
      assert.ok(beforeReload.length > 0 && beforeReload.every(status => status === 503));
      allowRecovery = true;
      await boot(page).getByRole('link', { name: '刷新页面' }).tap();
      await ready(page);
      await directory(page).first().tap();
      await intro(page).waitFor();
      const afterReload = responses.slice(beforeReload.length);
      assert.ok(afterReload.length > 0 && afterReload.every(status => status === 200));
      return { asset: path, beforeReload, afterReload, reachedCandidateIntro: true };
    });
  }

  await sample('native anchor Back Forward keeps original focused card', async (page) => {
    await page.goto(catalog);
    await ready(page);
    const people = topics(page).getByRole('link', { name: '关系与协作' });
    await tabTo(page, people);
    await page.keyboard.press('Enter');
    await page.waitForURL(catalog + '#mq-topic-people');
    await page.waitForFunction(() => document.activeElement.id === 'mq-topic-people');
    const story = page.locator('#test-cards-grid [data-test-id="twilight-station-story"]');
    await tabTo(page, story, 8);
    await page.keyboard.press('Enter');
    const detail = catalog + 'tests/twilight-station-story';
    await page.waitForURL(detail);
    await intro(page).waitFor();
    await page.goBack();
    await page.waitForURL(catalog + '#mq-topic-people');
    await modal(page).waitFor({ state: 'hidden' });
    assert.equal(await story.evaluate(node => document.activeElement === node), true);
    const restored = await story.boundingBox();
    assert.ok(restored.y >= 0 && restored.y + restored.height <= viewport.height, JSON.stringify(restored));
    await screenshot(page, 'back-focus');
    await page.goForward();
    await page.waitForURL(detail);
    await intro(page).waitFor();
    await page.waitForFunction(() => document.activeElement.id === 'test-modal-title');
    assert.equal(await modal(page).locator('[data-action="resume-test"]').count(), 0);
    return { restored, focusedForward: 'test-modal-title' };
  });
} finally {
  await browser.close();
  await site.close();
}
