// Chromium ordering probe. A sequential delivery is uncovered and fails.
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
  const restart = action('restart-test');
  await restart.waitFor();
  const b = await restart.boundingBox();
  await page.goto(site.origin+'/candidate/');
  const card = page.locator('[data-action="open-intro"][data-test-id="spirit-animal"]');
  await card.waitFor();
  const a=await card.boundingBox();
  const y = Math.round(Math.min(b.y + b.height / 2, 535));
  const x = Math.round((Math.max(b.x, a.x) + Math.min(a.x + a.width, b.x + b.width)) / 2);
  const initial = await page.evaluate(({ x, y, a }) => {
    scrollBy({ top: a.y + a.height / 2 - y, behavior: 'instant' });
    window.trace = [];
    for (const type of ['pointerdown', 'pointerup', 'click']) {
      document.addEventListener(type, e => {
        if (e.isTrusted) window.trace.push({
          type, id: e.pointerId, time: e.timeStamp, action: e.target.closest('[data-action]')?.dataset.action,
          x: e.clientX, y: e.clientY, pointer: e.pointerType, detail: e.detail,
          focus: document.activeElement.matches('[data-quiz-heading]') ? 'heading' : document.activeElement.tagName,
        });
      }, true);
    }
    return document.elementFromPoint(x, y)?.closest('[data-action]')?.dataset.action;
  }, { a, x, y });
  assert.equal(initial, 'open-intro');
  const read = () => page.evaluate(() => {
    const key = 'mindquiz.p02-r01.draft.spirit-animal';
    return navigator.locks.request(key, () => localStorage.getItem(key));
  });
  await Promise.all([page.touchscreen.tap(x, y), page.touchscreen.tap(x, y)]);
  await page.waitForTimeout(700);
  const trace = await page.evaluate(() => window.trace);
  const heading = await page.evaluate(() => document.activeElement.matches('[data-quiz-heading]'));
  const after = await read();
  console.log(JSON.stringify({ loaded, engine: browser.version(), trace, heading,
    deleted: after === null, same: before === after }));
  assert.deepEqual(trace.map(e => e.type), ['pointerdown','pointerup','pointerdown','pointerup','click','click']);
  assert.deepEqual(trace.map(e => e.action), [...Array(5).fill('open-intro'), 'restart-test']);
  assert.ok(trace.every(e => e.x === x && e.y === y && e.pointer === 'touch'));
  assert.notEqual(trace[0].id, trace[2].id);
  assert.equal(trace[0].id, trace[4].id);
  assert.equal(trace[2].id, trace[5].id);
  assert.ok(trace[5].time - trace[4].time <= 500);
  assert.equal(after, before);
  assert.ok(heading);
  await page.keyboard.press('Enter');
  assert.equal(await read(), before);
  await restart.tap();
  await choice('A-01-C').waitFor();
  assert.equal(await read(), null);
  console.log(JSON.stringify({ enterPreserved: true, deliberateRestart: true }));
} finally {
  await browser.close();
  await site.close();
}
