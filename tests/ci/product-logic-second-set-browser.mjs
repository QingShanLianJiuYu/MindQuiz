import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildInternalCandidate } from '../../scripts/build-internal-candidate.mjs';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const evidence = process.env.MQ_LOGIC_SETS_EVIDENCE_DIR;
const options = { profile: 'v3' };
const first = '/candidate/research/logic-challenge/';
const second = '/candidate/research/logic-challenge-set-2/';
const secondBank = '/js/productLogicSecondSet.js';
const directory = '/candidate/';
const returnPath = directory + '#mq-practice-logic-challenge';
const sentinel = ['mindquiz.p02-r01.history', '[]'];
const temp = await mkdtemp(join(tmpdir(), 'mindquiz-second-logic-'));
const action = (page, name) => page.locator(`#modal-content [data-action="${name}"]`);
const heading = page => page.locator('#modal-content [data-quiz-heading]');
const tag = page => page.locator('[data-logic-set]');
const other = page => page.locator('a[data-logic-set-link]');

async function tabTo(page, locator) {
  for (let index = 0; index < 32; index++) {
    if (await locator.evaluate(node => node === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail('Expected normal Tab navigation to reach the visible logic control.');
}

async function photograph(page, form, scene) {
  if (evidence) await page.screenshot({ path: join(evidence, `${engine.name()}-${form}-${scene}.png`), animations: 'disabled' });
}

async function boundary(original, expanded) {
  for (const path of [second, secondBank]) {
    assert.equal((await fetch(original.origin + path)).status, 404, path);
    assert.equal((await fetch(expanded.origin + path)).status, 200, path);
  }
  assert.equal((await fetch(expanded.origin + second, { method: 'POST' })).status, 405);
  console.log(JSON.stringify({ engine: engine.name(), boundary: 'original extension rejects new route and bank; V3 accepts', result: 'pass' }));
}

async function journey(browser, site, { name, viewport, touch, vector, correct }) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  const requests = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  context.on('request', request => requests.push([request.method(), new URL(request.url())]));
  const activate = async control => {
    await control.waitFor();
    if (touch) await control.tap();
    else {
      await tabTo(page, control);
      await page.keyboard.press('Enter');
    }
  };
  const intro = async (label, path, follow) => {
    await action(page, 'start-test').waitFor();
    assert.equal(new URL(page.url()).pathname, path);
    assert.match(await tag(page).innerText(), label);
    assert.equal(await other(page).getAttribute('href'), follow);
    assert.ok(await heading(page).evaluate(node => node === document.activeElement));
  };
  try {
    await page.goto(site.origin + directory);
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), sentinel);
    assert.equal(await page.locator('[data-internal-practice="logic-challenge-set-2"]').count(), 0);
    const originalCard = page.locator('[data-internal-practice="logic-challenge"]');
    await activate(originalCard);
    await intro(/第一套.*16 道原题/, first, second);
    assert.equal(requests.some(([, requestUrl]) => requestUrl.pathname === secondBank), false);
    await activate(action(page, 'start-test'));
    assert.equal(await page.locator('[data-option-id="LGC-01-A"]').count(), 1);
    assert.equal(await other(page).count(), 0);
    await activate(action(page, 'close-modal'));
    await activate(page.locator('[data-confirm="exit"]'));
    await page.waitForURL(site.origin + returnPath);
    await page.waitForFunction(() => document.activeElement?.id === 'mq-practice-logic-challenge');
    await activate(originalCard);
    await intro(/第一套/, first, second);
    if (!touch) {
      await activate(action(page, 'start-test'));
      for (let index = 1; index <= 16; index++) {
        const id = `LGC-${String(index).padStart(2, '0')}-A`;
        await activate(page.locator(`[data-option-id="${id}"]`));
        await activate(action(page, 'next-question'));
      }
      await page.locator('[data-logic-correct-count]').waitFor();
      assert.equal(await page.locator('[data-logic-correct-count]').innerText(), '4');
      assert.equal(await page.locator('[data-logic-total]').innerText(), '16');
      assert.equal(await page.locator('[data-logic-question^="LGC-"]').count(), 16);
      assert.match(await tag(page).innerText(), /第一套/);
      await photograph(page, name, 'original-result-overview');
    }
    await activate(other(page));
    await intro(/第二套.*8 道新题/, second, first);
    assert.match(await heading(page).innerText(), /第二套/);
    assert.match(await page.locator('#modal-content').innerText(), /分数不宜直接比较/);
    await photograph(page, name, 'second-intro');
    await activate(action(page, 'start-test'));
    await activate(action(page, 'next-question'));
    assert.match(await page.locator('#candidate-question-error').innerText(), /请先选择/);
    const graphic = page.locator('[data-logic-visual] details');
    await activate(graphic.locator('summary'));
    assert.match(await graphic.innerText(), /下排.*空心三角形.*实心正方形.*待补格/);
    await photograph(page, name, 'graphic-description');
    for (const [index, letter] of [...vector].entries()) {
      const id = `LG2-${String(index + 1).padStart(2, '0')}`;
      assert.equal(await page.locator('[data-quiz-current]').innerText(), String(index + 1));
      assert.equal(await page.locator('[data-logic-correct]').count(), 0);
      await activate(page.locator(`[data-option-id="${id}-${letter}"]`));
      await activate(action(page, 'next-question'));
    }
    await page.locator('[data-logic-correct-count]').waitFor();
    assert.equal(await page.locator('[data-logic-correct-count]').innerText(), String(correct));
    assert.equal(await page.locator('[data-logic-total]').innerText(), '8');
    assert.equal(await page.locator('[data-logic-question]').count(), 8);
    assert.equal(await page.locator('[data-logic-question^="LGC-"]').count(), 0);
    assert.equal(await other(page).getAttribute('href'), first);
    assert.equal(await page.locator('[data-action*="save"],[data-action*="share"],[data-action*="draft"]').count(), 0);
    await photograph(page, name, 'second-result-overview');
    await activate(page.locator('[data-logic-review-start]'));
    assert.ok(await page.evaluate(() => document.activeElement.matches('[data-logic-question][open] > summary')));
    const versions = page.locator('.mq-logic-report-footer details');
    await activate(versions.locator('summary'));
    assert.match(await versions.innerText(), /logic-set-2-rc12-content-v1[\s\S]+logic-set-2-rc12-scoring-v1[\s\S]+logic-set-2-rc12-report-v1/);
    await photograph(page, name, 'second-report');
    await activate(action(page, 'restart-test'));
    await page.locator('[data-option-id="LG2-01-A"]').waitFor();
    assert.equal(await page.locator('[aria-pressed="true"]').count(), 0);
    await page.reload();
    await intro(/第二套/, second, first);
    await activate(other(page));
    await intro(/第一套/, first, second);
    await page.goBack();
    await intro(/第二套/, second, first);
    assert.deepEqual(await page.evaluate(() => ({ local: Object.entries(localStorage), session: Object.entries(sessionStorage) })),
      { local: [sentinel], session: [] });
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(errors, []);
    assert.ok(requests.every(([method, requestUrl]) => method === 'GET' && requestUrl.origin === site.origin && !requestUrl.pathname.startsWith('/api/')));
    console.log(JSON.stringify({ engine: engine.name(), browser: browser.version(), name, viewport,
      firstSetScore: touch ? null : '4/16', score: `${correct}/8`, originalReturnFocus: true,
      sameSetRetry: true, reciprocalRoute: true, result: 'pass' }));
  } finally {
    await context.close();
  }
}

let original;
let expanded;
let browser;
try {
  if (evidence) await mkdir(evidence, { recursive: true });
  const prior = join(temp, 'extension');
  const next = process.argv[2] || join(temp, 'v3');
  await buildInternalCandidate(prior, { profile: 'extension' });
  if (!process.argv[2]) await buildInternalCandidate(next, options);
  original = await startInternalCandidate(prior, { profile: 'extension' });
  expanded = await startInternalCandidate(next, options);
  await boundary(original, expanded);
  browser = await engine.launch({ headless: true, executablePath });
  await journey(browser, expanded, { name:'desktop', viewport: { width: 1440, height: 900 }, touch: false, vector: 'AAAAAAAA', correct: 2 });
  await journey(browser, expanded, { name:'short', viewport: { width: 320, height: 600 }, touch: true, vector: 'BACDADCB', correct: 8 });
} finally {
  await browser?.close();
  await expanded?.close();
  await original?.close();
  await rm(temp, { recursive: true, force: true });
}
