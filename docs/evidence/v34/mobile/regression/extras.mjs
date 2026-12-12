import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [variant] = process.argv.slice(2);
const { startCandidateArtifact } = await import(pathToFileURL(resolve(variant, 'source/scripts/serve-candidate-artifact.mjs')));
const { startWorkbenchCandidate } = await import(pathToFileURL(resolve(variant, 'source/scripts/build-workbench-candidate.mjs')));
const { webkit, chromium } = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const browser = await engine.launch();
const site = await startCandidateArtifact({ root: resolve(variant, 'a') });
const shop = await startWorkbenchCandidate(resolve(variant, 'shop'));
const mistakes = [];
async function check(kind) {
  const isShop = kind === 'night-shop';
  const viewport = isShop ? { width: 375, height: 667 } : { width: 320, height: 600 };
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true, locale: 'zh-CN' });
  page.setDefaultTimeout(5500);
  await page.goto(isShop ? shop.url : site.url + 'tests/communication-style/');
  const action = name => page.locator('[data-action="' + name + '"]').first();
  await action('start-test').tap();
  const path = isShop ? 'ACBDA' : 'A';
  const next = action('next-question');
  for (let i = 0; i < path.length; i++) {
    const index = 'ABCD'.indexOf(path[i]);
    await page.locator('[data-option-index="' + index + '"]').tap();
    assert.equal(await page.locator('[data-quiz-answered]').innerText(), String(i + 1));
    if (i !== path.length - 1) await next.tap();
  }
  await next.scrollIntoViewIfNeeded();
  const box = await next.boundingBox();
  const point = [box.x + box.width / 2, box.y + box.height / 2];
  await page.evaluate(() => {
    window.log = [];
    for (const name of ['pointerdown', 'pointercancel', 'click']) {
      addEventListener(name, e => window.log.push({ name, t: e.timeStamp, x: e.clientX, y: e.clientY, pointerId: e.pointerId, type: e.pointerType,
        trusted: e.isTrusted, target: e.target.closest('button')?.dataset.action, option: e.target.closest('button')?.dataset.optionId }), true);
    }
  });
  await page.touchscreen.tap(...point);
  switch (kind) {
    case 'night-shop':
    case 'repeat':
      await page.touchscreen.tap(...point);
      break;
    case 'offset':
      await page.touchscreen.tap(point[0] - 7, point[1]);
      break;
    case 'mouse':
      await page.mouse.click(...point);
      break;
    case 'keyboard':
      await action('select-option').press('Enter');
      break;
    case 'synthetic':
      await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('button').dispatchEvent(new MouseEvent('click',
        { clientX: x, clientY: y, bubbles: true, cancelable: true })), point);
      break;
    case 'elapsed':
      await page.waitForTimeout(390);
      await page.touchscreen.tap(...point);
      break;
    default: assert.fail(kind);
  }
  const state = await page.evaluate(() => ({
    events: window.log,
    current: document.querySelector('[data-quiz-current]').innerText,
    answered: document.querySelector('[data-quiz-answered]').innerText,
    selected: document.querySelectorAll('[aria-pressed=true][data-option-index]').length,
  }));
  const expected = kind === 'repeat' || isShop ? 0 : 1;
  const proper = state.current === String(path.length + 1) && state.answered === String(path.length + expected) && state.selected === expected;
  console.log(JSON.stringify({engine: engine.name(), variant, viewport, kind, point, ...state, proper}));
  if (!proper) mistakes.push(kind);
  await page.close();
}
try {
  for (const kind of ['night-shop', 'repeat', 'offset', 'keyboard', 'mouse', 'synthetic', 'elapsed']) await check(kind);
  assert.deepEqual(mistakes, []);
} finally {
  await browser.close();
  await site.close();
  await shop.close();
}
