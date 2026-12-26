import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const [source, engine = 'chromium', output] = process.argv.slice(2);
const { startProductCandidate } = await import(pathToFileURL(resolve(source, 'scripts/serve-product-candidate.mjs')));
const browser = await createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright')[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const site = await startProductCandidate();
const viewport = { width: 320, height: 568 };
try {
  const page=await browser.newPage({viewport, hasTouch:true, isMobile:true, reducedMotion:'reduce'});
  page.setDefaultTimeout(20000);
  await page.goto(site.origin+'/candidate/tests/spirit-animal');
  await page.locator('[data-action="start-test"]').press('Enter');
  await page.locator('[data-option-id="A-01-A"]').press('Enter');
  await page.evaluate(()=>document.documentElement.style.fontSize='200%');
  await page.locator('#modal-content [data-action="close-modal"]').press('Enter');
  const exit = page.locator('[data-confirm="exit"]');
  await exit.scrollIntoViewIfNeeded();
  await page.evaluate(async()=>{await document.fonts.ready; await Promise.all(document.getAnimations().filter(a=>Number.isFinite(a.effect.getTiming().iterations)).map(a=>a.finished.catch(()=>{})))});
  const rect = await exit.boundingBox();
  const box = await page.locator('.confirm-box').boundingBox();
  console.log(JSON.stringify({engine, version:browser.version(), viewport, scale:2, box, rect}));
  if (output) await page.screenshot({path:output});
  assert.ok(rect.y >= 0 && rect.y + rect.height <= viewport.height, 'Exit must be reachable at double text size');
  assert.ok(rect.x >= 0 && rect.x + rect.width <= viewport.width);
  await exit.tap();
  await page.locator('#test-modal').waitFor({state:'hidden'});
} finally { await browser.close(); await site.close(); }
