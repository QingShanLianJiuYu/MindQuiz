import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

assert.equal(process.argv.length, 3, 'Usage: node tests/ci/product-version-focus-browser.mjs <candidate artifact | --guarded>');
const target = process.argv[2];
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium } = requireBrowser('playwright');
const evidence = process.env.MQ_CANDIDATE_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });

const cases = [
  { name: 'desktop', width: 1440, height: 900, touch: false, id: 'communication-style', prefix: 'C', answers: 'AAAAAA', tied: false },
  { name: 'tablet', width: 768, height: 1024, touch: true, id: 'spirit-animal', prefix: 'A', answers: 'AAAAAAAACB', tied: true },
  { name: 'mobile', width: 320, height: 600, touch: true, id: 'happiness-source', prefix: 'H', answers: 'AAAAAA', tied: false },
];
const modal = page => page.locator('#modal-content');
const action = (page, name) => modal(page).locator(`[data-action="${name}"]`);

async function focused(locator) {
  return locator.evaluate(node => document.activeElement === node);
}

async function assertFocus(locator, label) {
  const actual = await locator.evaluate(node => ({
    focused: document.activeElement === node,
    active: document.activeElement.innerText.trim().split('\n')[0].slice(0, 80),
  }));
  assert.ok(actual.focused, `${label}: focus landed on "${actual.active}"`);
}

async function moveTo(page, locator, key = 'Tab') {
  for (let presses = 0; presses < 16; presses++) {
    if (await focused(locator)) return;
    await page.keyboard.press(key);
  }
  await assertFocus(locator, `${key} reached the expected control`);
}

async function capture(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, `${name}.png`), animations: 'disabled' });
}

async function complete(page, site, fixture) {
  await page.goto(site.url);
  await page.locator(`.mq-test[data-test-id="${fixture.id}"]`).click();
  await action(page, 'start-test').click();
  for (const [index, letter] of [...fixture.answers].entries()) {
    assert.equal(await modal(page).locator('[data-quiz-current]').innerText(), String(index + 1));
    const questionId = fixture.prefix + '-' + String(index + 1).padStart(2, '0');
    const choice = modal(page).locator(`[data-option-id="${questionId}-${letter}"]`);
    const position = await choice.getAttribute('data-option-index');
    await page.keyboard.press(String(Number(position) + 1));
    assert.equal(await choice.getAttribute('aria-pressed'), 'true');
    await action(page, 'next-question').click();
  }
  await action(page, 'candidate-save').waitFor();
  assert.equal((await modal(page).locator('[data-quiz-heading]').innerText()) === '并列结果', fixture.tied);
}

async function verifyReport(page, fixture) {
  const label = `${fixture.name} report versions`;
  const summary = modal(page).getByText('本次内容版本', { exact: true });
  const save = action(page, 'candidate-save');
  const firstRecommend = action(page, 'open-recommend').first();
  const first = action(page, 'close-modal').first();
  const last = action(page, 'close-modal').last();
  assert.equal(await modal(page).getByRole('button', { name: '核对本机历史' }).count(), 0,
    'An empty readable history must not add a report tab stop');
  if (fixture.tied) {
    // Verify every stop before Versions, including each new per-character action.
    const next = async (control, name) => {
      await page.keyboard.press('Tab');
      await assertFocus(control, name);
    };
    await next(action(page, 'candidate-report-actions'), 'Shortcut to share and save');
    const keys = ['owl', 'dolphin', 'lion'];
    for (const key of keys) await next(modal(page).locator('[data-winner-key="' + key + '"]'), key);
    for (const key of keys) {
      const entry = modal(page).locator('[data-result-key="' + key + '"]');
      await next(entry.locator('[data-action=candidate-copy-action]'), key + ' copy');
      await next(entry.locator('.mq-context summary'), key + ' context');
      await next(entry.locator('.mq-breakdown summary'), key + ' breakdown');
      await next(entry.locator('[data-action=candidate-report-top]'), key + ' back to results');
    }
    await next(action(page, 'candidate-share'), 'Share');
    await next(save, 'Save');
    await next(summary, label);
  } else await moveTo(page, summary);
  assert.equal(await summary.evaluate(node => node.parentElement.open), false);
  await page.keyboard.press('Shift+Tab');
  await assertFocus(save, `${label}, closed Shift+Tab returns to Save`);

  await page.keyboard.press('Tab');
  await assertFocus(summary, `${label}, closed Tab opens access to Versions`);
  await page.keyboard.press('Enter');
  assert.equal(await summary.evaluate(node => node.parentElement.open), true);
  await capture(page, `${fixture.name}-versions-expanded`);
  await page.keyboard.press('Shift+Tab');
  await assertFocus(save, `${label}, open Shift+Tab returns to Save`);
  await capture(page, `${fixture.name}-versions-reverse-save`);

  await page.keyboard.press('Tab');
  await assertFocus(summary, `${label}, open forward order`);
  await page.keyboard.press('Tab');
  await assertFocus(firstRecommend, `${label}, next control after Versions`);
  await page.keyboard.press('Shift+Tab');
  await assertFocus(summary, `${label}, native reverse entry from recommended button`);

  await moveTo(page, last);
  await page.keyboard.press('Tab');
  await assertFocus(first, `${label}, forward modal wrap`);
  await page.keyboard.press('Shift+Tab');
  await assertFocus(last, `${label}, reverse modal wrap`);
}

async function verifyHistory(page, fixture) {
  const label = `${fixture.name} saved summary versions`;
  await action(page, 'candidate-save').click();
  await modal(page).getByRole('button', { name: '已保存摘要' }).waitFor();
  await action(page, 'close-modal').first().click();
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  const record = page.locator(`[data-action="candidate-history"][data-record-id="${fixture.id}"]`);
  await record.click();

  const summary = modal(page).getByText('记录版本', { exact: true });
  const first = action(page, 'close-modal');
  const last = action(page, 'open-recommend');
  await moveTo(page, summary);
  assert.equal(await summary.evaluate(node => node.parentElement.open), false);
  await page.keyboard.press('Shift+Tab');
  await assertFocus(first, `${label}, closed reverse returns to directory control`);
  await page.keyboard.press('Tab');
  await assertFocus(summary, `${label}, forward reaches version control`);
  await page.keyboard.press('Enter');
  assert.equal(await summary.evaluate(node => node.parentElement.open), true);
  await page.keyboard.press('Shift+Tab');
  await assertFocus(first, `${label}, open reverse returns to directory control`);
  await page.keyboard.press('Shift+Tab');
  await assertFocus(last, `${label}, reverse wraps from first to last`);
  await page.keyboard.press('Tab');
  await assertFocus(first, `${label}, forward wraps from last to first`);
}

const site = target === '--guarded' ? await startProductCandidate() : await startCandidateArtifact({ root: resolve(target) });
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    ...(process.env.MQ_CHROMIUM_EXECUTABLE ? { executablePath: process.env.MQ_CHROMIUM_EXECUTABLE } : {}),
  });
  for (const fixture of cases) {
    const context = await browser.newContext({
      viewport: { width: fixture.width, height: fixture.height },
      isMobile: fixture.touch,
      hasTouch: fixture.touch,
      reducedMotion: 'reduce',
    });
    try {
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      await page.route('**/*', route => new URL(route.request().url()).origin === site.origin
        ? route.continue() : route.abort());
      await complete(page, site, fixture);
      await verifyReport(page, fixture);
      await verifyHistory(page, fixture);
      assert.deepEqual(pageErrors, []);
      console.log(JSON.stringify({
        case: fixture.name, viewport: [fixture.width, fixture.height], testId: fixture.id, tiedReport: fixture.tied,
        reportVersions: 'closed/open reverse, forward and both wraps passed',
        historyVersions: 'closed/open reverse, forward and both wraps passed',
      }));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await site.close();
}
