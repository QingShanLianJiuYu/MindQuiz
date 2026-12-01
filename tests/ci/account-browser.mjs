import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allTests } from '../../js/data.js';
import { routeBrowserAsset } from './browser-assets.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const serverDir = join(root, 'server');
const requireServer = createRequire(join(serverDir, 'package.json'));
const requireBrowser = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const express = requireServer('express');
const { chromium } = requireBrowser('playwright');
const site = express();
const http = createServer(site);
const temp = await mkdtemp(join(tmpdir(), 'mindquiz-account-browser-'));
let browser;
let prisma;

try {
  // Use a loopback address outside the frontend's fixed development-port list
  // to exercise the production-style same-origin API routing with real cookies.
  http.listen(0, '127.0.0.2');
  await once(http, 'listening');
  const origin = `http://127.0.0.2:${http.address().port}`;
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: 'file:' + join(temp, 'test.db'),
    JWT_SECRET: randomBytes(32).toString('hex'),
    CORS_ORIGIN: origin,
    POINTS_REGISTER_BONUS: '100',
    POINTS_PER_TEST: '20',
    DAILY_REGISTER_LIMIT_PER_IP: '10',
    DAILY_REGISTER_LIMIT_PER_FINGERPRINT: '3',
  });
  execFileSync(process.execPath, [requireServer.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: serverDir, env: process.env, timeout: 60000, stdio: 'pipe',
  });
  prisma = requireServer('./db/prisma.js');
  for (const file of ['index.html', 'recharge.html', 'favicon.svg']) {
    site.get(file === 'index.html' ? '/' : `/${file}`, (req, res) => res.sendFile(join(root, file)));
  }
  for (const dir of ['js', 'css']) site.use(`/${dir}`, express.static(join(root, dir)));
  site.use(requireServer('./index.js'));

  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  assert.equal((await context.request.get(`${origin}/api/health`)).status(), 200);
  const pageErrors = [];
  context.on('page', page => page.on('pageerror', error => pageErrors.push(error.message)));
  let migrations = 0;
  context.on('request', request => {
    if (request.method() === 'POST' && request.url() === `${origin}/api/user/migrate`) migrations++;
  });
  await context.route('**/*', route => routeBrowserAsset(route, origin));

  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const password = randomBytes(16).toString('hex');
  const guest = 'spirit-animal';
  const accountA = 'love-animal';
  const accountB = 'emotion-energy';
  const loginButton = activePage => activePage.locator('[data-action="open-login"]:visible');
  const userButton = activePage => activePage.locator('[data-action="open-user-center"]:visible');
  const watchApi = (activePage, pathname, method) => activePage.waitForResponse(response =>
    response.url() === `${origin}/api${pathname}` && response.request().method() === method);
  const expectHistory = async (activePage, expected) => {
    const entries = activePage.locator('#history-container .history-item[data-test-id]');
    await activePage.locator(`#history-container .history-item[data-test-id="${expected}"]`).waitFor();
    assert.deepEqual(await entries.evaluateAll(items => items.map(item => item.dataset.testId)), [expected]);
  };

  async function authenticate(email, mode) {
    await loginButton(page).click();
    if (mode === 'register') await page.locator('#auth-modal .auth-tab[data-mode="register"]').click();
    await page.locator('#auth-form [name="email"]').fill(email);
    await page.locator('#auth-form [name="password"]').fill(password);
    const api = watchApi(page, `/auth/${mode}`, 'POST');
    await page.locator('#auth-form .auth-submit').click();
    const response = await api;
    assert.equal(response.status(), 200, `${mode} succeeds through the real API`);
    await userButton(page).waitFor();
    const me = await context.request.get(`${origin}/api/user/me`);
    assert.equal(me.status(), 200);
    assert.equal((await me.json()).data.email, email);
  }

  async function logout() {
    await userButton(page).click();
    const api = watchApi(page, '/auth/logout', 'POST');
    await page.locator('#user-center-drawer [data-action="logout"]').click();
    assert.equal((await api).status(), 200);
    await loginButton(page).waitFor();
    assert.equal((await context.request.get(`${origin}/api/user/me`)).status(), 401);
  }

  async function answerUntilLastQuestion(id) {
    const quiz = allTests.find(test => test.id === id);
    assert.ok(quiz);
    await page.locator(`.test-card[data-test-id="${id}"] .start-btn`).click();
    const modal = page.locator('#modal-content');
    await modal.locator('[data-action="start-test"]').click();
    const option = modal.locator('[data-action="select-option"][data-option-index="0"]');
    for (const [index, question] of quiz.questions.entries()) {
      await page.waitForFunction(text => {
        const heading = document.querySelector('#modal-content h3');
        return heading?.textContent.trim() === text;
      }, question.question.trim());
      if (index < quiz.questions.length - 1) await option.click();
    }
    return { modal, lastOption: option };
  }

  async function completeQuiz(id, authenticated) {
    const { modal, lastOption } = await answerUntilLastQuestion(id);
    if (authenticated) {
      const [response] = await Promise.all([
        watchApi(page, '/points/consume', 'POST'),
        lastOption.click(),
      ]);
      assert.equal(response.status(), 200);
      assert.equal((await response.json()).data.charged, 0);
    } else {
      await lastOption.click();
    }
    await modal.locator('.result-emoji').waitFor();
    await modal.locator('[data-action="go-home"]').click();
    await expectHistory(page, id);
  }

  const emailA = 'browser-a@example.test';
  const emailB = 'browser-b@example.test';
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await loginButton(page).waitFor();
  await completeQuiz(guest, false);
  await authenticate(emailA, 'register');
  await completeQuiz(accountA, true);

  const otherTab = await context.newPage();
  await otherTab.goto(origin, { waitUntil: 'domcontentloaded' });
  await userButton(otherTab).waitFor();
  await expectHistory(otherTab, accountA);
  await logout();
  await expectHistory(page, guest);
  await loginButton(otherTab).waitFor({ timeout: 15000 });
  await expectHistory(otherTab, guest);
  await otherTab.close();

  await authenticate(emailB, 'register');
  await completeQuiz(accountB, true);
  await logout();
  await expectHistory(page, guest);
  await authenticate(emailA, 'login');
  await expectHistory(page, accountA);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await userButton(page).waitFor();
  await expectHistory(page, accountA);

  const { modal, lastOption } = await answerUntilLastQuestion(accountA);
  const confirmation = page.locator('.points-confirm-modal');
  // Watch before the triggering click, after the preceding questions are complete.
  const [firstQuote] = await Promise.all([
    watchApi(page, '/points/consume', 'POST'),
    lastOption.click(),
  ]);
  assert.equal(firstQuote.status(), 200);
  assert.equal((await firstQuote.json()).data.confirmationRequired, true);
  await confirmation.locator('[data-act="cancel"]').click();
  await confirmation.waitFor({ state: 'detached' });
  const getBalance = async () => {
    const me = await context.request.get(`${origin}/api/user/me`);
    assert.equal(me.status(), 200);
    return (await me.json()).data.points;
  };
  assert.equal(await getBalance(), 100, 'declining the quote leaves the balance intact');
  await modal.locator('[data-action="select-option"][data-option-index="0"]').click();
  await confirmation.locator('[data-act="ok"]').waitFor();
  const paidRequest = watchApi(page, '/points/consume', 'POST');
  await confirmation.locator('[data-act="ok"]').click();
  const paid = await paidRequest;
  assert.equal(paid.status(), 200);
  assert.equal((await paid.json()).data.charged, 20);
  await modal.locator('.result-emoji').waitFor();
  assert.equal(await getBalance(), 80, 'accepting the quote deducts the configured cost once');

  await modal.locator('[data-action="take-another"]').click();
  const recommendedStart = modal.locator('[data-action="start-test"]');
  const recommendedId = await recommendedStart.getAttribute('data-test-id');
  assert.notEqual(recommendedId, accountA);
  const recommendedQuiz = allTests.find(test => test.id === recommendedId);
  assert.ok(recommendedQuiz);
  await recommendedStart.click();
  await modal.locator('[data-action="select-option"][data-option-index="0"]').click();
  await modal.getByRole('heading', { name: recommendedQuiz.questions[1].question.trim(), exact: true }).waitFor();

  // Hold the first synthetic order request so a second tier click happens
  // while creation is in flight. Release it to the real isolated API.
  const recharge = await context.newPage();
  const createPath = `${origin}/api/orders/create`;
  let releaseOrder;
  const orderAllowed = new Promise(resolve => { releaseOrder = resolve; });
  let noteOrderRequest;
  const orderStarted = new Promise(resolve => { noteOrderRequest = resolve; });
  await recharge.route(createPath, async route => {
    noteOrderRequest();
    await orderAllowed;
    await route.fallback();
  });
  await recharge.goto(`${origin}/recharge.html`, { waitUntil: 'domcontentloaded' });
  const createButton = recharge.locator('#btn-create');
  await recharge.locator('.tier-card[data-idx="0"]').click();
  const orderResponse = watchApi(recharge, '/orders/create', 'POST');
  await createButton.click();
  await Promise.race([orderStarted, orderResponse.then(() => assert.fail('creation should wait for release'))]);
  try {
    await recharge.locator('.tier-card[data-idx="1"]').click();
    assert.equal(await createButton.isDisabled(), true);
    assert.equal(await recharge.locator('.tier-card.selected').getAttribute('data-idx'), '0');
  } finally {
    releaseOrder();
  }
  const created = await orderResponse;
  assert.equal(created.status(), 200);
  assert.equal((await created.json()).data.order.amount, 100);
  await recharge.locator('#step-pay .order-id').waitFor();
  const mine = await context.request.get(`${origin}/api/orders/mine`);
  assert.equal((await mine.json()).data.total, 1, 'single synthetic order created');
  assert.equal(await getBalance(), 80, 'creating an order does not credit points');

  assert.equal(migrations, 0, 'account transitions do not automatically claim legacy history');
  assert.deepEqual(pageErrors, []);
  console.log('PASS real browser/API: accounts, guest and tab isolation, retest confirmation, and synthetic order creation');
} finally {
  try {
    if (browser) await browser.close();
  } finally {
    try {
      if (http.listening) await new Promise((resolve, reject) => http.close(error => error ? reject(error) : resolve()));
      if (prisma) await prisma.$disconnect();
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  }
}
