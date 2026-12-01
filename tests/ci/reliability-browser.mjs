import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { routeBrowserAsset } from './browser-assets.mjs';

const { chromium } = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const executablePath = process.env.QA_CHROMIUM_EXECUTABLE;
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
const origin = process.env.QA_SITE_ORIGIN || 'http://127.0.0.1:5500';
const spirit = 'spirit-animal';
const other = 'communication-style';
const questionNumber = '.question-number-flip';
const caseFilter = process.env.QA_RELIABILITY_FILTER && new RegExp(process.env.QA_RELIABILITY_FILTER);

function action(scope, name) {
  return scope.locator('[data-action="' + name + '"]');
}

async function questionIs(page, index) {
  await page.waitForFunction(({ selector, index }) =>
    document.querySelector(selector)?.textContent.trim() === String(index), { selector: questionNumber, index });
}

function snapshot(page) {
  return page.evaluate(async ({ selector }) => {
    const { getTestHistory } = await import('/js/history.js');
    return {
      question: Number(document.querySelector(selector)?.textContent),
      heading: document.querySelector('#modal-content h3')?.textContent.trim(),
      reports: document.querySelectorAll('#modal-content .result-emoji').length,
      reportInstalls: window.__quizReliabilityReportInstalls,
      history: getTestHistory().map(({ testId, resultKey }) => ({ testId, resultKey })),
      quota: Number(localStorage.getItem('quiz_free_count') || 0),
      writes: { ...window.__quizReliabilityWrites },
    };
  }, { selector: questionNumber });
}

async function openQuiz(page, modal, id = spirit, keyboard = false) {
  const card = page.locator('.test-card[data-test-id="' + id + '"] .start-btn');
  if (keyboard) await card.press('Enter');
  else await card.click();
  const start = action(modal, 'start-test');
  if (keyboard) await start.press('Enter');
  else await start.click();
  await questionIs(page, 1);
}

function option(modal, index = 0) {
  return modal.locator('[data-action="select-option"][data-option-index="' + index + '"]');
}

async function answerThrough(page, modal, first, last) {
  for (let index = first; index <= last; index++) {
    await questionIs(page, index);
    await option(modal).click();
  }
}

function assertIncomplete(actual) {
  assert.equal(actual.reports, 0, 'no complete report for partial answers');
  assert.equal(actual.reportInstalls, 0, 'partial answers never rendered a complete report');
  assert.deepEqual(actual.history, [], 'no completed history for partial answers');
  assert.deepEqual(actual.writes, { history: 0, quota: 0 }, 'no history or quota writes for partial answers');
  assert.equal(actual.quota, 0, 'guest quota stays unchanged for partial answers');
}

let failures = 0;

async function withQuiz(label, settings, run) {
  if (caseFilter && !caseFilter.test(label)) return;
  const mobile = settings.mobile ?? false;
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  const page = await context.newPage();
  const modal = page.locator('#modal-content');
  const pageErrors = [];
  const writeRequests = [];
  let releaseAuth;
  const authGate = settings.holdAuth ? new Promise(resolve => { releaseAuth = resolve; }) : Promise.resolve();
  try {
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.addInitScript(() => {
      window.__quizReliabilityWrites = { history: 0, quota: 0 };
      window.__quizReliabilityReportInstalls = 0;
      document.addEventListener('DOMContentLoaded', () => {
        const root = document.querySelector('#modal-content');
        new MutationObserver(records => {
          for (const record of records) {
            const inserted = [...record.addedNodes].some(node =>
              node.nodeType === Node.ELEMENT_NODE && (node.matches('.result-emoji') || node.querySelector('.result-emoji')));
            if (inserted) window.__quizReliabilityReportInstalls++;
          }
        }).observe(root, { childList: true });
      });
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'quiz_site_history:guest' || key === 'quiz_site_history') window.__quizReliabilityWrites.history++;
        if (key === 'quiz_free_count') window.__quizReliabilityWrites.quota++;
        return originalSetItem.call(this, key, value);
      };
    });
    await page.route('**/*', async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.pathname.startsWith('/api/')) {
        if (request.method() !== 'GET') writeRequests.push(url.pathname);
        if (request.method() !== 'GET' || url.pathname !== '/api/user/me') return route.abort();
        await authGate;
        return route.fulfill({
          status: 401,
          contentType: 'application/json',
          headers: { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' },
          body: JSON.stringify({ code: 401, message: 'CI guest' }),
        });
      }
      return routeBrowserAsset(route, origin);
    });
    await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
    await settings.beforeQuiz?.({ page, releaseAuth });
    await openQuiz(page, modal, spirit, settings.keyboard);
    const actual = await run({ page, modal, releaseAuth });
    assert.deepEqual(pageErrors, [], 'unexpected uncaught browser errors');
    assert.deepEqual(writeRequests, [], 'guest quiz must not call write APIs');
    console.log(JSON.stringify({ status: 'PASS', case: label, actual }));
  } catch (error) {
    console.log(JSON.stringify({ status: 'FAIL', case: label, error: error.message, pageErrors, writeRequests }));
    failures++;
  } finally {
    releaseAuth?.();
    await context.close();
  }
}

try {
  await withQuiz('anonymous catalog refresh keeps the focused Start control', {
    keyboard: true,
    holdAuth: true,
    beforeQuiz: async ({ page, releaseAuth }) => {
      const start = page.locator(`.test-card[data-test-id="${spirit}"] .start-btn`);
      await start.focus();
      const previous = await start.elementHandle();
      releaseAuth();
      await page.waitForFunction(element => !element.isConnected, previous);
      assert.equal(await start.evaluate(element => element === document.activeElement), true);
    },
  }, async ({ page, modal }) => {
    const actual = await snapshot(page);
    assert.equal(actual.question, 1);
    assertIncomplete(actual);
    const start = page.locator(`.test-card[data-test-id="${spirit}"] .start-btn`);
    const previous = await start.elementHandle();
    await page.evaluate(async () => {
      const { refreshUser } = await import('/js/auth.js');
      await refreshUser();
    });
    await page.waitForFunction(element => !element.isConnected, previous);
    assert.equal(await modal.locator('[data-quiz-heading]').evaluate(element => element === document.activeElement), true);
    await page.keyboard.press('Escape');
    await page.locator('[data-confirm="exit"]').press('Enter');
    await page.locator('#test-modal').waitFor({ state: 'hidden' });
    assert.equal(await start.evaluate(element => element === document.activeElement), true);
    return 'anonymous refresh retained card and question focus, and exit returned to the equivalent card';
  });

  await withQuiz('keyboard focus and exit cancellation follow question stage', { keyboard: true }, async ({ page, modal }) => {
    assert.equal(await page.locator('#test-modal').getAttribute('role'), 'dialog');
    const focused = () => modal.locator('[data-quiz-heading]').evaluate(heading => heading === document.activeElement);
    assert.equal(await focused(), true, 'focus moves to the start question');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[data-confirm="cancel"]').evaluate(button => button === document.activeElement), true);
    await page.keyboard.press('Escape');
    assert.equal(await focused(), true, 'cancel restores focus to the question');
    await page.keyboard.press('1');
    await questionIs(page, 2);
    assert.equal(await focused(), true, 'focus follows question advance');
    assertIncomplete(await snapshot(page));
    return 'question heading focuses on start, cancelled exit and advance';
  });

  await withQuiz('double click on first and middle questions advances once each', {}, async ({ page, modal }) => {
    for (const [index, duplicate] of [[1, true], [2, false], [3, true]]) {
      await questionIs(page, index);
      if (duplicate) await option(modal).dblclick({ delay: 35 });
      else await option(modal).click();
      await questionIs(page, index + 1);
      // A later callback on the old question was the original failure.
      if (duplicate) {
        await page.waitForTimeout(120);
        assert.equal((await snapshot(page)).question, index + 1);
      }
    }
    assertIncomplete(await snapshot(page));
    return 'questions 1 and 3 each moved one position despite a double click';
  });

  await withQuiz('repeated key activation advances once', {}, async ({ page, modal }) => {
    await option(modal).focus();
    for (const key of ['Enter', '1']) {
      const index = key === 'Enter' ? 1 : 2;
      await page.keyboard.down(key);
      await page.keyboard.down(key);
      await page.keyboard.up(key);
      await questionIs(page, index + 1);
      await page.waitForTimeout(120);
      assert.equal((await snapshot(page)).question, index + 1);
    }
    assertIncomplete(await snapshot(page));
    return 'repeated Enter and digit key moved one question each';
  });

  await withQuiz('simulated mobile touch double tap advances once', { mobile: true }, async ({ page, modal }) => {
    const first = option(modal);
    await first.scrollIntoViewIfNeeded();
    const box = await first.boundingBox();
    assert.ok(box, 'option bounds');
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    await questionIs(page, 2);
    await page.waitForTimeout(120);
    const actual = await snapshot(page);
    assert.equal(actual.question, 2);
    assertIncomplete(actual);
    return 'both taps were made at the same visible option position';
  });

  await withQuiz('invalid indices and no selection cannot advance or complete', {}, async ({ page, modal }) => {
    await option(modal).evaluate(button => {
      button.dataset.optionIndex = '999';
      button.click();
    });
    await page.waitForTimeout(750);
    const actual = await snapshot(page);
    assert.equal(actual.question, 1, 'invalid option leaves the current question unchanged');
    assertIncomplete(actual);
    const engineResult = await page.evaluate(async testId => {
      const { TestEngine } = await import('/js/tests.js');
      const { allTests } = await import('/js/data.js');
      const engine = new TestEngine();
      engine.startTest(allTests.find(test => test.id === testId));
      for (const invalid of [-1, 0.5, 10]) engine.selectAnswer(invalid, 0);
      engine.selectAnswer(0, 999);
      return { length: engine.answers.length, complete: engine.isComplete(), result: engine.calculateResult() };
    }, spirit);
    assert.deepEqual(engineResult, { length: 0, complete: false, result: null });
    return 'illegal selection had no effect; invalid engine indexes generated no result';
  });

  await withQuiz('missing required answer rejects final submission after nine valid answers', {}, async ({ page, modal }) => {
    // Simulate an internal skipped-answer state left by the original race.
    // Only the first stored answer is removed; application submission and
    // side-effect handling remain unmodified.
    await page.evaluate(async () => {
      const { TestEngine } = await import('/js/tests.js');
      const goNext = TestEngine.prototype.goNext;
      TestEngine.prototype.goNext = function () {
        const moved = goNext.call(this);
        if (moved && this.currentIndex === 1) {
          this.answers = this.answers.filter(answer => answer.questionIndex !== 0);
        }
        return moved;
      };
    });
    await answerThrough(page, modal, 1, 10);
    await questionIs(page, 1);
    assert.match(await modal.locator('.quiz-validation').innerText(), /请完成所有题目/);
    assertIncomplete(await snapshot(page));
    return 'test-injected empty first answer rejected; return to question 1 with no history or quota';
  });

  await withQuiz('last-question duplicate produces one report, one history write and one quota write', {}, async ({ page, modal }) => {
    await answerThrough(page, modal, 1, 9);
    await questionIs(page, 10);
    await option(modal).dblclick({ delay: 35 });
    await modal.locator('.result-emoji').waitFor({ state: 'visible' });
    await page.waitForTimeout(120);
    const actual = await snapshot(page);
    assert.equal(actual.reports, 1, 'exactly one visible report');
    assert.equal(actual.reportInstalls, 1, 'report rendered just once');
    assert.equal(actual.quota, 1, 'exactly one guest free-use increment');
    assert.equal(await modal.locator('.match-ring').count(), 0);
    assert.equal(await modal.locator('.legacy-score-list dl > div').count(), 12);
    assert.equal(await modal.locator('.legacy-score-list dd').first().innerText(), '10 分');
    // Fixed input AAAAAAAAAA, independently summed in the sample data.
    assert.deepEqual(actual.history, [{ testId: spirit, resultKey: 'owl' }]);
    assert.deepEqual(actual.writes, { history: 1, quota: 1 });
    return actual;
  });

  await withQuiz('locked guest report shows the existing offer without invented statistics', {}, async ({ page, modal }) => {
    await page.evaluate(() => {
      localStorage.setItem('quiz_free_count', '2');
      window.__quizReliabilityWrites.quota = 0;
    });
    await answerThrough(page, modal, 1, 10);
    const offer = modal.locator('.paywall-cta-card');
    await offer.waitFor({ state: 'visible' });
    assert.doesNotMatch(await modal.innerText(), /超过了[^。]*测试者|维度[一二三四]|特质标签[一二三四五]|深层心理动机/);
    assert.equal(await modal.locator('.match-ring, .legacy-score-list').count(), 0);
    assert.match(await offer.innerText(), /各项得分/);
    assert.equal(await offer.locator('[data-action="open-auth-register"]').innerText(), '注册立得 100 积分，可测 5 次');
    assert.equal((await offer.locator('[data-action="unlock-test"]').innerText()).trim(), '直接付费解锁 ¥0.5');
    assert.equal(await action(modal, 'generate-share').count(), 0);
    assert.equal(await page.locator('.paywall-modal').count(), 0);
    const actual = await snapshot(page);
    assert.equal(actual.quota, 2);
    assert.deepEqual(actual.history, [{ testId: spirit, resultKey: 'owl' }]);
    assert.deepEqual(actual.writes, { history: 1, quota: 0 });
    return { ...actual, inventedPreview: false };
  });

  await withQuiz('back edits the answer before one correct completion', {}, async ({ page, modal }) => {
    await option(modal).click();
    await questionIs(page, 2);
    await action(modal, 'go-back').click();
    await questionIs(page, 1);
    await option(modal, 1).click();
    await answerThrough(page, modal, 2, 10);
    await modal.locator('.result-emoji').waitFor({ state: 'visible' });
    const actual = await snapshot(page);
    // Fixed edited input BAAAAAAAAA, independently summed as lion 12.
    assert.deepEqual(actual.history, [{ testId: spirit, resultKey: 'lion' }]);
    assert.deepEqual(actual.writes, { history: 1, quota: 1 });
    return actual;
  });

  await withQuiz('refresh abandons unfinished attempt and reopens with no answer', {}, async ({ page, modal }) => {
    await option(modal).click();
    await questionIs(page, 2);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#test-modal').waitFor({ state: 'hidden' });
    assertIncomplete(await snapshot(page));
    await openQuiz(page, modal);
    assert.equal(await modal.locator('[aria-pressed="true"][data-action="select-option"]').count(), 0);
    return 'unfinished attempt wrote no history; new attempt opens on question 1';
  });

  await withQuiz('pending old answer and close timers do not move a new test', {}, async ({ page, modal }) => {
    // Dispatch both user actions within the original 600 ms timer window.
    await modal.evaluate((element, nextQuiz) => {
      element.querySelector('[data-action="select-option"]').click();
      element.querySelector('[data-action="close-modal"]').click();
      document.querySelector('[data-confirm="exit"]').click();
      document.querySelector('.test-card[data-test-id="' + nextQuiz + '"] .start-btn').click();
      element.querySelector('[data-action="start-test"]').click();
    }, other);
    await questionIs(page, 1);
    const before = await snapshot(page);
    assert.match(before.heading, /领导在群里/);
    await page.waitForTimeout(750);
    const after = await snapshot(page);
    assert.equal(after.question, 1);
    assert.equal(after.heading, before.heading);
    assertIncomplete(after);
    return 'new quiz remained on question 1 after both old timer windows elapsed';
  });

  await withQuiz('pending old completion cannot affect a new test after exit', { holdAuth: true }, async ({ page, modal, releaseAuth }) => {
    await answerThrough(page, modal, 1, 10);
    await modal.locator('.analyzing-overlay').waitFor({ state: 'visible' });
    await action(modal, 'close-modal').click();
    await page.locator('#test-modal').waitFor({ state: 'hidden' });
    await openQuiz(page, modal, other);
    const before = await snapshot(page);
    assert.match(before.heading, /领导在群里/);
    releaseAuth();
    await page.waitForFunction(async () => (await import('/js/auth.js')).isAuthReady());
    const after = await snapshot(page);
    assert.equal(after.question, 1);
    assert.equal(after.heading, before.heading);
    assertIncomplete(after);
    return 'old completion remained obsolete after the paused test guest response arrived';
  });
} finally {
  await browser.close();
}
if (failures) process.exitCode = 1;
