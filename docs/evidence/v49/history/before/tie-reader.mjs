import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

// Run in the checked-out repository with a matching five artifact and a separate output directory.
const [root, out, engine = 'chromium', mode = 'green'] = process.argv.slice(2);
const { startCandidateArtifact } = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const pw = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const site = await startCandidateArtifact({ root: resolve(root) });
const log = row => console.log(JSON.stringify(row));
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
mkdirSync(out, { recursive: true });
let browser;
const errors = [];

async function test(id, answers, expected) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, locale: 'zh-CN', reducedMotion: 'reduce' });
  await page.route('**/*', route => new URL(route.request().url()).origin === site.origin ? route.continue() : route.abort());
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(18000);
  const key = name => page.keyboard.press(name);
  const action = name => page.locator('[data-action="' + name + '"]').first();
  const ready = async () => page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  try {
    await page.goto(site.url + 'tests/' + id);
    await action('start-test').waitFor();
    await page.evaluate(() => document.documentElement.style.fontSize = '200%');
    await action('start-test').press('Enter');
    for (const digit of answers) {
      await page.locator('[data-quiz-current]').waitFor();
      await key(digit);
      await action('next-question').press('Enter');
    }
    await action('candidate-save').waitFor();
    assert.equal(await page.locator('[data-result-key]').count(), expected);
    await action('candidate-save').press('Enter');
    await page.getByRole('button', {name: '已保存摘要'}).waitFor();
    await key('Escape');
    await page.locator('#test-modal.hidden').waitFor({state: 'attached'});
    // No scrolling, focus or locator actions after opening the record.
    const row = page.locator('[data-record-id="' + id + '"]');
    await row.press('Enter');
    const heading = page.locator('.mq-history-reader h2');
    await heading.waitFor();
    await ready();
    const read = () => heading.evaluate(h => {
      const { top, bottom, height, left, right } = h.getBoundingClientRect();
      const x = (left + right) / 2;
      const name = h.textContent.split('、').at(-1);
      const tail = document.createRange();
      tail.setStart(h.firstChild, h.textContent.length - name.length);
      tail.setEnd(h.firstChild, h.textContent.length);
      const tailBox = tail.getBoundingClientRect();
      const scroller = document.querySelector('#modal-content');
      return { title: h.textContent, font: getComputedStyle(document.documentElement).fontSize,
        view: [innerWidth,innerHeight], focus: document.activeElement.tagName, focused: document.activeElement === h,
        scroll: scroller.scrollTop, overflow: scroller.scrollWidth - scroller.clientWidth,
        rect: [top, bottom, height].map(Math.round), last: [name, Math.round(tailBox.top), Math.round(tailBox.bottom)],
        fits: height <= innerHeight, visible: top >= -1 && bottom <= innerHeight + 1 &&
          [top + 3, bottom - 3].every(y => h.contains(document.elementFromPoint(x, y))) };
    });
    for (const [width, height, scale] of [[320,568,200],[1366,768,100],[1366,768,200],[568,320,200]]) {
      const label = [engine, id, width, scale].join('-');
      if (width !== 320) {
        await key('Escape');
        await page.locator('#test-modal.hidden').waitFor({state:'attached'});
        await page.setViewportSize({width,height});
        await page.evaluate(percent => document.documentElement.style.fontSize = percent + '%', scale);
        await row.press('Enter');
        await heading.waitFor();
        await ready();
      }
      const open = await read();
      if (width === 320 || !open.visible) {
        await page.screenshot({path: join(out, label + '-open.png'), animations:'disabled'});
      }
      await key('Tab');
      await ready();
      const tab = await read();
      log({ label, open, tab });
      assert.equal(open.focused, true);
      assert.equal(open.title.split('、').length, expected);
      assert.equal(open.overflow, 0);
      assert.equal(tab.focus, 'SUMMARY');
      if (width === 320) assert.equal(open.fits, true);
      if (width === 320 && mode === 'red') assert.equal(open.visible, false);
      if (width === 1366 || mode === 'green') assert.equal(open.visible, true);
    }
  } finally { await page.close(); }
}

try {
  browser = await pw[engine].launch({executablePath:process.env['MQ_' + engine.toUpperCase() + '_EXECUTABLE']});
  log({engine, version: browser.version(), source: git('rev-parse','HEAD'), dirty: !!git('status','--porcelain'),
    manifest: createHash('sha256').update(readFileSync(join(root,'artifact-manifest.json'))).digest('hex')});
  await test('meeting-role', '11111', 5);
  await test('ei-person', '1111111', 3);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await site.close();
}
