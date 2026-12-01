import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const root = resolve(process.argv[2]);
const scenario = process.argv[3];
assert.ok(['baseline', 'proposal'].includes(scenario));
const browserTool = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium } = browserTool('playwright');
const stats = { totalUsers: 2, todayUsers: 1, totalTests: 3, todayTests: 1, totalConsumedPoints: 60,
  todayConsumedPoints: 20, totalRechargedAmount: 1000, todayRechargedAmount: 500 };
const tabNames = ['stats', 'orders', 'users', 'alerts', 'audit'];
const panelText = ['数据概览', '订单审核', '用户管理', '风控告警', '审计日志'];
const fixtures = new Map(tabNames.map(tab => ['/api/admin/' + tab, tab === 'stats' ? stats : { items: [] }]));
const mime = new Map([['/admin.html','text/html; charset=utf-8'],['/index.html','text/html; charset=utf-8'],
  ['/js/admin.js','text/javascript; charset=utf-8'],['/js/auth.js','text/javascript; charset=utf-8'],
  ['/js/api.js','text/javascript; charset=utf-8'],['/favicon.svg','image/svg+xml']]);
let state;
const send = (res, code, data) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(code === 200 ? { code: 0, data } : { code, message: 'Synthetic fixture response' }));
};
const server = createServer((req, res) => void (async () => {
  const pathname = new URL(req.url, 'http://local.invalid').pathname;
  if (pathname.startsWith('/api/')) {
    state.requests.push([req.method, pathname]);
    if (req.method === 'GET' && pathname === '/api/user/me') {
      if (!state.role) return send(res, 401, null);
      return send(res, 200, { id: 2404, role: state.role, email: 'fixture@example.test' });
    }
    if (req.method === 'GET' && fixtures.has(pathname)) {
      if (!state.role) return send(res, 401, null);
      if (state.role !== 'admin') return send(res, 403, null);
      return send(res, 200, fixtures.get(pathname));
    }
    if (req.method === 'POST' && pathname === '/api/auth/logout' && state.allowLogout) {
      const result = Promise.withResolvers();
      state.pending.push(result);
      const code = await result.promise;
      if (code === 200) state.role = null;
      return send(res, code, null);
    }
    state.unexpected.push([req.method, pathname]);
    return send(res, 405, null);
  }
  if (!mime.has(pathname)) return send(res, 404, null);
  res.writeHead(200, { 'Content-Type': mime.get(pathname), 'Cache-Control': 'no-store' });
  res.end(await readFile(join(root, pathname.slice(1))));
})().catch(error => {
  state.unexpected.push(error.message);
  if (!res.headersSent) send(res, 500, null);
  else res.end();
}));
server.listen(0, '127.0.0.2');
await once(server, 'listening');
const origin = 'http://127.0.0.2:' + server.address().port;
const browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
const selector = (page, tab) => page.locator(tab === 'logout' ? '#btn-logout' : `.admin-nav-item[data-tab="${tab}"]`);
const getFocus = page => page.evaluate(() => ({
  tag: document.activeElement.tagName,
  id: document.activeElement.id,
  tab: document.activeElement.dataset.tab ?? null,
  focusVisible: document.activeElement.matches(':focus-visible'),
  outline: getComputedStyle(document.activeElement).outlineStyle,
}));
const navLayout = page => page.locator('.admin-sidebar').evaluate(aside => {
  const nav = aside.querySelector('nav');
  return { viewport: document.documentElement.clientWidth, navWidth: nav.clientWidth, navScrollWidth: nav.scrollWidth,
    entries: [...aside.querySelectorAll('.admin-nav-item')].map(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { name: node.textContent.trim(), tag: node.tagName, id: node.dataset.tab ?? (node.id || null),
        href: node.getAttribute('href'), x, y, width, height, current: node.getAttribute('aria-current'),
        controls: node.getAttribute('aria-controls'), visible: width > 0 && height > 0 };
    }), };
});
const expectedFocus = (actual, tab) => {
  assert.equal(actual.tag, 'BUTTON');
  assert.equal(actual.tab ?? actual.id, tab === 'logout' ? 'btn-logout' : tab);
  assert.equal(actual.focusVisible, true);
  assert.equal(actual.outline, 'solid');
};
const currentPanel = async (page, tab, requests, activation) => {
  const before = requests.filter(([, path]) => path === '/api/admin/' + tab).length;
  const checkpoint = page.waitForResponse(response => new URL(response.url()).pathname === '/api/admin/' + tab);
  await page.keyboard.press(activation);
  assert.equal((await checkpoint).status(), 200);
  await page.locator('#panel-' + tab + ' .admin-title').waitFor();
  assert.equal(await page.locator('#panel-' + tab + ' .admin-title').innerText(), panelText[tabNames.indexOf(tab)]);
  assert.deepEqual(await page.locator('.admin-main > div:visible').evaluateAll(nodes => nodes.map(node => node.id)), ['panel-' + tab]);
  assert.deepEqual(await page.locator('.admin-nav-item[aria-current="page"]').evaluateAll(nodes => nodes.map(node => node.dataset.tab)), [tab]);
  assert.deepEqual(await page.locator('.admin-nav-item.active').evaluateAll(nodes => nodes.map(node => node.dataset.tab)), [tab]);
  assert.equal(await selector(page, tab).getAttribute('aria-controls'), 'panel-' + tab);
  assert.equal(requests.filter(([,path]) => path === '/api/admin/' + tab).length, before + 1);
  expectedFocus(await getFocus(page), tab);
  if (page.viewportSize().width < 500) {
    const layout = await navLayout(page);
    assert.ok(layout.entries.slice(0, 6).every(entry => entry.visible && entry.x >= 0 && entry.x + entry.width <= layout.viewport),
      `all navigation remains in the narrow viewport on ${tab}`);
  }
};

async function until(predicate) {
  for (let count = 0; count < 80; count++) {
    if (predicate()) return;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.fail('Expected browser request never started');
}

async function usePage(viewport, role, allowLogout, run) {
  const narrow = viewport.width < 500;
  const context = await browser.newContext({ viewport, isMobile: narrow, hasTouch: narrow, reducedMotion: 'reduce' });
  state = { role, allowLogout, requests: [], pending: [], unexpected: [] };
  const testState = state;
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const external = new Set();
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    external.add(url.hostname);
    return route.fulfill({ status: 200, contentType: url.pathname.endsWith('.css') ? 'text/css' : 'text/javascript', body: '' });
  });
  try {
    assert.equal((await page.goto(origin + '/admin.html'))?.status(), 200);
    const result = await run(page, testState);
    assert.deepEqual(testState.unexpected, []);
    assert.deepEqual(errors, []);
    assert.deepEqual([...external].sort(), ['cdn.tailwindcss.com', 'cdnjs.cloudflare.com']);
    console.log(JSON.stringify({ scenario, viewport, ...result, requests: testState.requests, externalAssetsRespondedEmpty: true }));
  } finally {
    for (const pending of testState.pending) pending.resolve(503);
    await context.close();
  }
}

try {
  for (const viewport of [{width:1280,height:900}, {width:390,height:844}, {width:320,height:780}]) {
    await usePage(viewport, 'admin', scenario === 'proposal', async (page, fixture) => {
      await page.locator('#panel-stats .stat-value').first().waitFor();
      const layout = await navLayout(page);
      const logout = selector(page, 'logout');
      const narrow = viewport.width < 500;
      if (scenario === 'baseline') {
        const tabSequence = [];
        for (let i = 0; i < 8; i++) {
          await page.keyboard.press('Tab');
          tabSequence.push(await getFocus(page));
        }
        assert.ok(tabSequence.every(({ tab, id }) => !tab && id !== 'btn-logout'));
        assert.equal(await logout.isVisible(), !narrow);
        assert.ok(layout.entries.slice(0,6).every(entry => entry.tag === 'A' && entry.href === null));
        assert.deepEqual(fixture.requests, [['GET','/api/user/me'],['GET','/api/admin/stats']]);
        return { case: 'keyboard baseline', logoutVisible: await logout.isVisible(), layout, tabSequence };
      }

      const relevant = layout.entries.slice(0,6);
      assert.equal(relevant.length, 6);
      assert.ok(relevant.every(entry => entry.tag === 'BUTTON' && entry.visible));
      assert.equal(await page.getByRole('navigation', { name: '管理导航' }).count(), 1);
      assert.equal(layout.entries[6].visible, !narrow);
      assert.equal(layout.entries[6].href, 'index.html');
      assert.equal(await page.locator('.admin-sidebar a[href="index.html"]').getAttribute('target'), '_blank');
      if (narrow) {
        assert.ok(relevant.every(entry => entry.x >= 0 && entry.x + entry.width <= layout.viewport && entry.height >= 44));
        assert.equal(new Set(relevant.map(entry => Math.round(entry.y))).size, 2);
        assert.ok(layout.navScrollWidth <= layout.navWidth + 1);
      }
      assert.equal(await page.locator('.admin-nav-item[aria-current="page"]').getAttribute('data-tab'), 'stats');
      const tabSequence = [];
      for (const [index,tab] of tabNames.entries()) {
        await page.keyboard.press('Tab');
        const active = await getFocus(page);
        expectedFocus(active, tab);
        tabSequence.push(active);
        await currentPanel(page, tab, fixture.requests, index % 2 === 0 ? 'Enter' : 'Space');
      }
      await page.keyboard.press('Tab');
      const next = await getFocus(page);
      expectedFocus(next, 'logout');
      tabSequence.push(next);
      assert.equal(await logout.isVisible(), true);
      if (!narrow) {
        await page.keyboard.press('Tab');
        assert.equal(await page.locator('.admin-sidebar a[href="index.html"]').evaluate(link => link === document.activeElement), true);
        await page.keyboard.press('Shift+Tab');
        expectedFocus(await getFocus(page), 'logout');
      }
      await page.keyboard.press('Shift+Tab');
      expectedFocus(await getFocus(page), 'audit');
      await page.keyboard.press('Tab');
      expectedFocus(await getFocus(page), 'logout');

      const alerts = [];
      page.on('dialog', async dialog => { alerts.push(dialog.message()); await dialog.accept(); });
      await page.keyboard.press('Enter');
      await until(() => fixture.pending.length === 1);
      assert.equal(await logout.isDisabled(), true);
      await page.keyboard.press('Space');
      const box = await logout.boundingBox();
      assert.ok(box);
      const { x, y } = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      if (narrow) {
        await page.touchscreen.tap(x, y);
        await page.touchscreen.tap(x, y);
      } else {
        await page.mouse.dblclick(x, y);
      }
      assert.equal(fixture.pending.length, 1);
      assert.equal(await page.locator('#admin-shell').isVisible(), true);
      fixture.pending[0].resolve(503);
      await until(() => alerts.length === 1);
      assert.match(alerts[0], /退出失败/);
      await logout.waitFor({state:'visible'});
      await page.waitForFunction(() => document.activeElement?.id === 'btn-logout');
      assert.equal(await logout.isDisabled(), false);
      await page.keyboard.press('Space');
      await until(() => fixture.pending.length === 2);
      assert.equal(await logout.isDisabled(), true);
      fixture.pending[1].resolve(200);
      const form = page.locator('#admin-login-form');
      await form.waitFor({state:'visible'});
      await page.waitForFunction(() => document.activeElement?.id === 'admin-login-form');
      assert.equal(await page.locator('#admin-shell').isVisible(), false);
      await page.keyboard.press('Tab');
      assert.equal(await form.locator('[name="email"]').evaluate(input => input === document.activeElement), true);
      assert.deepEqual(fixture.requests.filter(([method]) => method === 'POST'), [['POST','/api/auth/logout'],['POST','/api/auth/logout']]);
      return { case:'native keyboard and local synthetic logout', logoutVisible:true, tabSequence, layout,
        perTabOneGET: true, allPanelsKeepNarrowNavigationVisible: narrow ? true : null, desktopBackLinkKeyboardReachable: !narrow,
        duplicateLogoutBlocked: true, failureFocusRestored: true, completionFocusForm: true };
    });
  }
  if (scenario === 'proposal') {
    for (const role of [null, 'user']) await usePage({width:320,height:780}, role, false, async (page, fixture) => {
      await page.locator('#admin-login-form').waitFor();
      assert.equal(await page.locator('#admin-shell').isVisible(), false);
      assert.deepEqual(fixture.requests, [['GET','/api/user/me']]);
      return { case:'client login gate', role:role ?? 'guest', adminDataRequested:false };
    });
  }
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
