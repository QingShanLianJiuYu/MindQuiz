import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Run from product checkout. A separate baseline tree can run the same probe.
const [directory, phase, output] = process.argv.slice(2);
assert.ok(directory && ['before','after'].includes(phase) && output);
const { startContentInspector } = await import(pathToFileURL(resolve('scripts/serve-content-inspector.mjs')));
const { chromium } = createRequire(join(resolve(process.env.QA_BROWSER_DIR), 'package.json'))('playwright');
const site = await startContentInspector({ profile: 'v32', directory });
let browser;
try {
  await mkdir(output, { recursive: true });
  browser = await chromium.launch({ executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
  const page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1120, height: 800 }, reducedMotion: 'reduce' });
  await page.goto(site.origin + '/content-workbench/');
  await page.selectOption('#source','communication-style');
  await page.click('#revise');
  await page.click('#questions');
  const invalid = 'questions.0.options.0.scores.amiable';
  await page.locator('[data-path="' + invalid + '"]').fill('10');
  await page.click('#validate');
  const hint = page.locator('#feedback button').first();
  const message = await hint.innerText();
  await hint.press('Enter');
  const focus = await page.evaluate(() => document.activeElement.dataset.path);
  const flags = await page.locator('[aria-invalid=true]').evaluateAll(items => items.map(item => item.dataset.path));
  await page.locator('.option').first().evaluate(node => node.scrollIntoView({block:'center'}));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(output,phase+'-weight.png') });
  console.log(JSON.stringify({phase,engine:'chromium',version: browser.version(),viewport: page.viewportSize(), invalid, focus, flags, message}));
  if (phase === 'after') {
    assert.equal(focus,invalid);
    assert.deepEqual(flags,[invalid]);
  } else {
    assert.equal(flags.length,4);
    assert.notEqual(focus,invalid);
  }
} finally { await browser?.close(); await site.close(); }
