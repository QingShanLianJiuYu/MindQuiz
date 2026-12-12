import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [source, directory, engine] = process.argv.slice(2);
const { startContentInspector } = await import(pathToFileURL(resolve(source,'scripts/serve-content-inspector.mjs')));
const pw = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const site = await startContentInspector({ profile: 'v32', directory: resolve(directory) });
const browser = await pw[engine].launch({ executablePath: engine === 'webkit' ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(5500);
  const focused = () => page.evaluate(() => {
    const el = document.activeElement;
    return el.id || el.dataset.path || el.dataset.action || el.tagName;
  });
  const key = name => page.keyboard.press(name);
  const trace = [];
  async function tabTo(target, backwards = false) {
    const path = [];
    for (let i=0; i<22; i++) {
      const focus = await focused();
      path.push(focus);
      if (focus === target) { trace.push(path); return; }
      await key(backwards ? 'Shift+Tab' : 'Tab');
    }
    throw Error('Cannot reach '+target+' from '+path.join(' '));
  }
  await page.goto(site.origin + '/content-workbench/');
  await page.waitForSelector('#source option', { state: 'attached' });
  await tabTo('revise');
  await key('Enter');
  await page.waitForSelector('#title:focus');
  await tabTo('name');
  await key('Control+a');
  await page.keyboard.insertText('午后的一次选择');
  await tabTo('export', true);
  const [download] = await Promise.all([page.waitForEvent('download'), key('Enter')]);
  const snapshot = JSON.parse(await readFile(await download.path(), 'utf8'));
  assert.equal(snapshot.name, '午后的一次选择');
  assert.equal(snapshot.revision, 2);
  await tabTo('confirm-download');
  await key('Enter');
  assert.equal(await focused(),'export');
  await tabTo('preview');
  await key('Enter');
  await page.waitForSelector('[data-quiz-heading]:focus');
  assert.equal(await page.locator('[data-quiz-heading]:focus').innerText(),snapshot.name);
  await tabTo('start-test');
  await key('Enter');
  await page.waitForSelector('[data-quiz-answered]');
  await key('1');
  assert.equal(await page.locator('[data-quiz-answered]').innerText(),'1');
  assert.equal(await page.locator('[data-option-index="0"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length),0);
  console.log(JSON.stringify({ engine, version:browser.version(), trace, name:snapshot.name, revision:snapshot.revision, heading:await page.locator('[data-quiz-heading]').first().textContent() }));
} finally {
  await browser.close();
  await site.close();
}
