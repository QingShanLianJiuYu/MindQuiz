import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';
import { startWorkbenchCandidate } from '../../scripts/build-workbench-candidate.mjs';

const [target, folder, ...extra] = process.argv.slice(2);
const shop = target === '--candidate';
const internal = target === '--v32';
assert.ok(target && !extra.length && (shop || internal ? folder : !folder),
  'Usage: node tests/ci/product-short-screen-browser.mjs <five> | --v32 <v32> | --candidate <night-shop>');
const require = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = require('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
async function serveV32() {
  const server = await startInternalCandidate(resolve(folder), { profile: 'v32' });
  return { ...server, url: server.origin + '/candidate/' };
}
const site = internal ? await serveV32() : shop ? await startWorkbenchCandidate(folder) : await startCandidateArtifact({ root: resolve(target) });

// A bounding box alone misses options covered by a sticky action bar.
function measure(target) {
  return target.evaluate(node => {
    const { left, right, top, bottom, width, height } = node.getBoundingClientRect();
    const x = left + width / 2, y = top + height / 2;
    const visible = !node.disabled && (getComputedStyle(node).overflowY === 'visible' || node.scrollHeight <= node.clientHeight + 1) &&
      node.scrollWidth <= node.clientWidth + 1 && left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight &&
      [top + 2, y, bottom - 2].every(row => node.contains(document.elementFromPoint(x, row)));
    return { top, bottom, visible, point: [x, y], height };
  });
}

async function journey(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(6000);
  const action = name => page.locator('[data-action="' + name + '"]');
  const heading = page.locator('[data-quiz-heading]');
  const small = width === 320;
  const cdp = small && engine === chromium ? await page.context().newCDPSession(page) : null;
  let drags = 0, scrolls = 0;
  let step = 'intro';
  async function check(target, label, tap = false) {
    let box = await measure(target);
    // Exercise an actual upward touch drag on Q1 even if the last option already fits.
    if (small && tap && (!box.visible || (cdp && step === 'Q1' && label === 'D'))) {
      if (!box.visible) scrolls++;
      // WebKit exposes scrolling but no native touch drag through Playwright.
      if (!cdp) await target.scrollIntoViewIfNeeded();
      else {
        drags++;
        for (let i = 0; i <= 8; i++) {
          await cdp.send('Input.dispatchTouchEvent', { type: i ? 'touchMove' : 'touchStart',
            touchPoints: [{ x: 160, y: 440 - i * 34 }] });
          await page.waitForTimeout(25);
        }
        await page.waitForTimeout(120);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
      if (label === 'D') assert.equal(await page.locator('[data-option-index][aria-pressed=true]').count(), 0);
      box = await measure(target);
    }
    assert.ok(box.visible && (target === heading || box.height >= 44),
      width + 'x' + height + ' ' + step + ' ' + label + ' ' + JSON.stringify(box));
    if (tap) {
      await page.touchscreen.tap(...box.point);
      // In Chromium, a repeat here snaps into Q6's last option.
      if (shop && width === 375 && step === 'Q5' && label === 'advance') await page.touchscreen.tap(...box.point);
    }
  }

  try {
    await page.goto(shop ? site.url : site.url + 'tests/spirit-animal');
    await action('start-test').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await check(action('start-test'), 'start', true);
    const answers = shop ? (small ? 'DDDDDDD' : 'ACBDADC') : (small ? 'DDDDDDDDDD' : 'CDBADBBCAC');
    const choices = action('select-option'), next = action('next-question');
    for (const [index, letter] of [...answers].entries()) {
      step = 'Q' + (index + 1);
      await choices.first().waitFor();
      assert.equal(await page.locator('[data-quiz-current]').innerText(), String(index + 1));
      assert.equal(await choices.count(), 4);
      assert.equal(await page.locator('[data-quiz-answered]').innerText(), String(index));
      assert.equal(await page.locator('[data-option-index][aria-pressed=true]').count(), 0);
      await check(heading, 'question');
      if (!small) {
        for (let i = 0; i < 4; i++) await check(choices.nth(i), 'ABCD'[i]);
        await check(next, 'advance');
      }
      const selected = choices.nth('ABCD'.indexOf(letter));
      await check(selected, letter, true);
      assert.equal(await selected.getAttribute('aria-pressed'), 'true');
      assert.equal(await next.innerText(), index + 1 === answers.length ? '查看结果' : '下一题');
      await check(next, 'advance', true);
    }
    await page.locator('[data-result-key]').first().waitFor();
    await check(heading, 'report');
    const results = await page.locator('[data-result-key]').evaluateAll(nodes => nodes.map(node => node.dataset.resultKey));
    assert.deepEqual(results, shop ? (small ? ['r1', 'r2', 'r3'] : ['r1']) : [small ? 'bear' : 'fox']);
    if (shop && results.length > 1) {
      const jump = action('candidate-report-actions');
      assert.equal(await jump.innerText(), '跳到重新测试');
      await jump.scrollIntoViewIfNeeded();
      const { point } = await measure(jump);
      await page.touchscreen.tap(...point);
      await page.touchscreen.tap(...point);
      assert.ok(await action('restart-test').evaluate(el => el === document.activeElement));
      assert.ok((await measure(action('restart-test'))).visible);
      assert.equal(await page.locator('[data-result-key]').count(), results.length);
      assert.equal(await page.locator('[data-quiz-current]').count(), 0);
      assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    }
    console.log(JSON.stringify({ engine: engine.name(), width, height, answers, drags, scrolls, results }));
  } finally {
    await page.close();
  }
}

// Walk back over completed questions, then verify all preserved answers on
// the way forward. A second touch can land on a label, not only a button.
async function reviewAnswers(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
  const action = name => page.locator('[data-action="' + name + '"]');
  const current = page.locator('[data-quiz-current]');
  const selected = page.locator('[data-option-index][aria-pressed=true]');
  const answers = shop ? 'ACBDADC' : 'CDBADBBCAC';
  const retained = [];
  page.setDefaultTimeout(6000);
  try {
    await page.goto(shop ? site.url : site.url + 'tests/spirit-animal');
    await action('start-test').tap();
    await page.evaluate(() => document.fonts.ready);
    for (const [i, answer] of [...answers].entries()) {
      const choice = action('select-option').nth('ABCD'.indexOf(answer));
      retained.push(await choice.getAttribute('data-option-id'));
      await choice.tap();
      if (i < answers.length - 1) await action('next-question').tap();
    }
    for (let i = answers.length - 1; i > 0; --i) {
      // Space deliberate navigation gestures beyond the double-tap window.
      await page.waitForTimeout(400);
      const back = action('go-back');
      await back.scrollIntoViewIfNeeded();
      // Native minimal scrolling may leave a fractional edge offscreen.
      // Keep the same geometric and hit tests after explicitly centering.
      const initial = await measure(back);
      if (!initial.visible) {
        await back.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      }
      const box = await measure(back);
      if (!initial.visible) console.log(JSON.stringify({ width, height, shop, question: i + 1, initial, box }));
      assert.ok(box.visible, JSON.stringify({ width, height, shop, question: i + 1, initial, box }));
      await page.touchscreen.tap(...box.point);
      await page.touchscreen.tap(...box.point);
      assert.equal(await current.innerText(), String(i), 'One rapid gesture must go back one question');
      assert.equal(await selected.getAttribute('data-option-id'), retained[i - 1]);
      assert.equal(await page.locator('[data-quiz-answered]').innerText(), String(answers.length));
      if (!shop) assert.equal(await action('candidate-draft').isChecked(), false);
      assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    }
    for (const [i, expected] of retained.entries()) {
      assert.equal(await current.innerText(), String(i + 1));
      assert.equal(await selected.getAttribute('data-option-id'), expected);
      await action('next-question').press('Enter');
    }
    assert.equal(await page.locator('[data-result-key]').getAttribute('data-result-key'), shop ? 'r1' : 'fox');
    console.log(JSON.stringify({ engine: engine.name(), width, height, review: answers, preserved: retained.length }));
  } finally {
    await page.close();
  }
}

// Simulate a larger root font without scaling the browser viewport.
async function largeType(browser) {
  const page = await browser.newPage({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(6000);
  try {
    await page.goto(shop ? site.url : site.url + 'tests/spirit-animal');
    await page.locator('[data-action="start-test"]').press('Enter');
    const last = page.locator('[data-option-index="3"]');
    for (const size of [24, 32]) {
      await page.evaluate(px => { document.documentElement.style.fontSize = px + 'px'; }, size);
      const actual = await last.locator('span:last-child').evaluate(el => getComputedStyle(el).fontSize);
      assert.equal(actual, size + 'px', 'Answer text should respect the reader’s font size');
      await last.scrollIntoViewIfNeeded();
      assert.ok((await measure(last)).visible, 'The last answer must be readable at the larger size');
      await last.press('Enter');
      assert.equal(await last.getAttribute('aria-pressed'), 'true');
      await page.locator('[data-action="next-question"]').press('Enter');
      assert.equal(await page.locator('[data-quiz-current]').innerText(), size === 24 ? '2' : '3');
    }
    console.log(JSON.stringify({ engine: engine.name(), shop, rootFontPx: [24, 32], keyboard: true }));
  } finally {
    await page.close();
  }
}

// Keep C selected while Tab points to D. No focus(), click() or scrolling
// after rotation: Space must activate the same, fully visible control.
async function rotate(browser) {
  const portrait = { width: 375, height: 667 }, landscape = { width: 667, height: 375 };
  const page = await browser.newPage({ viewport: portrait, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(6000);
  try {
    if (engine === chromium) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
    }
    await page.goto(shop ? site.url : site.url + 'tests/spirit-animal');
    if (engine === webkit) await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.evaluate(() => document.fonts.ready);
    await page.locator('[data-action="start-test"]').press('Enter');
    const options = page.locator('[data-option-index]');
    const selected = page.locator('[data-option-index][aria-pressed=true]');
    for (const [index, viewport] of [landscape, portrait].entries()) {
      await options.nth(2).press('Enter');
      await page.keyboard.press('Tab');
      const last = await options.nth(3).elementHandle();
      assert.ok(await last.evaluate(node => node === document.activeElement));
      assert.equal(await last.evaluate(node => getComputedStyle(node).fontSize), '32px');
      await page.setViewportSize(viewport);
      const dimensions = () => page.evaluate(() => ({
        width: innerWidth, height: innerHeight, documentWidth: document.documentElement.scrollWidth,
        visualWidth: visualViewport?.width,
      }));
      try {
        await page.waitForFunction(({ width, height }) => innerWidth === width && innerHeight === height, viewport);
      } catch (error) {
        console.error({ requested: viewport, measured: await dimensions() });
        throw error;
      }
      const actual = await dimensions();
      assert.ok(actual.documentWidth <= viewport.width, JSON.stringify(actual));
      await page.waitForFunction(node => {
        const rect = node.getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= innerHeight;
      }, last);
      assert.equal(await page.locator('[data-quiz-current]').innerText(), String(index + 1));
      assert.equal(await selected.getAttribute('data-option-index'), '2');
      assert.equal(await page.locator('[data-quiz-answered]').innerText(), String(index + 1));
      assert.ok(await last.evaluate(node => node === document.activeElement && node.matches(':focus-visible')));
      assert.ok((await measure(last)).visible, 'The focused answer must be visible after rotation');
      await page.keyboard.press('Space');
      assert.equal(await selected.getAttribute('data-option-index'), '3');
      assert.ok((await measure(last)).visible);
      await page.locator('[data-action="next-question"]').press('Enter');
    }
    assert.equal(await page.locator('[data-quiz-current]').innerText(), '3');
    console.log(JSON.stringify({ engine: engine.name(), shop, portrait, landscape, font: 32, visible: true }));
  } finally {
    await page.close();
  }
}

// Keyboard focus must still identify the action that Space or Enter would
// trigger. Do not scroll or refocus after changing orientation.
async function rotateControls(browser) {
  const portrait = { width: 320, height: 568 }, landscape = { width: 568, height: 320 };
  const misses = [];
  const script = await readFile(resolve(internal ? folder : target, 'js/quizModal.js'));
  console.log(JSON.stringify({ version: browser.version(), quizModal: createHash('sha256').update(script).digest('hex') }));
  for (const percent of [100, 200]) for (const target of ['next-question', 'candidate-draft']) {
    const page = await browser.newPage({ viewport: portrait, reducedMotion: 'reduce' });
    page.setDefaultTimeout(6000);
    try {
      const response = page.waitForResponse(r => r.url() === site.origin + '/js/quizModal.js');
      await page.goto(site.url + 'tests/spirit-animal');
      assert.ok(script.equals(await (await response).body()));
      await page.evaluate(size => { document.documentElement.style.fontSize = size + '%'; }, percent);
      await page.evaluate(() => document.fonts.ready);
      const action = name => page.locator('[data-action="' + name + '"]');
      await action('start-test').press('Enter');
      const choice = page.locator('[data-option-id="A-01-D"]');
      await choice.press('Enter');
      await page.keyboard.press('Tab');
      if (target === 'candidate-draft') await page.keyboard.press('Tab');
      const control = await action(target).elementHandle();
      const focused = () => control.evaluate(node => document.activeElement === node && node.matches(':focus-visible'));
      assert.ok(await focused());
      for (const viewport of [landscape, portrait]) {
        await page.setViewportSize(viewport);
        await page.waitForFunction(({ width, height }) => innerWidth === width && innerHeight === height, viewport);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        const box = await measure(control);
        const result = { engine: engine.name(), target, percent, viewport, focused: await focused(), box };
        console.log(JSON.stringify(result));
        if (!result.focused || !box.visible) misses.push(result);
        assert.equal(await choice.getAttribute('aria-pressed'), 'true');
        assert.equal(await action('candidate-draft').isChecked(), false);
        assert.equal(await page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.draft.spirit-animal')), null);
      }
      if (target === 'candidate-draft') {
        await page.keyboard.press('Space');
        await page.getByText('本机已保存进度', { exact: false }).waitFor();
        assert.deepEqual(await page.evaluate(() =>
          JSON.parse(localStorage.getItem('mindquiz.p02-r01.draft.spirit-animal')).choices), { 'A-01': 'A-01-D' });
      } else {
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('[data-quiz-current]').innerText(), '2');
        assert.equal(await page.locator('[data-option-index][aria-pressed=true]').count(), 0);
      }
    } finally {
      await page.close();
    }
  }
  assert.deepEqual(misses, []);
}

let browser;
try {
  browser = await engine.launch({ executablePath });
  if (!shop) await rotateControls(browser);
  await rotate(browser);
  await largeType(browser);
  for (const [width, height] of [[320, 568], [375, 667], [360, 740], [390, 844]]) await journey(browser, width, height);
  for (const [width, height] of [[320, 568], [375, 667]]) await reviewAnswers(browser, width, height);
} finally {
  await browser?.close();
  await site.close();
}
