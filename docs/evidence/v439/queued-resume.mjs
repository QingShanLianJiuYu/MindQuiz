// Supplemental Chromium-only input ordering probe. No touch timing claim.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { chromium } = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const { startCandidateArtifact } = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const site = await startCandidateArtifact({ root: process.argv[2] });
const browser = await chromium.launch({ executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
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
  const guard = page.waitForResponse(r => r.url().endsWith('/js/quizModal.js'));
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
  await page.reload();
  const resume = action('resume-test');
  await resume.scrollIntoViewIfNeeded();
  const box = await resume.boundingBox();
  await page.evaluate(() => {
    window.events = [];
    for (const type of ['pointerdown', 'pointerup', 'click']) {
      document.addEventListener(type, e => {
        if (!e.isTrusted) return;
        const node = e.target.closest('[data-action]');
        window.events.push([type, e.pointerId, e.timeStamp, node?.dataset.optionId || node?.dataset.action]);
      }, true);
    }
  });
  const tap = () => page.touchscreen.tap(Math.floor(box.x + box.width / 2), Math.floor(box.y + box.height - 4));
  await Promise.all([tap(), tap()]);
  const unchanged = await storage() === before;
  const events = await page.evaluate(() => window.events);
  const selected = await page.locator('[data-option-id][aria-pressed=true]').getAttribute('data-option-id');
  console.log(JSON.stringify({ engine: browser.version(), loaded, events, unchanged, selected }));
  assert.deepEqual(events.map(e => e[0]), ['pointerdown','pointerup','pointerdown','pointerup','click','click']);
  assert.deepEqual(events.slice(4).map(e => e[1]), [events[0][1], events[2][1]]);
  assert.deepEqual(events.slice(4).map(e => e[3]), ['resume-test', 'A-02-A']);
  assert.equal(selected, 'A-02-B');
  assert.ok(unchanged);
} finally {
  await browser.close();
  await site.close();
}
