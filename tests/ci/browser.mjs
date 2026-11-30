import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { allTests } from '../../js/data.js';

// Playwright is installed in a dedicated temporary directory by the workflow.
const require = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium } = require('playwright');
const browser = await chromium.launch({ headless: true });
const origin = 'http://127.0.0.1:5500';
try {
  for (const [name, viewport, id] of [
    ['desktop', { width: 1440, height: 900 }, 'spirit-animal'],
    ['mobile', { width: 390, height: 844 }, 'mbti-simple'],
  ]) {
    const quiz = allTests.find(q => q.id === id);
    assert.ok(quiz, id);
    const context = await browser.newContext({ viewport, acceptDownloads: true, isMobile: name === 'mobile', hasTouch: name === 'mobile' });
    try {
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', err => pageErrors.push(err.message));
      // Guest smoke test only. Explicitly simulate unauthenticated /me, allow
      // the project's existing public CDN assets, block other external traffic.
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.hostname === 'localhost' && url.port === '3001' && url.pathname === '/api/user/me') {
          return route.fulfill({ status: 401, contentType: 'application/json',
            headers: { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' },
            body: JSON.stringify({ code: 401, message: 'CI guest' }) });
        }
        if (url.origin === origin || (url.protocol === 'https:' && ['cdn.tailwindcss.com', 'cdnjs.cloudflare.com'].includes(url.hostname))) return route.continue();
        return route.abort();
      });
      await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
      const card = page.locator('.test-card[data-test-id="' + id + '"]');
      await card.waitFor({ state: 'visible', timeout: 30000 });
      assert.equal(await page.locator('.test-card').count(), allTests.length, 'catalog renders all registered quizzes');
      await card.locator('.start-btn').click();
      const modal = page.locator('#modal-content');
      await modal.locator('[data-action="start-test"]').click();
      const waitQuestion = i => page.waitForFunction(text => {
        const h = document.querySelector('#modal-content h3');
        return h && h.textContent.trim() === text;
      }, quiz.questions[i].question.trim(), { timeout: 10000 });
      const choose = i => modal.locator('[data-action="select-option"][data-option-index="' + i + '"]').click();
      await waitQuestion(0);
      await choose(0);
      await waitQuestion(1);
      await modal.locator('[data-action="go-back"]').click();
      await waitQuestion(0);
      await choose(1);
      for (let i = 1; i < quiz.questions.length; i++) {
        await waitQuestion(i);
        await choose(0);
      }
      await modal.locator('.result-emoji').waitFor({ state: 'visible', timeout: 15000 });
      await modal.locator('[data-action="generate-share"]').waitFor({ state: 'visible' });
      // Check result/history path; card download is a separate coverage gap.
      const history = await page.evaluate(() => JSON.parse(localStorage.getItem('quiz_history') || '[]'));
      assert.ok(Array.isArray(history) && history.some(h => h.testId === id), 'result saved locally');
      await modal.locator('[data-action="go-home"]').click();
      await page.locator('#test-modal').waitFor({ state: 'hidden' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await card.waitFor({ state: 'visible', timeout: 30000 });
      assert.deepEqual(pageErrors, [], 'unexpected uncaught browser errors');
      console.log('PASS guest browser path:', name, id);
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
