import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2]);
const {startCandidateArtifact} = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const {chromium,webkit} = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const manifest = createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex');
const site = await startCandidateArtifact({root});
let browser;
try {
  browser = await engine.launch({executablePath});
  const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',locale:'zh-CN',acceptDownloads:true});
  page.setDefaultTimeout(20000);
  const action = name => page.locator('#modal-content [data-action="' + name + '"]');
  const downloads=[];
  page.on('download', item => downloads.push(item));
  await page.goto(site.url+'tests/spirit-animal');
  await action('start-test').press('Enter');
  for (const digit of '3421422313') {
    await page.keyboard.press(digit);
    await action('next-question').press('Enter');
  }
  await page.locator('[data-result-key=fox]').waitFor();
  await action('candidate-share').press('Enter');
  await action('candidate-share-toggle').press('Space');
  const card = page.locator('canvas[data-card-variant=role]');
  await card.waitFor();
  const expected = await card.evaluate(c => c.toDataURL().split(',')[1]);
  const button = action('candidate-download');
  const ready = () => page.locator('[data-action=candidate-download]:enabled:focus').waitFor();
  await button.focus();
  await page.evaluate(() => {
    window.keystrokes=[];
    window.addEventListener('keydown',e=>window.keystrokes.push({type:e.type,key:e.key,repeat:e.repeat,trusted:e.isTrusted,prevented:e.defaultPrevented}));
    window.addEventListener('keyup',e=>window.keystrokes.push({type:e.type,key:e.key,repeat:e.repeat,trusted:e.isTrusted,prevented:e.defaultPrevented}));
  });
  // No keyup between keydowns. Allow the first asynchronous PNG to complete
  // before delivering the auto-repeat, then check a fresh intentional press.
  await Promise.all([page.waitForEvent('download'), page.keyboard.down('Enter')]);
  await ready();
  await page.keyboard.down('Enter');
  await ready();
  await page.keyboard.up('Enter');
  await Promise.all([page.waitForEvent('download'), button.press('Enter')]);
  await ready();
  const events = await page.evaluate(() => window.keystrokes);
  const copies=[];
  for (const item of downloads) {
    assert.equal(await item.failure(),null);
    const bytes = await readFile(await item.path());
    assert.equal(bytes.toString('base64'),expected);
    copies.push({file:item.suggestedFilename(),sha256:createHash('sha256').update(bytes).digest('hex')});
  }
  console.log(JSON.stringify({engine:engine.name(),version:browser.version(),manifest,events,copies}));
  assert.deepEqual(events.filter(e=>e.type==='keydown').map(e=>e.repeat),[false,true,false]);
  assert.equal(copies.length,2,'held Enter must not silently export a second personalized file');
} finally { await browser?.close(); await site.close(); }
