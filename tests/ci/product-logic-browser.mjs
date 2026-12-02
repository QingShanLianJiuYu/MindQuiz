import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json')
  : import.meta.url);
const { chromium } = requireBrowser('playwright');
const evidence = process.env.MQ_LOGIC_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });

const { items } = JSON.parse(await readFile(new URL('../../docs/evidence/p03-r03/independent-key.json', import.meta.url)));
const questions = items.map(item => ({
  id: item.id ?? item.questionId,
  category: item.category ?? item.categoryId,
  correct: item.correctOptionId,
  wrong: item.wrongOptionId ?? item.incorrectOptionIds[0],
}));
assert.ok(questions.length >= 12 && questions.length <= 16);

const route = '/candidate/research/logic-challenge/';
const scaleRoute = '/candidate/research/big-five/';
const logicFiles = ['/css/product-logic.css', '/js/productLogic.js', '/js/productLogicView.js', '/js/productCorrectness.js'];
const catalogIds = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
const viewports = [
  { name: 'desktop', width: 1440, height: 900, keyboard: true, correct: () => true },
  { name: 'tablet', width: 768, height: 1024, correct: () => false },
  { name: 'phone', width: 390, height: 844, correct: offset => offset % 2 === 0 },
  { name: 'narrow', width: 320, height: 780, correct: offset => offset < 3 },
  { name: 'short-touch', width: 320, height: 600, correct: offset => offset % 3 === 0 },
];

const modal = page => page.locator('#modal-content');
const action = (page, name) => modal(page).locator(`[data-action="${name}"]`).first();
const option = (page, id) => modal(page).locator(`[data-option-id="${id}"]`);
const reportScore = page => modal(page).locator('[data-logic-correct-count]');
const limits = '完成时间因人而异。结果仅描述这 16 道练习题的作答表现，不用于 IQ、常模排名、诊断或选拔。';

async function assertUseBoundary(page, section) {
  const limit = modal(page).locator(section).getByText(limits, { exact: true });
  assert.equal(await limit.count(), 1, `${section} contains the reviewed research-use boundary`);
  assert.equal(await limit.isVisible(), true, `${section} makes the boundary readable without opening a disclosure`);
}

const questionHeading = page => modal(page).locator('[data-quiz-heading]');

function passed(check, details) {
  console.log(JSON.stringify({ check, result: 'pass', ...details }));
}

async function capture(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, name + '.png'), animations: 'disabled' });
}

async function checkWidth(page) {
  const sizes = await page.evaluate(() => {
    const shell = document.getElementById('modal-content');
    const root = document.documentElement;
    return [root.clientWidth, root.scrollWidth, shell.clientWidth, shell.scrollWidth];
  });
  assert.ok(sizes[1] <= sizes[0] + 1 && sizes[3] <= sizes[2] + 1, `unexpected horizontal scrolling (${sizes.join(',')})`);
}

async function operate(page, target, keyboard, key = 'Enter') {
  if (!keyboard) return target.tap();
  for (let step = 0; step <= 18; ++step) {
    if (await target.evaluate(node => node === document.activeElement)) {
      assert.ok(await target.evaluate(node => node.matches(':focus-visible')));
      await page.keyboard.press(key);
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('Keyboard could not reach ' + await target.innerText());
}

async function state(page, index, count) {
  const position = modal(page).locator('[data-quiz-current]');
  await position.waitFor();
  assert.equal(await position.innerText(), String(index));
  const progress = await modal(page).locator('#candidate-progress').evaluate(node => [node.value, node.max]);
  assert.deepEqual(progress, [count, questions.length]);
}

async function rejectMissing(page, index, count) {
  await action(page, 'next-question').tap({ position: { x: 8, y: 18 } });
  assert.match(await modal(page).getByRole('alert').innerText(), /选|作答|回答/);
  assert.equal(await reportScore(page).count(), 0);
  await state(page, index, count);
}

async function invalidAndEdit(page, expected) {
  const { correct, wrong } = questions[0];
  const choice = option(page, expected);
  const invalidIndex = await choice.getAttribute('data-option-index');
  await choice.evaluate(node => node.dataset.optionIndex = '99');
  await choice.tap();
  assert.equal(await choice.getAttribute('aria-pressed'), 'false');
  await choice.evaluate((node, index) => node.dataset.optionIndex = index, invalidIndex);
  await rejectMissing(page, 1, 0);
  const alternative = expected === correct ? wrong : correct;
  await option(page, alternative).tap();
  await action(page, 'next-question').tap();
  await state(page, 2, 1);
  await action(page, 'go-back').tap();
  assert.equal(await option(page, alternative).getAttribute('aria-pressed'), 'true');
  await choice.tap();
  assert.equal(await option(page, alternative).getAttribute('aria-pressed'), 'false');
  await state(page, 1, 1);
}

async function rapidNextAndExit(page, site) {
  await option(page, questions[0].correct).tap();
  const advance = action(page, 'next-question');
  await advance.scrollIntoViewIfNeeded();
  const bounds = await advance.boundingBox();
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await state(page, 2, 1);
  assert.equal(await modal(page).locator('[data-option-id][aria-pressed="true"]').count(), 0);
  await action(page, 'close-modal').tap();
  const dialog = page.getByRole('alertdialog');
  await dialog.locator('[data-confirm="cancel"]').tap();
  await state(page, 2, 1);
  await action(page, 'close-modal').tap();
  await dialog.locator('[data-confirm="exit"]').tap();
  await page.waitForURL(site.url);
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  await page.goto(site.origin + route);
  await action(page, 'start-test').tap();
  await state(page, 1, 0);
  assert.equal(await modal(page).locator('[data-option-id][aria-pressed="true"]').count(), 0);
}

async function number(locator, expected) {
  assert.equal(Number((await locator.innerText()).match(/\d+/)?.[0]), expected);
}

async function readReport(page, chosen, name, keyboard) {
  const result = questions.map((item, index) => item.correct === chosen[index]);
  const count = result.filter(Boolean).length;
  const accuracy = Math.round(100 * count / questions.length);
  await number(reportScore(page), count);
  await number(modal(page).locator('[data-logic-total]'), questions.length);
  await number(modal(page).locator('[data-logic-accuracy]'), accuracy);
  await assertUseBoundary(page, '.mq-logic-result-head');
  const categories = {};
  questions.forEach(({ category }, index) => {
    categories[category] ??= [0, 0];
    categories[category][0] += Number(result[index]);
    categories[category][1] += 1;
  });
  for (const [id, [correct, total]] of Object.entries(categories)) {
    const row = modal(page).locator(`[data-logic-category="${id}"]`);
    assert.match(await row.innerText(), new RegExp(`\\b${correct}\\s*(?:/|／|题).*?${total}\\b`));
  }
  const reviews = modal(page).locator('[data-logic-question]');
  assert.deepEqual(await reviews.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-logic-question'))),
    questions.map(item => item.id));
  const firstReview = Math.max(0, result.indexOf(false));
  const quickReview = modal(page).getByRole('button', { name: `查看第 ${firstReview + 1} 题解析`, exact: true });
  assert.equal(await quickReview.count(), 1, 'report gives the reader a direct path to the suggested exercise review');
  const bounds = await quickReview.boundingBox();
  assert.ok(bounds?.height >= 44 && bounds.y >= 0 && bounds.y + bounds.height <= page.viewportSize().height,
    'the suggested review has a first-screen touch target');
  const review = reviews.nth(firstReview);
  const heading = review.locator(':scope > summary');
  const reportUrl = page.url();
  await operate(page, quickReview, keyboard);
  assert.ok(await heading.evaluate(node => node === document.activeElement));
  assert.equal(await review.getAttribute('open'), '');
  await heading.press('Enter');
  assert.equal(await review.getAttribute('open'), null);
  await quickReview.click();
  assert.equal(await review.getAttribute('open'), '');
  assert.ok(await heading.evaluate(node => node === document.activeElement));
  assert.equal(page.url(), reportUrl, 'report review leaves the visitor URL untouched');
  assert.equal(await action(page, 'restart-test').innerText(), '用同一套题再练');
  await capture(page, `${name}-suggested-review`);
  const filter = modal(page).locator('[data-logic-missed-filter]');
  const missed = questions.length - count;
  assert.equal(await filter.count(), missed > 0 && missed < questions.length ? 1 : 0,
    'only reports with both correct and missed answers offer an abbreviated review');
  if (await filter.count()) {
    assert.equal(await filter.getAttribute('aria-pressed'), 'false');
    await filter.focus();
    await page.keyboard.press('Space');
    assert.equal(await filter.getAttribute('aria-pressed'), 'true');
    assert.match(await modal(page).locator('[data-logic-review-count]').innerText(), new RegExp(`显示 ${missed} 道未答对的题`));
    const visible = reviews.filter({ visible: true });
    const ids = await visible.evaluateAll(nodes => nodes.map(node => node.dataset.logicQuestion));
    assert.deepEqual(ids, questions.filter((item, index) => !result[index]).map(item => item.id));
    await page.keyboard.press('Tab');
    assert.ok(await visible.first().locator(':scope > summary').evaluate(node => document.activeElement === node));
    await capture(page, `${name}-missed-only`);
    await filter.click();
    assert.equal(await filter.getAttribute('aria-pressed'), 'false');
    assert.equal(await visible.count(), questions.length);
    assert.equal(page.url(), reportUrl);
    await number(reportScore(page), count);
  }

  for (const [index, question] of questions.entries()) {
    const row = modal(page).locator(`[data-logic-question="${question.id}"]`);
    const summary = row.locator(':scope > summary');
    assert.match(await summary.innerText(), result[index] ? /答对|正确/ : /答错|未答对/);
    if (await row.getAttribute('open') === null) await summary.click();
    assert.match(await row.innerText(), /正确答案/);
    assert.match(await row.innerText(), /你的选择|你选了/);
    assert.match(await row.innerText(), /解题过程/);
    assert.equal(await row.locator('[data-logic-selected]').getAttribute('data-logic-selected'), chosen[index]);
    assert.equal(await row.locator('[data-logic-correct]').getAttribute('data-logic-correct'), question.correct);
    assert.ok((await row.locator('[data-logic-explanation]').innerText()).trim().length > 10);
    if (index === 0) await capture(page, `${name}-explanation`);
    await summary.click();
  }
  assert.match(await modal(page).innerText(), /练习建议|接下来怎么练/);
  return { count, accuracy, categories };
}

async function inspectPrivacy(page) {
  assert.equal(await modal(page).locator(
    'input, textarea, [contenteditable], [data-action*="candidate-save"], [data-action*="candidate-share"], ' +
    '[data-action*="candidate-download"], [data-action*="candidate-copy"], [data-action="resume-test"], [data-action="candidate-draft"]',
  ).count(), 0);
  const url = new URL(page.url());
  assert.equal(url.search + url.hash, '');
}

async function storage(page) {
  return page.evaluate(async () => ({
    local: Object.entries(localStorage), session: Object.entries(sessionStorage),
    databases: (await indexedDB.databases()).map(item => item.name), caches: await caches.keys(),
  }));
}

async function journey(browser, site, testCase) {
  const { width, height, name, keyboard, correct } = testCase;
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: !keyboard, isMobile: !keyboard,
    reducedMotion: 'reduce', acceptDownloads: true });
  const traffic = [];
  const errors = [];
  const mutations = [];
  const page = await context.newPage();
  try {
    await page.goto(site.url);
    await page.evaluate(() => {
      localStorage.setItem('mq-logic-test-existing', 'fixture');
      sessionStorage.setItem('mq-logic-test-existing', 'fixture');
    });
    const before = await storage(page);
    const cookies = await context.cookies();
    await context.exposeBinding('mqRecordLogicStorage', (_source, value) => mutations.push(value));
    await context.addInitScript(() => {
      for (const key of ['clear', 'removeItem', 'setItem']) {
        const original = Storage.prototype[key];
        Storage.prototype[key] = function (...args) {
          void globalThis.mqRecordLogicStorage(key);
          return Reflect.apply(original, this, args);
        };
      }
    });
    await context.route('**/*', requestRoute => {
      if (new URL(requestRoute.request().url()).origin === site.origin) return requestRoute.continue();
      errors.push('off origin request');
      return requestRoute.abort();
    });
    page.on('request', request => traffic.push([new URL(request.url()).pathname, request.method(),
      new URL(request.url()).search, request.postData()]));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.status()); });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', event => { if (event.type() === 'error') errors.push(event.text()); });
    page.on('download', () => errors.push('unexpected download'));

    assert.equal((await page.goto(site.origin + route))?.status(), 200);
    await action(page, 'start-test').waitFor();
    assert.match(await modal(page).innerText(), /不计时|不限时/);
    await assertUseBoundary(page, '.mq-logic-intro');
    const intro = await modal(page).innerText();
    await inspectPrivacy(page);
    await checkWidth(page);
    await capture(page, `${name}-intro`);
    await operate(page, action(page, 'start-test'), keyboard);
    await state(page, 1, 0);
    const answers = questions.map((item, index) => correct(index) ? item.correct : item.wrong);
    if (name === 'phone') await invalidAndEdit(page, answers[0]);
    if (name === 'short-touch') await rapidNextAndExit(page, site);
    let figures = 0;
    for (const [index, id] of answers.entries()) {
      assert.equal(await modal(page).locator('[data-option-id]').count(), 4);
      if (keyboard) assert.equal(await questionHeading(page).evaluate(node => node === document.activeElement), true);
      if (name === 'narrow' && index === answers.length - 1) await rejectMissing(page, index + 1, index);
      const description = modal(page).locator('details').first();
      if (await description.count()) {
        ++figures;
        const label = await description.locator('summary').innerText();
        assert.match(label, /文字|图形/);
        if (figures === 1) {
          await operate(page, description.locator('summary'), keyboard);
          assert.ok((await description.innerText()).length > label.length + 10);
          await capture(page, `${name}-graphic-text`);
          await operate(page, description.locator('summary'), keyboard);
          if (keyboard) await questionHeading(page).focus();
        }
      }
      await operate(page, option(page, id), keyboard, 'Space');
      assert.equal(await option(page, id).getAttribute('aria-pressed'), 'true');
      await state(page, index + 1, index + 1);
      await checkWidth(page);
      if (index === 0 || index === answers.length - 1) {
        await capture(page, `${name}-q${index + 1}`);
      }
      await operate(page, action(page, 'next-question'), keyboard);
    }
    assert.ok(figures > 0, 'figure tasks have on-demand text');
    await reportScore(page).waitFor();
    await checkWidth(page);
    await capture(page, `${name}-report`);
    const result = await readReport(page, answers, name, keyboard);
    assert.match(intro, /把你的选择和解法对照着看/);
    await inspectPrivacy(page);
    if (name === 'tablet') {
      await page.goBack();
      await page.waitForURL(site.url);
      await page.goForward();
      await action(page, 'start-test').waitFor();
    } else if (name === 'short-touch') {
      await action(page, 'restart-test').tap();
      await state(page, 1, 0);
      await option(page, questions[0].wrong).tap();
      await page.reload();
      await action(page, 'start-test').waitFor();
    } else {
      await operate(page, action(page, 'close-modal'), keyboard);
      await page.waitForURL(site.url);
    }
    assert.equal(await reportScore(page).count(), 0);
    assert.deepEqual(await storage(page), before);
    assert.deepEqual(await context.cookies(), cookies);
    assert.deepEqual(mutations, []);
    assert.deepEqual(errors, []);
    assert.ok(traffic.every(([path, method, query, body]) => !path.startsWith('/api/') && method === 'GET' && !query && body === null));
    assert.ok(logicFiles.every(path => traffic.some(request => request[0] === path)));
    assert.ok(traffic.every(([path]) => !path.includes('productBigFive') && !path.includes('product-scale')));
    passed('complete logic research journey', {
      viewport: [width, height], input: keyboard ? 'keyboard' : 'touch', questions: answers.length,
      ...result, figures, invalidAndChanged: name === 'phone', lastMissing: name === 'narrow',
      rapidNextAndRestart: name === 'short-touch', backForwardClears: name === 'tablet',
      sameOriginGets: traffic.length, storageWrites: mutations.length, apiRequests: 0,
    });
  } finally {
    await context.close();
  }
}

async function boundaries(browser, regular, scale, logic, both) {
  const statuses = async (site, paths) => Promise.all(paths.map(async path => (await fetch(site.origin + path)).status));
  const page = await browser.newPage();
  try {
    for (const [site, logical, bigFive] of [[regular, false, false], [scale, false, true], [logic, true, false], [both, true, true]]) {
      const found = await statuses(site, [route, ...logicFiles, scaleRoute]);
      assert.deepEqual(found, [route, ...logicFiles].map(() => logical ? 200 : 404).concat(bigFive ? 200 : 404));
      await page.goto(site.url);
      const cards = page.locator('#test-cards-grid [data-test-id]');
      await cards.nth(4).waitFor();
      assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => node.dataset.testId)), catalogIds);
      assert.equal(await page.locator('a[href*="/candidate/research/"]').count(), 0);
    }
    const paths = ['/candidate/', ...catalogIds.map(id => '/candidate/tests/' + id)];
    for (const path of paths) {
      const [ordinary, enabled] = await Promise.all([regular, both].map(async site => (await fetch(site.origin + path)).text()));
      assert.equal(enabled, ordinary, path);
    }
    await page.goto(both.url + 'tests/logic-challenge');
    assert.match(await questionHeading(page).innerText(), /没有找到|未开放|不可用/);
    assert.equal(await action(page, 'start-test').count(), 0);
    passed('independent research modes preserve default catalog', { catalogIds, modes: 4, identicalPublicDocuments: paths.length });
  } finally {
    await page.close();
  }
}

async function resourceRecovery(browser, site) {
  const page = await browser.newPage({ viewport: { width: 320, height: 600 }, hasTouch: true, isMobile: true });
  const pattern = '**/js/productLogic.js';
  try {
    await page.route(pattern, request => request.fulfill({ status: 503, body: 'Synthetic candidate module failure' }));
    await page.goto(site.origin + route);
    const fallback = page.getByRole('alert');
    await fallback.waitFor();
    assert.match(await fallback.textContent(), /未能加载|刷新/);
    const heading = fallback.getByRole('heading');
    assert.equal(await heading.evaluate(node => node === document.activeElement), true);
    const retry = page.getByRole('button', { name: '刷新页面' });
    const directory = page.getByRole('link', { name: '返回测试目录' });
    for (const control of [heading, retry, directory]) {
      const bounds = await control.boundingBox();
      assert.ok(bounds && bounds.y >= 0 && bounds.y + bounds.height <= 600, 'recovery control is inside the first screen');
    }
    assert.equal(await page.locator('#start-random-test, [data-action="start-test"]').count(), 0);
    await capture(page, 'short-touch-resource-failure');
    await directory.tap();
    await page.waitForURL(site.url);
    const cards = page.locator('#test-cards-grid [data-test-id]');
    await cards.nth(4).waitFor();
    assert.equal(await cards.count(), 5);
    await page.goto(site.origin + route);
    await retry.waitFor();
    await page.unroute(pattern);
    const navigation = page.waitForNavigation();
    await retry.tap();
    await navigation;
    await action(page, 'start-test').tap();
    await state(page, 1, 0);
    passed('logic module failure offers refresh and recovers to the first question', { status: 503, viewport: [320, 600] });
  } finally {
    await page.close();
  }
}

const sites = [];
let browser;
try {
  for (const flags of [{}, { enableResearch: true }, { enableLogic: true }, { enableLogic: true, enableResearch: true }]) {
    sites.push(await startProductCandidate(flags));
  }
  browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
  await boundaries(browser, ...sites);
  for (const testCase of viewports) await journey(browser, sites[2], testCase);
  await resourceRecovery(browser, sites[2]);
} finally {
  await browser?.close();
  await Promise.all(sites.map(site => site.close()));
}
