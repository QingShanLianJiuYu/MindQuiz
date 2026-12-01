import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(process.argv[2]);
const serverDir = join(root, 'source', 'server');
const serverRequire = createRequire(join(serverDir, 'package.json'));
const { chromium } = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const express = serverRequire('express');
const site = express();
const http = createServer(site);
const temp = await mkdtemp(join(tmpdir(), 'mindquiz-admin-session-'));
const email = 'qa-admin-' + randomBytes(6).toString('hex') + '@example.test';
const password = randomBytes(16).toString('hex');
let browser;
let prisma;

async function tabTo(page, target) {
  for (let index = 0; index < 18; index++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate(node => node === document.activeElement)) return;
  }
  assert.fail('Target was skipped during trusted Tab navigation');
}

try {
  http.listen(0, '127.0.0.2');
  await once(http, 'listening');
  const origin = 'http://127.0.0.2:' + http.address().port;
  Object.assign(process.env, {
    NODE_ENV: 'test', DATABASE_URL: 'file:' + join(temp, 'test.db'),
    JWT_SECRET: randomBytes(32).toString('hex'), CORS_ORIGIN: origin, TRUST_PROXY: '',
    ADMIN_EMAIL: email, ADMIN_PASSWORD: password, TZ: 'Asia/Shanghai',
  });
  execFileSync(process.execPath, [serverRequire.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: serverDir, env: process.env, stdio: 'pipe', timeout: 60000,
  });
  execFileSync(process.execPath, [join(serverDir, 'db', 'seed.js')], {
    cwd: temp, env: process.env, stdio: 'pipe', timeout: 30000,
  });
  prisma = serverRequire('./db/prisma.js');
  site.use(express.static(join(root, 'public')));
  site.use(serverRequire('./index.js'));
  browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });

  for (const width of [320, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: width < 400 ? 780 : 900 }, hasTouch: width < 400, isMobile: width < 400,
    });
    try {
      const page = await context.newPage();
      const errors = [];
      const api = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => {
        const uri = new URL(request.url());
        if (uri.origin === origin && uri.pathname.startsWith('/api/')) api.push(request.method() + ' ' + uri.pathname);
      });
      await page.route('**/*', route => {
        if (new URL(route.request().url()).origin === origin) return route.continue();
        if (route.request().resourceType() === 'stylesheet') return route.fulfill({ contentType: 'text/css', body: '' });
        if (route.request().resourceType() === 'script') return route.fulfill({ contentType: 'text/javascript', body: '' });
        return route.abort();
      });
      assert.equal((await context.request.get(origin + '/api/admin/stats')).status(), 401);
      await page.goto(origin + '/admin.html');
      const form = page.locator('#admin-login-form');
      await form.waitFor();
      const login = page.waitForResponse(response => response.url() === origin + '/api/auth/login');
      await form.locator('[name=email]').fill(email);
      await form.locator('[name=password]').fill(password);
      await form.getByRole('button').click();
      assert.equal((await login).status(), 200);
      await page.locator('#panel-stats .stat-value').first().waitFor();
      assert.equal((await context.request.get(origin + '/api/admin/stats')).status(), 200);
      const nav = page.getByRole('navigation', { name: '管理导航' });
      const orders = nav.getByRole('button', { name: '订单审核' });
      await tabTo(page, orders);
      const openOrders = page.waitForResponse(response => new URL(response.url()).pathname === '/api/admin/orders');
      await page.keyboard.press('Enter');
      assert.equal((await openOrders).status(), 200);
      await page.locator('#orders-table').getByText('无订单').waitFor();
      assert.equal(await orders.getAttribute('aria-current'), 'page');
      assert.equal(api.filter(request => request === 'GET /api/admin/orders').length, 1);

      const logout = nav.getByRole('button', { name: '退出登录' });
      await tabTo(page, logout);
      const [success] = await Promise.all([
        page.waitForResponse(response => response.url() === origin + '/api/auth/logout'),
        page.keyboard.press('Space'),
      ]);
      assert.equal(success.status(), 200);
      await form.waitFor();
      await page.waitForFunction(() => document.activeElement?.id === 'admin-login-form');
      assert.equal((await context.request.get(origin + '/api/user/me')).status(), 401);
      assert.equal((await context.request.get(origin + '/api/admin/stats')).status(), 401);
      assert.equal(api.filter(request => request === 'POST /api/auth/logout').length, 1);
      await page.keyboard.press('Tab');
      assert.ok(await form.locator('[name=email]').evaluate(node => node === document.activeElement));
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ width, adminLoginHttp: 200, realOrdersReads: 1, apiLogoutHttp: 200, realLogoutRequests: 1,
        currentBrowserSessionAfterLogout: 401, adminRouteAfterLogout: 401, loginFormFocused: true, firstInputTabFocused: true,
        scope: 'synthetic SQLite, real API, browser credentials and aggregate status only', result: 'pass' }));
    } finally {
      await context.close();
    }
  }

  const regular = await browser.newContext();
  try {
    const registered = await regular.request.post(origin + '/api/auth/register', {
      data: { email: 'qa-member-' + randomBytes(6).toString('hex') + '@example.test', password },
    });
    assert.equal(registered.status(), 200);
    assert.equal((await regular.request.get(origin + '/api/admin/stats')).status(), 403);
    console.log(JSON.stringify({ realRegularAccountDenied: 403, result: 'pass' }));
  } finally {
    await regular.close();
  }
} finally {
  await browser?.close();
  await prisma?.$disconnect();
  await new Promise(done => http.close(done));
  await rm(temp, { recursive: true, force: true });
}
