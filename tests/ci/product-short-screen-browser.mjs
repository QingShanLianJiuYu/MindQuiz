import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';
import { startWorkbenchCandidate } from '../../scripts/build-workbench-candidate.mjs';

const [target, folder, ...extra] = process.argv.slice(2);
const shop = target === '--candidate';
assert.ok(target && !extra.length && (shop ? folder : !folder),
  'Usage: node tests/ci/product-short-screen-browser.mjs <five> | --candidate <night-shop>');
const require = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = require('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = shop ? await startWorkbenchCandidate(folder) : await startCandidateArtifact({ root: resolve(target) });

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
    console.log(JSON.stringify({ engine: engine.name(), width, height, answers, drags, scrolls, results }));
  } finally {
    await page.close();
  }
}

let browser;
try {
  browser = await engine.launch({ executablePath });
  for (const [width, height] of [[320, 568], [375, 667], [360, 740], [390, 844]]) await journey(browser, width, height);
} finally {
  await browser?.close();
  await site.close();
}
