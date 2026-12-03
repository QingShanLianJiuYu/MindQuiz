import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [checkout, artifact, evidence] = process.argv.slice(2);
assert.ok(checkout && artifact && evidence);
const { startInternalCandidate } = await import(pathToFileURL(join(resolve(checkout), 'scripts/serve-internal-candidate.mjs')));
const require = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium, webkit } = require('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
await mkdir(evidence, { recursive: true });
const site = await startInternalCandidate(artifact, { profile: 'v32' });
const browser = await engine.launch({ executablePath, headless: true });
const directory = site.origin + '/candidate/';
const viewport = { width: 320, height: 600 };
const topicHash = '#mq-topic-daily';
const modal = page => page.locator('#test-modal');
const testCard = (page, id) => page.locator(`#test-cards-grid [data-test-id="${id}"]`);
const intro = page => modal(page).locator('[data-action="start-test"]');
const record = (page, name) => page.screenshot({ path: join(evidence, engine.name() + '-' + name + '.png') });

async function bounded(name, usePage) {
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const unexpected = [];
  page.setDefaultTimeout(8_000);
  page.on('request', request => {
    const url = new URL(request.url());
    if (request.method() !== 'GET' || url.origin !== site.origin || url.pathname.startsWith('/api/')) {
      unexpected.push(request.url());
    }
  });
  page.on('pageerror', error => unexpected.push(error.message));
  try {
    const detail = await usePage(page);
    assert.deepEqual(unexpected, []);
    console.log(JSON.stringify({ check: name, engine: engine.name(), version: browser.version(), viewport, ...detail, result: 'pass' }));
  } finally {
    await context.close();
  }
}

try {
  await bounded('fresh different card takes ownership', async page => {
    await page.goto(directory);
    const daily = page.getByRole('navigation', { name: '按主题浏览' }).getByRole('link', { name: '日常与自我' });
    await daily.tap();
    await page.waitForURL(directory + topicHash);
    await page.waitForFunction(() => document.activeElement.id === 'mq-topic-daily');
    const seen = [];
    for (const id of ['spirit-animal', 'happiness-source']) {
      const card = testCard(page, id);
      await card.tap();
      await page.waitForURL(directory + 'tests/' + id);
      await intro(page).waitFor();
      await page.goBack();
      await page.waitForURL(directory + topicHash);
      await modal(page).waitFor({ state: 'hidden' });
      assert.equal(await card.evaluate(node => node === document.activeElement), true);
      seen.push(await card.evaluate(node => node.dataset.testId));
    }
    await record(page, 'different-card');
    assert.deepEqual(seen, ['spirit-animal', 'happiness-source']);
    return { observedDifferentOpeners: seen };
  });
  await bounded('direct detail uses directory fallback without a prior opener', async page => {
    await page.goto(directory + 'tests/twilight-station-story/');
    await page.waitForURL(directory + 'tests/twilight-station-story');
    await intro(page).waitFor();
    await page.waitForFunction(() => document.activeElement.id === 'test-modal-title');
    await modal(page).locator('[data-action="close-modal"]').first().tap();
    await page.waitForURL(directory);
    await modal(page).waitFor({ state: 'hidden' });
    const fallback = page.locator('#tests-section h2');
    assert.equal(await fallback.evaluate(node => node === document.activeElement), true);
    const bounds = await fallback.boundingBox();
    assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= viewport.height, JSON.stringify(bounds));
    await record(page, 'direct-fallback');
    return { directFreshContext: true, fallback: await fallback.innerText(), fallbackTop: bounds.y };
  });
  await bounded('explicit drafts retain original resume and refresh policy', async page => {
    const id = 'communication-style';
    const card = testCard(page, id);
    const detail = directory + 'tests/' + id;
    const key = 'mindquiz.p02-r01.draft.' + id;
    const control = name => modal(page).locator(`[data-action="${name}"]`).first();
    await page.goto(directory);
    await card.tap();
    await page.waitForURL(detail);
    await control('start-test').tap();
    await control('candidate-draft').check();
    await modal(page).locator('[data-option-id="C-01-A"]').tap();
    await control('next-question').tap();
    const stored = await page.evaluate(key => localStorage.getItem(key), key);
    assert.ok(stored);
    await page.goBack();
    await modal(page).waitFor({ state: 'hidden' });
    assert.equal(await card.evaluate(node => document.activeElement === node), true);
    await page.goForward();
    await control('resume-test').waitFor();
    await page.reload();
    await control('resume-test').tap();
    assert.equal(await modal(page).locator('[data-quiz-current]').innerText(), '2');
    assert.equal(await modal(page).locator('[data-quiz-answered]').innerText(), '1');
    await control('candidate-draft').uncheck();
    assert.equal(await page.evaluate(key => localStorage.getItem(key), key), null);
    await page.reload();
    await control('start-test').tap();
    assert.equal(await modal(page).locator('[data-quiz-current]').innerText(), '1');
    assert.equal(await modal(page).locator('[data-quiz-answered]').innerText(), '0');
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), []);
    return { activeOpenerRestored: true, optedInDraftResumedAfterRefresh: true, clearedDraftRefreshStartsFresh: true };
  });
} finally {
  await Promise.all([browser.close(), site.close()]);
}
