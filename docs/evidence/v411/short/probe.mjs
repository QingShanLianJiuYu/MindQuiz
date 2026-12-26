import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { startCandidateArtifact } = await import(process.cwd()+'/scripts/serve-candidate-artifact.mjs');
const { startWorkbenchCandidate } = await import(process.cwd()+'/scripts/build-workbench-candidate.mjs');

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
      const measured = await measure(last);
      const meta = await last.evaluate(node=>{
        const r=node.getBoundingClientRect();
        return {scroll:[node.scrollWidth,node.clientWidth,node.scrollHeight,node.clientHeight], viewport:[innerWidth,innerHeight],box:[r.x,r.y,r.right,r.bottom], hits:[r.top+2,r.top+r.height/2,r.bottom-2].map(y=>document.elementFromPoint(r.x+r.width/2,y)?.className),fonts:document.fonts.status,scrollTop:document.querySelector('#modal-content').scrollTop}
      });
      console.log(JSON.stringify({size,measured,meta}));
      if (measured.visible) await page.screenshot({path:process.env.OUT+'/visible-'+size+'.png'});
      if(!measured.visible){
        await page.screenshot({path:process.env.OUT+'/failed-'+size+'.png'});
        console.log(JSON.stringify({after:await measure(last)}));
      }
      assert.ok(measured.visible, 'The last answer must be readable at the larger size');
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

let browser;
try {
  browser = await engine.launch({ executablePath });
  await rotate(browser);
  await largeType(browser);
} finally {
  await browser?.close();
  await site.close();
}
