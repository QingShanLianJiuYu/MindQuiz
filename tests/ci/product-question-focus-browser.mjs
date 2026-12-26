import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';
import { startWorkbenchCandidate } from '../../scripts/build-workbench-candidate.mjs';
import { startContentInspector } from '../../scripts/serve-content-inspector.mjs';

const [five, v32, radio, ...extra] = process.argv.slice(2);
assert.ok(five && v32 && radio && !extra.length, 'Usage: node tests/ci/product-question-focus-browser.mjs <five> <v32> <rain-radio>');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const evidence = process.env.MQ_CANDIDATE_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });
const failures = [];

// Once Start is focused, drive the page only with the keyboard. Locator actions
// on the target would themselves scroll it into view and conceal regressions.
async function tabTo(page, selector, reverse = false) {
  for (let i = 0; i < 12; i++) {
    if (await page.evaluate(target => document.activeElement.matches(target), selector)) return;
    await page.keyboard.press(reverse ? 'Shift+Tab' : 'Tab');
  }
  assert.fail('Could not tab to ' + selector);
}

async function exercise(browser, site, scope, width, height, size) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);
  const name = [engine.name(), scope, width, height, size].join('-');
  const states = {};
  const next = '[data-action="next-question"]';
  const title = '[data-quiz-heading]';
  const current = page.locator('[data-quiz-current]');
  const selected = page.locator('[aria-pressed="true"][data-option-index]');
  async function check(step, selector, error = false) {
    const state = await page.evaluate(async ({ selector, error }) => {
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const target = document.activeElement;
      const scroller = document.querySelector('#modal-content') ?? document.documentElement;
      const { top, bottom, left, right } = target.getBoundingClientRect();
      const mid = (left + right) / 2;
      const visible = top >= -0.5 && bottom <= innerHeight + 0.5 &&
        [top + 2, bottom - 2].every(y => target.contains(document.elementFromPoint(mid, y)));
      const notice = document.querySelector('#candidate-question-error');
      const alert = notice.getBoundingClientRect();
      return { focused: target.matches(selector), visible, top: Math.round(top), bottom: Math.round(bottom),
        scroll: Math.round(scroller.scrollTop), message: error ? !notice.hidden && alert.top >= 0 && alert.bottom <= innerHeight : notice.hidden };
    }, { selector, error });
    states[step] = state;
    if (!state.focused || !state.visible || !state.message) failures.push({ name, step, state });
    if (evidence && width === 568 && size === 32 && ['second', 'invalid'].includes(step)) {
      await page.screenshot({ path: join(evidence, name + '-' + step + '.png'), animations: 'disabled' });
    }
    return state;
  }

  try {
    await page.goto(site.url);
    if (scope === 'editor') {
      await page.locator('#open-workbench').press('Enter');
      await page.locator('#source').selectOption('meeting-role');
      await page.locator('#revise').press('Enter');
      await page.locator('#preview').press('Enter');
    } else if (scope === 'five') {
      await page.locator('.mq-test[data-test-id="meeting-role"]').press('Enter');
    }
    const start = page.locator('[data-action="start-test"]');
    await start.waitFor();
    if (engine === chromium) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: size } });
    } else {
      await page.evaluate(px => { document.documentElement.style.fontSize = px + 'px'; }, size);
    }
    await start.press('Enter');
    await current.waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('.mq-option').first().evaluate(el => getComputedStyle(el).fontSize), size + 'px');
    await check('first', title);
    await tabTo(page, '[data-option-index="1"]');
    await page.keyboard.press('Space');
    await tabTo(page, next);
    await page.keyboard.press('Enter');
    assert.equal(await current.innerText(), '2');
    const second = await check('second', title);
    if (size === 16) assert.equal(second.scroll, 0, 'Keep the progress header when there is space');

    await tabTo(page, next);
    const before = await check('before', next);
    await page.keyboard.press('Enter');
    assert.equal(await current.innerText(), '2');
    assert.equal(await selected.count(), 0);
    assert.match(await page.locator('#candidate-question-error').innerText(), /请先选择/);
    const invalid = await check('invalid', next, true);
    if (size === 16 && width === 1280) assert.equal(invalid.scroll, before.scroll, 'No movement when both fit');

    await tabTo(page, '[data-option-index]', true);
    await page.keyboard.press('Space');
    assert.equal(await selected.count(), 1);
    await check('corrected', '[data-option-index][aria-pressed="true"]');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await current.innerText(), '1');
    assert.equal(await selected.getAttribute('data-option-index'), '1');
    await check('back', title);
    console.log(JSON.stringify({ name, states }));
  } finally { await page.close(); }
}

const browser = await engine.launch({ executablePath });
try {
  for (const [scope, serve] of [
    ['five', () => startCandidateArtifact({ root: five })],
    ['editor', () => startContentInspector({ profile: 'v32', directory: v32 })],
    ['radio', () => startWorkbenchCandidate(radio)],
  ]) {
    const site = await serve();
    try {
      await exercise(browser, site, scope, 568, 320, 32);
      if (scope === 'five') {
        for (const dimensions of [[568, 320, 24], [320, 568, 32], [1280, 800, 16]]) {
          await exercise(browser, site, scope, ...dimensions);
        }
      }
    } finally { await site.close(); }
  }
  assert.deepEqual(failures, []);
} finally { await browser.close(); }
