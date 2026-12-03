import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [checkout, artifact, evidence] = process.argv.slice(2);
assert.ok(checkout && artifact && evidence, 'Provide exact checkout, verified V3.2 artifact and evidence folder.');
const { startInternalCandidate } = await import(pathToFileURL(join(resolve(checkout), 'scripts/serve-internal-candidate.mjs')));
const require = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium, webkit } = require('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
await mkdir(evidence, { recursive: true });
const profile = process.env.MQ_NATIVE_PROFILE ?? 'v32';
const site = await startInternalCandidate(artifact, { profile });
const browser = await engine.launch({ executablePath, headless: true });
try {
  const desktop = process.env.MQ_NATIVE_DESKTOP === '1';
  const viewport = desktop ? { width: 1280, height: 800 } : { width: 320, height: 600 };
  const page = await browser.newPage({ viewport, hasTouch: !desktop, isMobile: !desktop, reducedMotion: 'reduce' });
  async function activate(control) {
    if (!desktop) return control.tap();
    for (let index = 0; index < 22; index += 1) {
      if (await control.evaluate(node => node === document.activeElement)) return page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
    }
    assert.fail('Native keyboard did not reach the requested control.');
  }
  page.setDefaultTimeout(8_000);
  const requests = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => requests.push([request.method(), new URL(request.url())]));
  const home = site.origin + '/candidate/';
  const anchor = home + '#mq-topic-people';
  const detail = home + 'tests/twilight-station-story';
  const modal = page.locator('#test-modal');
  const action = id => modal.locator(`[data-action="${id}"]`).first();
  await page.goto(home);
  const rail = page.getByRole('navigation', { name: '按主题浏览' });
  await rail.waitFor();
  const peopleArt = page.locator('#test-cards-grid [data-test-id="communication-style"] img');
  if (process.env.MQ_REQUIRE_LATE_ART === '1') {
    assert.equal(await peopleArt.getAttribute('src'), null);
    assert.ok(await peopleArt.getAttribute('data-catalog-src'));
  }
  await activate(rail.getByRole('link', { name: '关系与协作' }));
  await page.waitForURL(anchor);
  await page.waitForFunction(() => document.querySelector('#test-cards-grid [data-test-id="communication-style"] img')?.naturalWidth === 780);
  const story = page.locator('#test-cards-grid [data-test-id="twilight-station-story"]');
  await activate(story);
  await page.waitForURL(detail);
  await activate(action('start-test'));
  const oldAnswer = modal.locator('[data-option-id="TS-01-A"]');
  await activate(oldAnswer);
  await activate(action('next-question'));
  await page.waitForFunction(() => document.querySelector('[data-quiz-current]')?.textContent === '2');

  await page.goBack();
  await page.waitForURL(anchor);
  assert.equal(await modal.evaluate(node => node.classList.contains('modal-leave')), true,
    'Native Back must still be unwinding the old view when Forward is issued.');
  const focusDuringClose = await page.evaluate(() => document.activeElement.id || document.activeElement.tagName);
  await page.goForward();
  await page.waitForURL(detail);
  await action('start-test').waitFor();
  assert.equal(await action('resume-test').count(), 0);
  // Observe past the inherited 350 ms close callback, which must not close the new view.
  await new Promise(resolve => setTimeout(resolve, 450));
  await action('start-test').waitFor({ timeout: 1000 });
  assert.equal(await modal.evaluate(node => node.classList.contains('modal-active')), true);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'test-modal-title');
  await activate(action('start-test'));
  await modal.locator('[data-quiz-current]').waitFor();
  assert.equal(await modal.locator('[data-quiz-current]').innerText(), '1');
  assert.equal(await modal.locator('[data-quiz-answered]').innerText(), '0');
  assert.equal(await modal.locator('[aria-pressed="true"]').count(), 0);
  assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]), [[], []]);
  assert.deepEqual(errors, []);
  assert.ok(requests.every(([method, url]) => method === 'GET' && url.origin === site.origin && !url.pathname.startsWith('/api/')));
  await page.screenshot({ path: join(evidence, engine.name() + '-fresh-question.png') });
  await page.goBack();
  await page.waitForURL(anchor);
  await modal.waitFor({ state: 'hidden' });
  const box = await story.boundingBox();
  const fullCardInView = box.y >= 0 && box.y + box.height <= viewport.height;
  const focus = await story.evaluate(node => ({
    expectedCard: node === document.activeElement,
    actualTag: document.activeElement.tagName,
    actualId: document.activeElement.id || null,
    actualAction: document.activeElement.dataset.action ?? null,
  }));
  await page.screenshot({ path: join(evidence, engine.name() + '-second-back.png') });
  console.log(JSON.stringify({ engine: engine.name(), version: browser.version(), profile, viewport,
    staleWasPendingDuringNativeForward: true, oldQuestion: 2, freshQuestion: 1, freshAnswered: 0,
    afterOldCloseDeadline: true, nearbyArtDecoded: true, restoredStoryTop: box.y, fullCardInView, focusDuringClose, focus, requests: requests.length,
    result: focus.expectedCard && fullCardInView ? 'pass' : 'return-focus-fail' }));
  assert.equal(focus.expectedCard, true, JSON.stringify(focus));
  assert.ok(fullCardInView, JSON.stringify(box));
} finally {
  await browser.close();
  await site.close();
}
