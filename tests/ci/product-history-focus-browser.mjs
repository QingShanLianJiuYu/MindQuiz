import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const [artifact, mode] = process.argv.slice(2);
assert.ok(artifact && [undefined, '--forward-reload', '--reopen-reload'].includes(mode));
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const profile = process.env.MQ_STABLE_BOOT_PROFILE ?? 'v32';
const site = await startInternalCandidate(artifact, { profile });
const catalog = site.origin + '/candidate/';
const mobile = { width: 320, height: 600 };
const desktop = { width: 1280, height: 800 };
const story = 'twilight-station-story';
const card = (page, id) => page.locator('#test-cards-grid [data-test-id="' + id + '"]');
const action = (page, name) => page.locator('#test-modal [data-action="' + name + '"]');
const usesTouch = page => page.viewportSize().width === mobile.width;

async function activate(page, control) {
  if (usesTouch(page)) return control.tap();
  for (let i = 0; i < 20; i++) {
    if (await control.evaluate(node => node === document.activeElement)) return page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + control);
}

async function closed(page, opener) {
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  assert.equal(await page.locator('#modal-content > *, .confirm-dialog').count(), 0);
  assert.equal(await page.evaluate(() => document.body.style.overflow), '');
  const state = await opener.evaluate(node => {
    const { top, bottom } = node.getBoundingClientRect();
    const active = document.activeElement;
    return { top, bottom, inView: top >= 0 && bottom <= innerHeight,
      focused: node === active, target: active.dataset.testId || active.id || active.tagName };
  });
  assert.ok(state.focused && state.inView, JSON.stringify(state));
  return state;
}

async function progress(page, question, count) {
  assert.equal(await page.locator('[data-quiz-current]').textContent(), String(question));
  assert.equal(await page.locator('[data-quiz-answered]').textContent(), String(count));
}

async function answerFirst(page) {
  await activate(page, action(page, 'start-test'));
  await activate(page, action(page, 'select-option').first());
  await activate(page, action(page, 'next-question'));
  await progress(page, 2, 1);
}

async function rapidReturn(page) {
  // Observe native transitions before the app handles them. Do not alter the close timer.
  await page.addInitScript(() => {
    window.addEventListener('popstate', event => {
      window.returnTrace?.push({
        path: location.pathname, trusted: event.isTrusted, focus: document.activeElement.id,
        closing: document.getElementById('test-modal').classList.contains('modal-leave'),
      });
    });
  });
  await page.goto(catalog);
  await activate(page, page.getByRole('link', { name: '关系与协作' }));
  const anchor = catalog + '#mq-topic-people';
  await page.waitForURL(anchor);
  await page.waitForFunction(() => document.activeElement.id === 'mq-topic-people');
  await activate(page, card(page, story));
  await page.waitForURL(catalog + 'tests/' + story);
  await answerFirst(page);

  await page.evaluate(() => { window.returnTrace = []; });
  await page.goBack();
  await page.waitForURL(anchor);
  await page.goForward();
  await page.waitForURL(catalog + 'tests/' + story);
  const trace = await page.evaluate(() => window.returnTrace);
  assert.deepEqual(trace.map(event => event.path), ['/candidate/', '/candidate/tests/' + story]);
  assert.ok(trace.every(event => event.trusted));
  assert.ok(trace[1].closing, JSON.stringify(trace));
  assert.equal(trace[1].focus, 'mq-topic-people');
  await page.waitForFunction(() => document.activeElement.id === 'test-modal-title');
  assert.equal(await action(page, 'resume-test').count(), 0);
  await activate(page, action(page, 'start-test'));
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 400)));
  await progress(page, 1, 0);
  assert.equal(await action(page, 'select-option').and(page.locator('[aria-pressed=true]')).count(), 0);
  await activate(page, action(page, 'select-option').nth(1));
  await progress(page, 1, 1);
  await page.goBack();
  await page.waitForURL(anchor);
  return { trace, restored: await closed(page, card(page, story)) };
}

async function separateOpeners(page) {
  await page.goto(catalog);
  const restored = [];
  for (const id of ['spirit-animal', 'happiness-source']) {
    const opener = card(page, id);
    await opener.tap();
    await page.waitForURL(catalog + 'tests/' + id);
    await answerFirst(page);
    await action(page, 'close-modal').first().tap();
    await page.locator('[data-confirm="exit"]').tap();
    await page.waitForURL(catalog);
    restored.push(await closed(page, opener));
  }
  return { restored };
}

async function direct(page) {
  await page.goto(catalog + 'tests/' + story);
  await action(page, 'start-test').waitFor();
  await page.reload();
  await action(page, 'close-modal').first().tap();
  await page.waitForURL(catalog);
  return { restored: await closed(page, page.locator('#tests-section h2')) };
}

async function draft(page, { refreshBeforeResume = true, refreshAfterClear = true } = {}) {
  const id = 'communication-style';
  const opener = card(page, id);
  const detail = catalog + 'tests/' + id;
  await page.goto(catalog);
  await opener.tap();
  await page.waitForURL(detail);
  await answerFirst(page);
  const retain = action(page, 'candidate-draft');
  await retain.tap();
  assert.equal(await retain.isChecked(), true);
  await page.locator('[data-candidate-draft-status]').filter({ hasText: '本机已保存进度' }).waitFor();
  const key = 'mindquiz.p02-r01.draft.' + id;
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), [key]);
  await page.goBack();
  await page.waitForURL(catalog);
  const restored = await closed(page, opener);
  if (mode === '--forward-reload') await page.goForward();
  else await opener.tap();
  await page.waitForURL(detail);
  const resume = action(page, 'resume-test');
  await resume.waitFor();
  if (refreshBeforeResume) await page.reload();
  await resume.tap();
  await progress(page, 2, 1);
  await action(page, 'go-back').tap();
  assert.equal(await action(page, 'select-option').first().getAttribute('aria-pressed'), 'true');
  await retain.tap();
  assert.equal(await retain.isChecked(), false);
  await page.locator('[data-candidate-draft-status]').filter({ hasText: '已清除本机草稿' }).waitFor();
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  if (refreshAfterClear) {
    await page.reload();
    await action(page, 'start-test').tap();
    await progress(page, 1, 0);
  }
  return { restored, resumedOnQuestion: 2, refreshBeforeResume, refreshAfterClear };
}

const browser = await engine.launch({ executablePath });
async function check(name, run, viewport = mobile) {
  const touch = viewport === mobile;
  const page = await browser.newPage({ viewport, isMobile: touch, hasTouch: touch });
  page.setDefaultTimeout(8_000);
  const unexpected = [];
  page.on('pageerror', error => unexpected.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (request.method() !== 'GET' || url.origin !== site.origin || url.pathname.startsWith('/api/')) {
      unexpected.push([request.method(), url.pathname]);
    }
  });
  try {
    const result = await run(page);
    assert.deepEqual(unexpected, []);
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    console.log(JSON.stringify({ name, profile, engine: engine.name(), version: browser.version(), viewport, ...result }));
  } finally {
    await page.close();
  }
}

try {
  // Both multi-step reload cases have standalone reproducers on Linux WebKit 26.
  if (mode === '--forward-reload') {
    await check('explicit resume after native Forward and reload', draft);
  } else if (mode === '--reopen-reload') {
    await check('reopen and reload twice, before resume and after clearing', draft);
  } else {
    await check('rapid native Back / Forward / Back', rapidReturn);
    await check('rapid native Back / Forward / Back', rapidReturn, desktop);
    await check('changing cards and explicit exit', separateOpeners);
    await check('direct detail refresh and fallback', direct);
    await check('refresh with opted-in draft', page => draft(page, { refreshAfterClear: false }));
    await check('refresh with cleared draft', page => draft(page, { refreshBeforeResume: false }));
  }
} finally {
  await browser.close();
  await site.close();
}
