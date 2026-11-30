import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium } = require('playwright');
const origin = process.env.QA_SITE_ORIGIN || 'http://127.0.0.1:5500';
const evidence = `核验备注：金额 < 10 & 已核对 "A" / 'B'`;
const auditNote = `审核备注：预计 > 5 & 已复核 "A" / 'B'`;
const createdAt = '2026-11-30T08:00:00.000Z';
const fixtures = new Map([
  ['/api/user/me', { id: 1, email: 'admin@example.test', role: 'admin' }],
  ['/api/admin/stats', {
    totalUsers: 1, todayUsers: 1,
    totalTests: 0, todayTests: 0,
    totalConsumedPoints: 0, todayConsumedPoints: 0,
    totalRechargedAmount: 0, todayRechargedAmount: 0
  }],
  ['/api/admin/orders', { items: [{
    id: 'ci-order-1', user: { email: 'tester@example.test' }, amount: 100, points: 100,
    payMethod: 'wechat', payEvidence: evidence, status: 'claimed', createdAt
  }] }],
  ['/api/admin/audit', { items: [{
    actorId: 1, action: 'review', target: 'ci-order-1', detail: auditNote, createdAt
  }] }]
]);
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  // Isolate the admin UI from any real user, payment, or external websites.
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin) return route.continue();
    if (url.origin !== 'http://localhost:3001') return route.abort();

    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET, OPTIONS'
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (request.method() !== 'GET') return route.abort();
    if (fixtures.has(url.pathname)) {
      return route.fulfill({ headers, json: { code: 0, data: fixtures.get(url.pathname) } });
    }
    return route.fulfill({ status: 503, headers, json: { code: 503, message: auditNote } });
  });

  await page.goto(origin + '/admin.html', { waitUntil: 'domcontentloaded' });
  await page.locator('#panel-stats .stat-value').first().waitFor({ state: 'visible' });
  await page.locator('.admin-nav-item[data-tab="orders"]').click();
  const evidenceCell = page.locator('#orders-table td[title]');
  await evidenceCell.waitFor({ state: 'visible' });
  assert.equal(await evidenceCell.textContent(), evidence);
  assert.equal(await evidenceCell.getAttribute('title'), evidence);
  assert.equal(await page.locator('button[data-act="approve"]').getAttribute('data-id'), 'ci-order-1');

  await page.locator('.admin-nav-item[data-tab="audit"]').click();
  await page.getByText(auditNote, { exact: true }).waitFor({ state: 'visible' });
  await page.locator('.admin-nav-item[data-tab="alerts"]').click();
  await page.getByText(`加载失败：${auditNote}`, { exact: true }).waitFor({ state: 'visible' });
  assert.deepEqual(pageErrors, [], 'unexpected uncaught browser errors');
  console.log('PASS admin browser: order evidence, audit details, and API errors retain punctuation');
} finally {
  await browser.close();
}
