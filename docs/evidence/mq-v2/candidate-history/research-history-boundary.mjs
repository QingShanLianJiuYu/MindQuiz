import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = resolve(process.argv[2]);
const { startProductCandidate } = await import(pathToFileURL(join(root, 'scripts/serve-product-candidate.mjs')));
const { chromium } = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const site = await startProductCandidate({ enableResearch: true });
const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium' });
try {
  const page = await browser.newPage();
  const api = [];
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/api/')) api.push(path);
  });
  await page.addInitScript(() => {
    window.qaHistoryOperations = [];
    for (const method of ['getItem', 'setItem', 'removeItem']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (key, ...args) {
        if (key === 'mindquiz.p02-r01.history') window.qaHistoryOperations.push(method);
        return original.call(this, key, ...args);
      };
    }
  });
  await page.goto(site.researchUrl);
  const action = name => page.locator(`#modal-content [data-action="${name}"]`).first();
  await action('start-test').click();
  await action('select-option').click();
  assert.deepEqual(await page.evaluate(() => window.qaHistoryOperations), []);
  await page.keyboard.press('Escape');
  await page.locator('[data-confirm="exit"]').click();
  await page.waitForURL(site.url);
  await page.locator('#history-container h2').waitFor();
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  const after = await page.evaluate(() => window.qaHistoryOperations);
  assert.deepEqual(after, ['getItem']);
  assert.deepEqual(api, []);
  console.log(JSON.stringify({ whileResearch: [], afterReturningToCatalog: after, api }));
} finally {
  await browser.close();
  await site.close();
}
