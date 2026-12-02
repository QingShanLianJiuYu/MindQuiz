import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startContentPractice } from '../../scripts/serve-content-practice.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium } = requireBrowser('playwright');
const executablePath = process.env.MQ_CHROMIUM_EXECUTABLE;
const evidence = process.env.MQ_CONTENT_PRACTICE_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });

const studyId = 'study-recall-practice';
const resetId = 'daily-reset-reflection';
const studyFiles = ['/js/productStudyRecall.js', '/js/productStudyRecallContent.js', '/css/product-study-recall.css'];
const resetFiles = ['/js/productDailyReset.js', '/js/productDailyResetContent.js', '/css/product-daily-reset.css'];
const researchPath = profile => '/candidate/research/' + profile + '/';
const faviconPath = '/assets/p02-r03/brand-favicon.svg';
const sharedFiles = ['/js/content-practice-entry.js', '/js/productBrand.js', '/css/style.css',
  '/css/product-candidate.css', '/css/product-brand.css'];
const cases = [
  { name: 'desktop', width: 1440, height: 900, keyboard: true },
  { name: 'phone', width: 390, height: 844, keyboard: false },
  { name: 'short', width: 320, height: 600, keyboard: false },
];
const print = (scenario, details = {}) => console.log(JSON.stringify({ scenario, result: 'pass', ...details }));

async function boundary(site, ownFiles, otherProfile, otherFiles) {
  const successPaths = [new URL(site.url).pathname, ...sharedFiles, faviconPath, ...ownFiles];
  for (const path of successPaths) {
    const response = await fetch(site.origin + path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-security-policy'), /connect-src 'none'/);
    assert.match(response.headers.get('x-robots-tag'), /noindex/);
    if (path === faviconPath) assert.match(response.headers.get('content-type'), /^image\/svg\+xml(?:;|$)/);
    await response.arrayBuffer();
  }
  const head = await fetch(site.url, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  assert.ok(Number(head.headers.get('content-length')) > 0);
  for (const path of ['/', '/candidate/', '/candidate/tests/learning-style', '/candidate/tests/stress-coping',
    '/api/health', '/api/user/me', '/admin.html', '/recharge.html', '/js/main.js', '/js/data.js',
    researchPath('logic-challenge'), researchPath('sequence-memory'), researchPath(otherProfile), ...otherFiles]) {
    const response = await fetch(site.origin + path);
    assert.equal(response.status, 404, path);
    await response.arrayBuffer();
  }
  const write = await fetch(site.url, { method: 'POST' });
  assert.equal(write.status, 405);
  assert.equal(write.headers.get('allow'), 'GET, HEAD');
  await write.arrayBuffer();
  const status = await new Promise((done, fail) => {
    const request = httpRequest(site.url, { headers: { Host: 'localhost' } }, response => {
      response.resume();
      response.on('end', () => done(response.statusCode));
    });
    request.on('error', fail);
    request.end();
  });
  assert.equal(status, 403);
}

async function tabTo(page, control) {
  for (let presses = 0; presses < 10; presses++) {
    if (await control.evaluate(node => node === document.activeElement)) {
      assert.ok(await control.evaluate(node => node.matches(':focus-visible')));
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('Cannot reach the expected control with native Tab.');
}

function operate(page, keyboard) {
  return async control => {
    const bounds = await control.boundingBox();
    assert.ok(bounds?.width >= 44 && bounds.height >= 44);
    if (!keyboard) await control.tap();
    else {
      await tabTo(page, control);
      await page.keyboard.press('Enter');
    }
  };
}

async function select(page, quiz, name, option, keyboard) {
  const group = quiz.locator(`input[type="radio"][name="${name}"]`);
  const target = group.locator(`xpath=self::input[@value="${option}"]`);
  assert.equal(await target.count(), 1);
  if (!keyboard) {
    const label = target.locator('..');
    const bounds = await label.boundingBox();
    assert.ok(bounds?.width >= 44 && bounds.height >= 44);
    await label.tap();
  } else {
    await tabTo(page, group.first());
    await page.keyboard.press('Space');
    for (let index = 0; index < await group.count() && !(await target.isChecked()); index++) {
      await page.keyboard.press('ArrowRight');
    }
  }
  assert.equal(await target.isChecked(), true);
}

async function phase(root, attr, value, headingAttribute) {
  assert.equal(await root.getAttribute(attr), value);
  assert.equal(await root.locator(headingAttribute).evaluate(node => node === document.activeElement), true);
  assert.equal(await root.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
}

async function photograph(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, name + '.png'), animations: 'disabled' });
}

async function inspectSession(browser, site, files, config, exercise) {
  const { width, height, keyboard } = config;
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: !keyboard, isMobile: !keyboard });
  try {
    const errors = [];
    const requests = [];
    const writes = [];
    await context.exposeBinding('recordPracticeStorageWrite', (_source, method) => writes.push(method));
    await context.addInitScript(() => {
      localStorage.setItem('older-summary-fixture', 'kept');
      sessionStorage.setItem('older-session-fixture', 'kept');
      for (const method of ['clear', 'removeItem', 'setItem']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (...args) {
          void globalThis.recordPracticeStorageWrite(method);
          return Reflect.apply(original, this, args);
        };
      }
    });
    await context.route('**/*', route => {
      if (new URL(route.request().url()).origin === site.origin) return route.continue();
      errors.push('Off-origin request');
      return route.abort();
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => requests.push({ url: request.url(), method: request.method() }));
    page.on('download', () => errors.push('Unexpected download'));
    assert.equal((await page.goto(site.url))?.status(), 200);
    assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'), faviconPath);
    // The browser can fetch its tab icon after load or skip it in headless mode.
    const faviconUrl = site.origin + faviconPath;
    const appUrls = () => requests.map(item => item.url).filter(url => url !== faviconUrl);
    const initialCount = appUrls().length;
    await exercise(page, config);
    assert.deepEqual(appUrls().slice(initialCount), [], JSON.stringify(requests));
    assert.ok(requests.every(item => item.method === 'GET' && new URL(item.url).origin === site.origin));
    assert.deepEqual(appUrls().sort(), [site.url, ...[...sharedFiles, ...files].map(path => site.origin + path)].sort());
    const faviconRequests = requests.length - appUrls().length;
    assert.ok(faviconRequests <= 1, JSON.stringify(requests));
    assert.deepEqual(await page.evaluate(async () => ({
      local: Object.entries(localStorage), session: Object.entries(sessionStorage),
      databases: await indexedDB.databases(), caches: await caches.keys(),
    })), {
      local: [['older-summary-fixture', 'kept']], session: [['older-session-fixture', 'kept']],
      databases: [], caches: [],
    });
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    return faviconRequests;
  } finally {
    await context.close();
  }
}

async function exerciseStudy(page, { name, keyboard }) {
  const root = page.locator('main[data-study-recall]');
  const click = operate(page, keyboard);
  const stage = value => phase(root, 'data-study-phase', value, '[data-study-heading]');
  const action = id => root.locator(`[data-study-action="${id}"]`);
  const quiz = root.locator('form[data-study-check]');
  await stage('study');
  assert.match(await root.locator('[data-study-fact="answer"]').innerText(), /靠近灯，墙上的影子变大.*靠近墙，墙上的影子变小/);
  assert.equal(await quiz.count(), 0);
  await click(action('review'));
  await stage('review');
  const direct = await root.locator('[data-study-lesson]').innerHTML();
  assert.equal(await quiz.count(), 0);
  await click(action('restart'));
  await click(action('cover'));
  await stage('recall');
  assert.equal(await root.locator('[data-study-fact], [data-study-lesson]').count(), 0);
  assert.equal(await root.locator('[data-study-prompt]').count(), 3);
  await photograph(page, name + '-study-recall');
  await click(action('review'));
  await stage('review');
  assert.equal(await root.locator('[data-study-lesson]').innerHTML(), direct);

  for (const [numerator, first] of [[1, 'toward-lamp'], [2, 'toward-wall']]) {
    await click(action('check'));
    await stage('check');
    assert.equal(await quiz.locator('input:checked').count(), 0);
    assert.equal(await root.locator('[data-study-correct]').count(), 0);
    await click(quiz.getByRole('button', { name: '查看核对' }));
    assert.equal(await root.getAttribute('data-study-phase'), 'check');
    await select(page, quiz, 'shadow-size', first, keyboard);
    await select(page, quiz, 'shadow-conditions', 'fixed-and-parallel', keyboard);
    await click(quiz.getByRole('button', { name: '查看核对' }));
    await stage('results');
    assert.equal(await root.locator('[data-study-heading]').innerText(), `本次核对 ${numerator}/2`);
    assert.deepEqual(await root.locator('[data-study-result]').evaluateAll(rows => rows.map(node => node.dataset.studyResult)),
      ['shadow-size', 'shadow-conditions']);
    assert.deepEqual(await root.locator('[data-study-correct]').allTextContents(),
      ['正确答案：向墙移动', '正确答案：保持灯和墙不动，纸片始终与墙平行']);
    const reasons = await root.locator('[data-study-reason]').allTextContents();
    assert.match(reasons[0], /离灯更远.*影子会变小/);
    assert.match(reasons[1], /只改变纸片与灯的距离/);
    assert.equal(await root.locator('[data-study-selected-reason]').count(), 2 - numerator);
    if (numerator === 1) assert.match(await root.locator('[data-study-selected-reason]').innerText(), /越靠近点光源.*影子会变大/);
    assert.doesNotMatch(await root.innerText(), /%|准确率|学习型|匹配度|排名/);
    await photograph(page, name + '-study-' + numerator + '-of-2');
    await click(action('review'));
    await stage('review');
    assert.equal(await root.locator('[data-study-lesson]').innerHTML(), direct);
  }
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  assert.equal(await root.getAttribute('data-study-phase'), 'study');
  assert.equal(await root.locator('input, [data-study-result]').count(), 0);
}

async function exerciseReset(page, { name, keyboard }) {
  const root = page.locator('main[data-daily-reset]');
  const click = operate(page, keyboard);
  const stage = value => phase(root, 'data-daily-reset-phase', value, '[data-reset-heading]');
  const action = id => root.locator(`[data-reset-action="${id}"]`);
  function plans() {
    return root.locator('[data-reset-plan]').evaluateAll(cards => cards.map(card => ({
      id: card.dataset.resetPlan, details: Array.from(card.querySelectorAll('[data-reset-detail]'), node => node.textContent),
    })));
  }
  await stage('intro');
  assert.match(await root.locator('[data-reset-scenario]').innerText(), /^想象手工小组/);
  await click(action('compare'));
  await stage('compare');
  const compared = await plans();
  assert.equal(compared.length, 2);
  assert.match(compared[0].details[1], /愿意回来时.*折这一张/);
  assert.match(compared[0].details[2], /还没准备好.*留到下次/);
  assert.match(compared[1].details[0], /不方便也没关系/);
  assert.match(compared[1].details[1], /对方愿意时/);
  assert.match(compared[1].details[2], /不愿意时，就到这里/);
  await click(action('clear'));
  for (const option of compared) {
    await stage('intro');
    await click(root.locator(`[data-reset-choice="${option.id}"]`));
    await stage('one');
    assert.deepEqual(await plans(), [option]);
    assert.equal(await root.locator('input, form, textarea, canvas').count(), 0);
    assert.doesNotMatch(await root.innerText(), /评分|准确率|匹配度|心理平衡|人格|诊断|治愈/);
    await photograph(page, name + '-reset-' + option.id);
    await click(action('clear'));
  }
  await click(action('compare'));
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  assert.equal(await root.getAttribute('data-daily-reset-phase'), 'intro');
  assert.deepEqual(await plans(), []);
}

await assert.rejects(() => startContentPractice(), /Choose/);
await assert.rejects(() => startContentPractice({ profile: 'learning-style' }), /Choose/);
await assert.rejects(() => startContentPractice({ profile: studyId, port: -1 }), /Invalid/);
const study = await startContentPractice({ profile: studyId });
let reset;
let browser;
try {
  reset = await startContentPractice({ profile: resetId });
  await boundary(study, studyFiles, resetId, resetFiles);
  await boundary(reset, resetFiles, studyId, studyFiles);
  print('profile allowlists and loopback boundary');
  browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  for (const config of cases) {
    const studyFavicon = await inspectSession(browser, study, studyFiles, config, exerciseStudy);
    print(config.name + ' study practice', { checks: ['mixed 1/2', 'all correct 2/2'], keyboard: config.keyboard,
      browser: browser.version(), browserFaviconRequests: studyFavicon });
    const resetFavicon = await inspectSession(browser, reset, resetFiles, config, exerciseReset);
    print(config.name + ' daily reset', { compared: ['pause-return', 'ask-with-consent'], keyboard: config.keyboard,
      browser: browser.version(), browserFaviconRequests: resetFavicon });
  }
} finally {
  await browser?.close();
  await reset?.close();
  await study.close();
}
