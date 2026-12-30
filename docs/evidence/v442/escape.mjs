// Synthetic two-answer draft, native keyboard events. Run once per engine.
// Supply a verified five-test directory and "before" or "after".
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { chromium, webkit } = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const { startCandidateArtifact } = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const site = await startCandidateArtifact({ root: process.argv[2] });
const webkitRun = process.env.MQ_INTERNAL_WEBKIT === '1';
const browser = await (webkitRun ? webkit : chromium).launch({
  executablePath: webkitRun ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE,
});
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 },
    hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const action = name => page.locator('[data-action="' + name + '"]');
  const choice = name => page.locator('[data-option-id="' + name + '"]');
  const storage = async () => {
    await page.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    return page.evaluate(async () => {
      const key = 'mindquiz.p02-r01.draft.spirit-animal';
      return navigator.locks.request(key, () => localStorage.getItem(key));
    });
  };
  const guard = page.waitForResponse(r => r.url().endsWith('/js/candidate-entry.js'));
  await page.goto(site.origin + '/candidate/tests/spirit-animal/');
  const loaded = createHash('sha256').update(await (await guard).body()).digest('hex');
  await action('start-test').tap();
  await action('candidate-draft').tap();
  await page.getByText('本机已保存进度', { exact: false }).waitFor();
  await choice('A-01-C').tap();
  await storage();
  await action('next-question').tap();
  await storage();
  await choice('A-02-B').tap();
  const before = await storage();
  assert.deepEqual(JSON.parse(before).choices, { 'A-01': 'A-01-C', 'A-02': 'A-02-B' });
  await page.evaluate(() => {
    window.trace = [];
    addEventListener('keydown', event => {
      if (event.key === 'Escape') window.trace.push({
        trusted: event.isTrusted, repeat: event.repeat,
        focus: event.target.dataset.confirm ?? event.target.dataset.optionId,
      });
    }, true);
  });
  await choice('A-02-B').focus();
  const snapshot = () => page.evaluate(() => ({
    visible: Boolean(document.querySelector('.confirm-dialog')),
    focus: document.activeElement.dataset.confirm ?? document.activeElement.dataset.optionId,
  }));
  await page.keyboard.down('Escape');
  const initial = await snapshot();
  await page.keyboard.down('Escape');
  const repeated = await snapshot();
  await page.keyboard.up('Escape');
  await page.keyboard.press('Escape');
  const fresh = await snapshot();
  const trace = await page.evaluate(() => window.trace);
  const unchanged = before === await storage();
  console.log(JSON.stringify({ version: browser.version(), loaded, initial, repeated, fresh, trace, unchanged }));
  assert.deepEqual(trace.map(e => [e.trusted, e.repeat]), [[true,false],[true,true],[true,false]]);
  assert.ok(unchanged);
  const open = { visible: true, focus: 'cancel' };
  const closed = { visible: false, focus: 'A-02-B' };
  assert.deepEqual(initial, open);
  assert.ok(['before','after'].includes(process.argv[3]));
  assert.deepEqual(repeated, process.argv[3] === 'before' ? closed : open);
  assert.deepEqual(fresh, process.argv[3] === 'before' ? open : closed);
} finally {
  await browser.close();
  await site.close();
}
