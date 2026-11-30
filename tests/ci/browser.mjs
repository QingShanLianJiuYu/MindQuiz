import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { allTests } from '../../js/data.js';
import { TestEngine } from '../../js/tests.js';
import { routeBrowserAsset } from './browser-assets.mjs';

// Playwright is installed in a dedicated temporary directory by the workflow.
const require = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium } = require('playwright');
const browser = await chromium.launch({ headless: true });
const origin = process.env.QA_SITE_ORIGIN || 'http://127.0.0.1:5500';
const representative = [
  ['desktop', 'spirit-animal'],
  ['mobile', 'mbti-simple'],
  ['desktop', 'love-animal'],
  ['mobile', 'career-power'],
  ['mobile', 'emotion-energy'],
];
const coverage = [...representative];
if (process.env.QA_ALL_QUIZZES === '1') {
  const coveredIds = new Set(representative.map(([, id]) => id));
  const remaining = allTests.filter(quiz => !coveredIds.has(quiz.id));
  remaining.forEach((quiz, i) => coverage.push([i % 2 === 0 ? 'desktop' : 'mobile', quiz.id]));
}
try {
  for (const [name, id] of coverage) {
    const viewport = name === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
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
        return routeBrowserAsset(route, origin);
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
      // Use the public history module rather than duplicating its storage key.
      // Verify the stored result matches the answers actually selected.
      const expected = new TestEngine();
      expected.startTest(quiz);
      quiz.questions.forEach((_, i) => expected.selectAnswer(i, i === 0 ? 1 : 0));
      const result = expected.calculateResult();
      const getRecord = () => page.evaluate(async testId => {
        const history = await import('/js/history.js');
        return history.getCompletedTest(testId);
      }, id);
      const record = await getRecord();
      assert.ok(record && record.testId === id, 'result saved locally');
      assert.equal(record.resultKey, result.key, 'saved result matches selected answers');
      assert.equal(record.resultName, result.name);
      assert.ok(Number.isFinite(Date.parse(record.completedAt)));

      // Test actual PNG download, not merely existence of a share button.
      await modal.locator('[data-action="generate-share"]').click();
      const share = modal.locator('#share-card-area');
      await share.locator('canvas').waitFor({ state: 'visible' });
      const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
      await share.getByRole('button', { name: '保存图片' }).click();
      const download = await downloadPromise;
      assert.equal(await download.failure(), null);
      assert.match(download.suggestedFilename(), /\.png$/i);
      const bytes = await readFile(await download.path());
      assert.ok(bytes.length > 8, 'downloaded image is nonempty');
      assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], 'PNG signature');
      await modal.locator('[data-action="go-home"]').click();
      await page.locator('#test-modal').waitFor({ state: 'hidden' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await card.waitFor({ state: 'visible', timeout: 30000 });
      await page.locator('#history-container .history-item[data-test-id="' + id + '"]').waitFor({ state: 'visible' });
      assert.deepEqual(await getRecord(), record, 'history survives reload');
      assert.deepEqual(pageErrors, [], 'unexpected uncaught browser errors');
      console.log('PASS guest browser path:', name, id);
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
