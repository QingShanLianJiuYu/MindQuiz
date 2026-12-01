import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { allTests } from './source/js/data.js';
import { join, resolve } from 'node:path';
import { startProductCandidate } from './serve.mjs';

const require = createRequire(process.env.QA_BROWSER_DIR ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium } = require('playwright');
const sha = input => createHash('sha256').update(input).digest('hex');
const expected = {
  'spirit-animal': { prefix: 'A', answers: 'BAAAAAAAAA', winners: ['lion'] },
  'communication-style': { prefix: 'C', answers: 'AAAAAB', winners: ['amiable', 'direct', 'expressive'] },
  'happiness-source': { prefix: 'H', answers: 'DDDDDD', winners: ['serenity'] },
  'ei-person': { prefix: 'SR', answers: 'AAADCCA', winners: ['solo'], near: ['familiar', 'open'] },
  'meeting-role': { prefix: 'T', answers: 'ACEBD', winners: ['alternatives', 'coordination', 'framing', 'handoff', 'verification'] },
};
const allowedIds = Object.keys(expected);
assert.equal(allTests.length, 30);
const legacyIds = allTests.map(test => test.id).filter(id => !allowedIds.includes(id));
const markers = ['吉卜力', '宫崎骏', '《龙猫》', 'ghibli-character', '支付中心', '积分充值', '充值套餐', '趣味心理测试站'];
const textFiles = [];
const { files, closure, pinned } = JSON.parse(await readFile('artifact-manifest.json', 'utf8'));
for (const [file, spec] of Object.entries(files)) {
  const bytes = await readFile('artifact/' + file);
  if (spec.exactSourceBytes) assert.deepEqual(bytes, await readFile('source/' + file), file);
  assert.equal(sha(bytes), spec.sha256, file);
  if (!/\.(?:js|css|html|svg)$/.test(file)) continue;
  const text = bytes.toString('utf8');
  for (const marker of [...legacyIds, ...markers]) {
    assert.ok(!text.includes(marker), `${file}: unexpected marker ${marker}`);
  }
  textFiles.push({ file, sha256: spec.sha256, matches: 0 });
}

await mkdir('checks');
const site = await startProductCandidate();
const http = [];
const requests = [];
const failures = [];
const visible = {};
const settlements = [];
let browser;
async function checkHttp(path, expectedCode, method = 'GET') {
  const { status, headers, url } = await fetch(site.origin + path, { redirect: 'manual', method });
  assert.equal(status, expectedCode, method + ' ' + path);
  http.push({ method, path, status, media: headers.get('content-type'), csp: headers.get('content-security-policy'), url });
}
try {
  for (const path of ['/', '/candidate']) await checkHttp(path, 302);
  for (const path of ['/candidate/', ...allowedIds.map(id => '/candidate/tests/' + id)]) {
    await checkHttp(path, 200);
    await checkHttp(path, 200, 'HEAD');
  }
  for (const path of [
    '/js/data.js', '/js/main.js', '/js/components.js', '/js/auth.js', '/js/authModal.js', '/js/api.js',
    '/js/paywall.js', '/js/payChannel.js', '/js/recharge.js', '/js/admin.js', '/js/userCenter.js',
    '/admin.html', '/recharge.html', '/assets/pay.jpg', '/assets/wechat_pay.jpg', '/favicon.svg', '/css/style.css',
    '/api/health', '/api/user/me', '/api/orders/tiers', '/index.html',
    ...legacyIds.map(id => '/candidate/tests/' + id),
    ...['big-five', 'career-interests', 'logic-challenge', 'sequence-memory', 'pair-planning', 'decision-checklist'].map(id => '/candidate/research/' + id + '/'),
  ]) await checkHttp(path, 404);
  for (const path of ['/api/points/consume', '/api/orders/create', '/api/auth/login', '/api/user/migrate']) {
    await checkHttp(path, 405, 'POST');
  }
  browser = await chromium.launch({ executablePath: process.env.MQ_CHROMIUM_EXECUTABLE ?? '/usr/bin/chromium', headless: true });
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    try {
      const page = await context.newPage();
      const mode = 'viewport-' + viewport.width;
      context.on('request', request => requests.push({
        mode, method: request.method(), type: request.resourceType(), url: request.url(),
      }));
      page.on('pageerror', error => failures.push({ mode, type: 'pageerror', message: error.message }));
      page.on('requestfailed', request => failures.push({ mode, type: 'requestfailed', message: request.url() }));
      page.on('console', message => {
        if (message.type() === 'error') failures.push({ mode, type: 'console', message: message.text() });
      });
      async function noCommerce(screen) {
        const widgets = await page.locator('#points-badge-slot,#points-floaters,#auth-modal-slot,.paywall-modal,.points-confirm-modal,.points-insufficient-modal,#user-center-drawer,[data-action^="unlock"],a[href*="recharge"],form[action],iframe').count();
        assert.equal(widgets, 0, mode + ' ' + screen);
        const dom = await page.locator('body').innerText();
        for (const value of markers) assert.ok(!dom.includes(value), mode + ' ' + screen + ' ' + value);
      }
      await page.goto(site.url);
      await page.locator('.test-card').first().waitFor();
      const ids = await page.locator('.test-card').evaluateAll(cards => cards.map(card => card.dataset.testId));
      assert.deepEqual(ids, allowedIds);
      visible[mode] = ids;
      await noCommerce('catalog');
      if (viewport.width === 1280) await page.screenshot({ path: 'checks/catalog-1280.png', fullPage: true });
      for (const id of allowedIds) {
        const vector = expected[id];
        await page.goto(site.url + 'tests/' + id);
        await page.locator('#modal-content [data-action="start-test"]').waitFor();
        await noCommerce(id + ':intro');
        const intro = await page.locator('#modal-content [data-quiz-heading]').innerText();
        await page.locator('[data-action="start-test"]').click();
        assert.equal(await page.locator('[data-action="candidate-draft"]').isChecked(), false);
        for (const [index, letter] of [...vector.answers].entries()) {
          const optionId = vector.prefix + '-' + String(index + 1).padStart(2, '0') + '-' + letter;
          if (index === 0) {
            await noCommerce(id + ':questions');
            await page.locator('[data-action="next-question"]').click();
            assert.match(await page.locator('#candidate-question-error').innerText(), /请先选择/);
          }
          await page.locator(`[data-option-id="${optionId}"]`).click();
          assert.equal(await page.locator(`[data-option-id="${optionId}"]`).getAttribute('aria-pressed'), 'true');
          await page.locator('[data-action="next-question"]').click();
        }
        await page.locator('[data-result-key]').first().waitFor();
        const winners = (await page.locator('[data-result-key]').evaluateAll(results => results.map(result => result.dataset.resultKey))).sort();
        const near = (await page.locator('[data-near-key]').evaluateAll(results => results.map(result => result.dataset.nearKey))).sort();
        assert.deepEqual(winners, vector.winners);
        assert.deepEqual(near, vector.near ?? []);
        await noCommerce(id + ':report');
        if (viewport.width === 390 && id === 'communication-style') await page.screenshot({ path: 'checks/communication-report-390.png' });
        await page.locator('[data-action="candidate-share"]').click();
        await page.locator('.mq-share-preview').waitFor();
        await noCommerce(id + ':share');
        if (viewport.width === 390 && id === 'spirit-animal') await page.screenshot({ path: 'checks/spirit-share-390.png' });
        await page.locator('[data-action="candidate-share-back"]').click();
        await page.locator('[data-action="candidate-save"]').click();
        const readStore = () => page.evaluate(() => Object.keys(localStorage).map(key => ({ key, data: JSON.parse(localStorage[key]) })));
        const stored = await readStore();
        assert.equal(stored.length, 1);
        assert.equal(await page.locator('[data-action="candidate-history"]').count(), 1);
        await page.locator('#modal-content [data-action="close-modal"]').first().click();
        await page.locator('#test-modal').waitFor({ state: 'hidden' });
        await page.locator('[data-action="candidate-history"]').click();
        await page.locator('#modal-content [data-action="open-recommend"]').waitFor();
        await noCommerce(id + ':summary');
        await page.locator('#modal-content [data-action="close-modal"]').first().click();
        await page.locator('#test-modal').waitFor({ state: 'hidden' });
        await page.locator('[data-action="candidate-clear-history"]').click();
        assert.deepEqual(await readStore(), []);
        settlements.push({ mode, id, intro, vector: vector.answers, winners, near, summarySavedThenCleared: true });
      }
    } finally {
      await context.close();
    }
  }
  const forbiddenRequest = requests.filter(({ url, type, method }) => {
    const parsed = new URL(url);
    return parsed.origin !== site.origin || method !== 'GET' || ['xhr', 'fetch', 'eventsource', 'websocket'].includes(type) ||
      /\/api\/|data\.js|paywall|recharge|\/admin/i.test(parsed.pathname);
  });
  assert.deepEqual(forbiddenRequest, []);
  assert.deepEqual(failures, []);
} finally {
  await browser?.close();
  const proof = { pinned, closure, textualFileScans: textFiles, knownThirdPartyMarkers: markers,
    unavailableLegacyIds: legacyIds, http, visible, settlements, requests, browserFailures: failures, realDeviceVerified: false,
    liveDeploymentVerified: false, hostRequestCount: site.requests.length };
  await writeFile('verified.json', JSON.stringify(proof, null, 2) + '\n', { flag: 'wx' });
  await site.close();
}
console.log(JSON.stringify({ http: http.length, browserSettlements: settlements.length, observedBrowserRequests: requests.length, checkedTextFiles: textFiles.length, pinned }));
