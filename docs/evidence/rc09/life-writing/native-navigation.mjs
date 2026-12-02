import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

assert.equal(process.argv.length, 3, 'Pass the temporary study preview directory.');
const { startWritingPreview } = await import(pathToFileURL(resolve(process.argv[2], 'preview.mjs')));

const require = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = require('playwright');
const mode = process.env.MQ_WRITING_BROWSER ?? 'chromium';
const engine = mode === 'webkit' ? webkit : chromium;
const options = mode === 'webkit' ? { executablePath: process.env.MQ_WEBKIT_EXECUTABLE }
  : { executablePath: process.env.MQ_CHROMIUM_EXECUTABLE, ignoreDefaultArgs: ['--disable-back-forward-cache'] };
const site = await startWritingPreview();
const browser = await engine.launch({ headless: true, ...options });
try {
  const context = await browser.newContext({ viewport: { width: 320, height: 600 }, isMobile: true, hasTouch: true });
  await context.addInitScript(() => {
    window.writingTransitions = [];
    for (const name of ['pageshow', 'pagehide']) {
      window.addEventListener(name, event => window.writingTransitions.push({ name, persisted: event.persisted }));
    }
  });
  const page = await context.newPage();
  const requests = [];
  page.on('request', request => requests.push({ url: new URL(request.url()), method: request.method() }));
  await page.goto(site.origin + '/switch/');
  const activeChoice = page.locator('[data-select-perspective="attendant"]');
  await activeChoice.tap();
  assert.equal(await activeChoice.getAttribute('aria-pressed'), 'true');
  const loadedAt = await page.evaluate(() => performance.timeOrigin);
  await page.goto(site.origin + '/static/');
  assert.equal(await page.locator('[data-perspective]:visible').count(), 2);
  await page.goBack();
  await page.locator('[data-writing][data-enhanced]').waitFor();
  assert.equal(new URL(page.url()).pathname, '/switch/');
  assert.equal(await page.locator('[data-select-perspective="reader"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await activeChoice.getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('[data-writing-status]').innerText(), '');
  const state = await page.evaluate(() => ({
    touchedStorage: Boolean(localStorage.length || sessionStorage.length || document.cookie),
    freshDocument: performance.timeOrigin,
    transitions: window.writingTransitions,
  }));
  assert.equal(state.touchedStorage, false);
  assert.ok(requests.every(({ url, method }) => url.origin === site.origin && method === 'GET'));
  console.log(JSON.stringify({ browser: mode, version: browser.version(), view: [320,600],
    selectionReset: true, freshDocument: state.freshDocument !== loadedAt, nativeTransitions: state.transitions,
    originBoundGetCount: requests.length }));
  await context.close();
} finally {
  await browser.close();
  await site.close();
}
