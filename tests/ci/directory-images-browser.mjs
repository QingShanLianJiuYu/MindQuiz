import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const [artifact] = process.argv.slice(2);
assert.ok(artifact, 'Provide the verified V3.1 artifact directory.');
const require = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium, webkit } = require('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = await startInternalCandidate(artifact, { profile: 'v31' });
const browser = await engine.launch({ executablePath, headless: true });
const home = `${site.origin}/candidate/`;
const output = process.env.MQ_IMAGE_SCREENS;
if (output) await mkdir(output, { recursive: true });
const screens = (page, file) => output && page.screenshot({ path: join(output, `${engine.name()}-${file}.png`), animations: 'disabled' });
const selector = '#test-cards-grid .mq-card-art';
const desktop = { width: 1440, height: 900 };
const small = { width: 320, height: 600 };

async function ready(page) {
  await page.waitForFunction(() => !document.getElementById('mq-candidate-boot') &&
    document.querySelectorAll('.mq-catalog-topic .mq-test').length >= 10);
}
async function visibleReady(page) {
  await page.waitForFunction(artSelector => {
    const visible = [...document.querySelectorAll(artSelector)].filter(art => {
      const box = art.getBoundingClientRect();
      return box.bottom > 0 && box.top < innerHeight;
    });
    return visible.length > 0 && visible.every(art => art.querySelector('img')?.naturalWidth > 0);
  }, selector);
}
const dimensions = art => art.evaluate(node => {
  const bounds = node.getBoundingClientRect();
  return { width: bounds.width, height: bounds.height, offset: node.offsetTop };
});

try {
  const desktopPage = await browser.newPage({ viewport: desktop });
  await desktopPage.goto(home);
  await ready(desktopPage);
  await visibleReady(desktopPage);
  assert.ok(await desktopPage.locator(`${selector} img[data-catalog-src]`).count() > 0);
  await desktopPage.locator('#mq-topic-learning').scrollIntoViewIfNeeded();
  await visibleReady(desktopPage);
  await screens(desktopPage, 'desktop-loaded');
  await desktopPage.close();

  const page = await browser.newPage({ viewport: small, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const trials = [
    { card: '[data-test-id="twilight-station-story"]', file: 'twilight-station-story.webp' },
    { card: '[data-internal-practice="study-recall-practice"]', file: 'study-recall-practice.webp' },
  ];
  for (const trial of trials) {
    let failure = true;
    let release;
    const held = new Promise(resolve => { release = resolve; });
    let attempts = 0;
    const pattern = '**/assets/internal-candidate/' + trial.file;
    await page.route(pattern, async route => {
      attempts += 1;
      if (!failure) return route.continue();
      await held;
      await route.fulfill({ status: 503, headers: { 'cache-control': 'no-store' }, body: 'Temporary fixture failure' });
    });

    await page.goto(home);
    await ready(page);
    await visibleReady(page);
    assert.equal(attempts, 0, 'A far-below-fold illustration must be deferred.');
    const card = page.locator('#test-cards-grid ' + trial.card);
    const art = card.locator('.mq-card-art');
    assert.equal(await art.locator('img[data-catalog-src]').count(), 1);
    assert.equal(await art.locator('img[src]').count(), 0);
    const incoming = page.waitForRequest(request => new URL(request.url()).pathname.endsWith('/' + trial.file));
    await card.scrollIntoViewIfNeeded();
    await incoming;
    try {
      const before = await dimensions(art);
      assert.ok(before.width > 0 && before.height > 0);
      release();
      await art.locator('img').waitFor({ state: 'detached' });
      assert.equal(await art.getAttribute('data-art-unavailable'), '');
      assert.deepEqual(await dimensions(art), before);
      await screens(page, trial.file + '-fallback');

      await card.tap();
      assert.equal(await page.locator('#mq-boot-heading').count(), 0);
      if (trial.file.startsWith('twilight')) {
        await page.locator('#modal-content [data-action="start-test"]').waitFor();
        await page.locator('.mq-intro-art[data-art-unavailable]').waitFor({ state: 'attached' });
      } else {
        await page.locator('main[data-study-phase="study"]').waitFor();
      }
      failure = false;
      await page.goto(home);
      await ready(page);
      await card.scrollIntoViewIfNeeded();
      await page.waitForFunction(sel => document.querySelector('#test-cards-grid ' + sel + ' .mq-card-art img')?.naturalWidth === 780, trial.card);
      assert.equal(await art.getAttribute('data-art-unavailable'), null);
      assert.deepEqual(await dimensions(art), before);
      await screens(page, trial.file + '-recovered');
      if (trial.file.startsWith('twilight')) {
        await card.tap();
        await page.waitForFunction(() => document.querySelector('.mq-intro-art img')?.naturalWidth === 780);
        assert.equal(await page.locator('.mq-intro-art img[data-catalog-src]').count(), 0);
      }
      console.log(JSON.stringify({ engine: engine.name(), viewport: small, file: trial.file, requestedOnlyOnApproach: true,
        requests: attempts, fallbackStatus: 503, usableDuringFailure: true, dimensions: before, reloadedOriginalWidth: 780 }));
    } finally {
      release();
      await page.unroute(pattern);
    }
  }
  assert.deepEqual(pageErrors, []);
  await page.close();

  const simple = await browser.newPage({ viewport: small, hasTouch: true, isMobile: true });
  await simple.addInitScript(() => { window.IntersectionObserver = undefined; });
  await simple.goto(home);
  await ready(simple);
  await simple.waitForFunction(artSelector => [...document.querySelectorAll(artSelector)].every(art => art.querySelector('img')?.naturalWidth > 0), selector);
  assert.equal(await simple.locator(`${selector} img[data-catalog-src]`).count(), 0);
  console.log(JSON.stringify({ engine: engine.name(), desktop, imageObserverUnavailableFallback: 'loaded all original cover art' }));
  await simple.close();
} finally {
  await browser.close();
  await site.close();
}
