import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { startProductCandidate } from './source/scripts/serve-product-candidate.mjs';
import { routeBrowserAsset } from './source/tests/ci/browser-assets.mjs';
import { allTests } from './source/js/data.js';
import { logicTest } from './source/js/productLogic.js';

const requireBrowser = createRequire(resolve(process.env.QA_BROWSER_DIR || '/workspace/scratch/mindquiz-dev/tools', 'package.json'));
const { webkit } = requireBrowser('playwright');

const exact = 'c5fdc5a3a1dad511e5e3fdef5180641b196d1435';
const profiles = [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, touch: false },
  { name: 'touch', viewport: { width: 390, height: 844 }, touch: true },
];
const snapshot = new URL('./source/', import.meta.url);
const screenshots = new URL('./screenshots/', import.meta.url);
await mkdir(screenshots, { recursive: true });
const old = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  const selected = path === '/' ? '/index.html' : path;
  if (request.method !== 'GET' || !/^\/(index\.html|favicon\.svg|css\/style\.css|js\/[A-Za-z]+\.js)$/.test(selected)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL('.' + selected, snapshot));
    const type = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml' }[selected.split('.').at(-1)];
    response.writeHead(200, {'Content-Type': type + '; charset=utf-8'}).end(data);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
});
old.listen(0, '127.0.0.1');
await once(old, 'listening');
const legacy = 'http://127.0.0.1:' + old.address().port;

const site = await startProductCandidate({
  enableResearch: true, enableCareer: true, enableLogic: true, enableMemory: true,
  enablePairPlan: true, enableDecisionChecklist: true,
});
const browser = await webkit.launch({ headless: true, executablePath: webkit.executablePath() });
const modal = page => page.locator('#modal-content');
const button = (scope, name) => scope.locator(`[data-action="${name}"]`).first();
const quizChoice = (page, id) => modal(page).locator(`[data-option-id="${id}"]`);
const stage = (page, prefix, name) => page.locator(`main[data-${prefix}-stage="${name}"]`).waitFor();
const dimensions = page => page.evaluate(() => ({
  width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth,
}));
function note(event) {
  console.log(JSON.stringify({ source: exact, webkit: browser.version(), ...event }));
}

async function screenshot(page, profile, key) {
  await page.screenshot({ path: new URL(profile.name + '-' + key + '.png', screenshots).pathname, animations: 'disabled' });
}
async function open(page, url) {
  assert.equal((await page.goto(url, { waitUntil: 'domcontentloaded' })).status(), 200);
}
async function numbered(page, number) {
  await page.waitForFunction(expected => document.querySelector('[data-quiz-current]')?.textContent.trim() === String(expected), number);
}
async function scoredResearch(page, activate, url, total, idPrefix, option) {
  await open(page, url);
  await activate(button(modal(page), 'start-test'));
  for (let index = 1; index <= total; ++index) {
    await numbered(page, index);
    assert.equal(await page.locator('#candidate-progress').evaluate(progress => progress.max), total);
    await activate(quizChoice(page, idPrefix + String(index).padStart(2, '0') + '-' + option));
    await activate(button(modal(page), 'next-question'));
  }
}
const testCases = {
  legacy: async (page, activate) => {
    await open(page, legacy + '/');
    const card = page.locator('.test-card[data-test-id="spirit-animal"]');
    await card.waitFor();
    assert.equal(await page.locator('.test-card').count(), 30);
    await activate(card.locator('.start-btn'));
    await activate(button(modal(page), 'start-test'));
    const questions = allTests.find(test => test.id === 'spirit-animal').questions;
    for (const question of questions) {
      await page.waitForFunction(text => document.querySelector('#modal-content h3')?.textContent.trim() === text, question.question.trim());
      await activate(modal(page).locator('[data-action=select-option][data-option-index="0"]'));
    }
    await modal(page).locator('.result-emoji').waitFor();
    const count = await page.evaluate(async () => (await import('/js/history.js')).getTestHistory().filter(result => result.testId === 'spirit-animal').length);
    assert.equal(count, 1);
    return { cards: 30, quiz: 'spirit-animal', total: questions.length, history: count };
  },
  catalog: async (page, activate) => {
    await open(page, site.url);
    const cards = page.locator('.test-card[data-test-id]');
    await cards.first().waitFor();
    const ids = await cards.evaluateAll(items => items.map(item => item.dataset.testId));
    assert.deepEqual(ids, ['spirit-animal','communication-style','happiness-source','ei-person','meeting-role']);
    await activate(cards.first());
    assert.equal(new URL(page.url()).pathname, '/candidate/tests/spirit-animal');
    await activate(button(modal(page), 'start-test'));
    await numbered(page, 1);
    await activate(modal(page).locator('[data-action=select-option]').first());
    await activate(button(modal(page), 'next-question'));
    await numbered(page, 2);
    return { ids, opened: 'spirit-animal', advancedTo: 2 };
  },
  'big-five': async (page, activate) => {
    await scoredResearch(page, activate, site.researchUrl, 50, 'BF50-', '3');
    const scores = modal(page).locator('[data-scale-score]');
    await scores.first().waitFor();
    const observed = await scores.evaluateAll(items => items.map(item => Number(item.dataset.scaleScore)));
    assert.deepEqual(observed, [30,30,30,30,30]);
    return { answered: 50, dimensionScores: observed };
  },
  career: async (page, activate) => {
    await scoredResearch(page, activate, site.careerUrl, 18, 'CI18-', '3');
    const scores = modal(page).locator('[data-scale-score]');
    await scores.first().waitFor();
    const observed = await scores.evaluateAll(items => items.map(item => Number(item.dataset.scaleScore)));
    assert.deepEqual(observed, [9,9,9,9,9,9]);
    return { answered: 18, dimensionScores: observed };
  },
  logic: async (page, activate) => {
    await scoredResearch(page, activate, site.logicUrl, 16, 'LGC-', 'A');
    await modal(page).locator('[data-logic-correct-count]').waitFor();
    const parseNumber = async selector => Number((await modal(page).locator(selector).innerText()).match(/\d+/)?.[0]);
    const count = logicTest.questions.filter(question => question.correctOptionId.endsWith('-A')).length;
    assert.equal(await parseNumber('[data-logic-correct-count]'), count);
    assert.equal(await parseNumber('[data-logic-total]'), 16);
    assert.equal(await modal(page).locator('[data-logic-question]').count(), 16);
    const review = modal(page).locator('[data-logic-question]:not([open])').first();
    const reviewId = await review.getAttribute('data-logic-question');
    const reviewed = modal(page).locator('[data-logic-question="' + reviewId + '"]');
    await activate(reviewed.locator(':scope > summary'));
    await reviewed.locator('[data-logic-explanation]').waitFor();
    assert.ok((await reviewed.locator('[data-logic-explanation]').innerText()).length > 10);
    return { answered: 16, correct: count, reviewed: 1 };
  },
  memory: async (page, activate) => {
    const scope = page.locator('main[data-memory-research]');
    await open(page, site.memoryUrl);
    await stage(page, 'memory', 'intro');
    await activate(button(scope, 'memory-begin'));
    const targets = ['649', '397', '5817', '75213', '86624'];
    for (const target of targets) {
      await stage(page, 'memory', 'study');
      assert.equal((await scope.locator('[data-memory-stimulus] [data-memory-value]').allTextContents()).join(''), target);
      await activate(button(scope, 'memory-cover'));
      await stage(page, 'memory', 'recall');
      assert.equal(await scope.locator('[data-memory-stimulus]').count(), 0);
      for (const digit of target) await activate(scope.locator(`[data-digit="${digit}"]`));
      await activate(button(scope, 'memory-submit'));
      await stage(page, 'memory', 'feedback');
      assert.deepEqual(await scope.locator('[data-memory-position-match]').evaluateAll(rows => rows.map(row => row.dataset.memoryPositionMatch)), [...target].map(() => 'true'));
      await activate(button(scope, 'memory-next'));
    }
    await stage(page, 'memory', 'summary');
    assert.equal(await scope.locator('[data-memory-review]').count(), 5);
    return { rounds: 5, correctPositions: 20, completeSequences: 5 };
  },
  pair: async (page, activate) => {
    const scope = page.locator('main[data-pair-research]');
    const action = action => activate(button(scope, 'pair-' + action));
    const choose = ['DPA-01-edges', 'DPA-02-shared', 'DPA-03-inspect', 'DPA-04-keep'];
    await open(page, site.pairPlanUrl);
    await stage(page, 'pair', 'intro');
    await action('begin');
    for (let seat = 0; seat < 2; ++seat) {
      await stage(page, 'pair', 'handoff');
      assert.equal(await scope.locator('[data-option-id]').count(), 0);
      await action('take-device');
      await stage(page, 'pair', 'consent');
      await action('consent');
      await stage(page, 'pair', 'answer');
      assert.equal(await scope.locator('input:checked').count(), 0);
      for (const id of choose) {
        const radio = scope.locator(`input[data-option-id="${id}"]`);
        await activate(radio.locator('..'));
        assert.ok(await radio.isChecked());
      }
      await action('prepare-offer');
      await stage(page, 'pair', 'offer');
      await activate(scope.locator(`[data-action="pair-lock"][data-option-id="${choose[0]}"]`));
    }
    for (let seat = 0; seat < 2; ++seat) {
      await stage(page, 'pair', 'handoff');
      await action('take-device');
      await stage(page, 'pair', 'confirm');
      assert.equal(await scope.locator('[data-option-id]').count(), 0);
      await action('ack-theme');
    }
    await stage(page, 'pair', 'shared');
    assert.equal(await scope.locator('[data-pair-prompt]').innerText(), '要不要各找两块直边的拼图，再一起看看能从哪段边开始？');
    assert.equal(await scope.locator('input,textarea,[data-option-id]').count(), 0);
    return { seats: 2, consentedOutputs: 1, privateChoicesDisplayed: false };
  },
  decision: async (page, activate) => {
    const scope = page.locator('main[data-decision-checklist]');
    await open(page, site.decisionChecklistUrl);
    await stage(page, 'decision', 'choose');
    await activate(scope.locator('[data-action=decision-select][data-decision-option="DCU-01-time"]'));
    await stage(page, 'decision', 'checklist');
    assert.equal(await scope.locator('[data-decision-check]').count(), 1);
    assert.match(await scope.innerText(), /试摆一轮/);
    assert.match(await scope.innerText(), /把三件放回原处/);
    await activate(button(scope, 'decision-clear'));
    await stage(page, 'decision', 'choose');
    assert.equal(await scope.locator('[data-decision-check]').count(), 0);
    return { selected: 'DCU-01-time', cleared: true };
  },
};

let failures = 0;
async function run(profile) {
  for (const [key, journey] of Object.entries(testCases)) {
    if (process.env.MQ_WEBKIT_FILTER && !new RegExp(process.env.MQ_WEBKIT_FILTER).test(`${profile.name}/${key}`)) continue;
    const context = await browser.newContext({ viewport: profile.viewport, isMobile: profile.touch, hasTouch: profile.touch, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    const unwantedRequests = [];
    const responses = [];
    const jsErrors = [];
    const requests = [];
    let testState = {};
    try {
      await page.addInitScript(() => {
        const events = window.__observedSmokeInput = { touches: 0, pointers: {}, clicks: 0 };
        addEventListener('touchstart', event => { if (event.isTrusted) events.touches++; }, { capture: true, passive: true });
        addEventListener('pointerdown', event => {
          if (event.isTrusted) events.pointers[event.pointerType] = (events.pointers[event.pointerType] || 0) + 1;
        }, true);
        addEventListener('click', event => { if (event.isTrusted) events.clicks++; }, true);
      });
      await context.route('**/*', route => {
        const req = route.request();
        const url = new URL(req.url());
        if (key === 'legacy') {
          if (url.hostname === 'localhost' && url.port === '3001' && url.pathname === '/api/user/me') {
            return route.fulfill({ status: 401, contentType: 'application/json', headers: {
              'Access-Control-Allow-Origin': legacy, 'Access-Control-Allow-Credentials': 'true',
            }, body: '{"code":401,"message":"local guest fixture"}' });
          }
          return routeBrowserAsset(route, legacy);
        }
        if (url.origin === site.origin && req.method() === 'GET') return route.continue();
        unwantedRequests.push({ url: req.url(), method: req.method() });
        return route.abort();
      });
      page.on('pageerror', error => jsErrors.push(error.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('response', res => { if (res.status() >= 400) responses.push([res.url(),res.status()]); });
      page.on('request', req => requests.push([req.method(), req.url()]));
      const activate = async node => profile.touch ? node.tap() : node.click();
      testState = await journey(page, activate);
      const fit = await dimensions(page);
      const requestCount = requests.length;
      const features = await page.evaluate(() => ({ touchPoints: navigator.maxTouchPoints, dpr: devicePixelRatio, ...window.__observedSmokeInput }));
      assert.ok(features.clicks > 0, JSON.stringify(features));
      if (profile.touch) assert.ok(features.touches > 0 || features.pointers.touch > 0, JSON.stringify(features));
      else assert.ok(features.pointers.mouse > 0, JSON.stringify(features));
      assert.deepEqual(jsErrors, []);
      if (key !== 'legacy') {
        assert.ok(fit.scrollWidth <= fit.width + 1, JSON.stringify(fit));
        assert.deepEqual(errors, []);
        assert.deepEqual(unwantedRequests, []);
        assert.deepEqual(responses, []);
        if (key !== 'catalog') {
          assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0,0]);
          assert.deepEqual(await context.cookies(), []);
        }
      }
      await screenshot(page, profile, key);
      note({ result: 'pass', profile: profile.name, viewport: profile.viewport, key, features, fit, requestCount, responses, consoleErrors: errors, ...testState });
    } catch (error) {
      ++failures;
      await screenshot(page, profile, key + '-failure').catch(() => {});
      note({ result: 'fail', profile: profile.name, viewport: profile.viewport, key, error: error.message,
        url: page.url(), jsErrors, errors, responses, unwantedRequests, ...testState });
    } finally {
      await context.close();
    }
  }
}

try {
  note({ phase: 'start', binary: webkit.executablePath(), platform: process.platform });
  for (const profile of profiles) await run(profile);
  note({ phase: 'summary', failures });
  if (failures) process.exitCode = 1;
} finally {
  await browser.close();
  await site.close();
  await new Promise(resolve => old.close(resolve));
}
