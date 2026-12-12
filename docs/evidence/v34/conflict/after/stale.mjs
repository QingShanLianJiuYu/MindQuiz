import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [build, engine, option, ...extra] = process.argv.slice(2);
assert.ok(build && ['chromium', 'webkit'].includes(engine) && (!option || option === '--require-progress') && !extra.length,
  'Usage: node stale.mjs <directory containing source/ and a/> <chromium|webkit> [--require-progress]');
const require = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'));
const { startCandidateArtifact } = await import(pathToFileURL(resolve(build, 'source/scripts/serve-candidate-artifact.mjs')));
const root = resolve(build, 'a');
const hash = raw => raw === null ? null : createHash('sha256').update(raw).digest('hex');
const manifest = hash(await readFile(resolve(root, 'artifact-manifest.json')));
const viewport = { width: 320, height: 568 };
const shots = process.env.STALE_SHOTS;
if (shots) await mkdir(shots, { recursive: true });
const shot = async (page, name) => {
  if (shots) await page.screenshot({ path: resolve(shots, engine + '-' + name + '.png') });
};
const log = (stage, fields) => console.log(JSON.stringify({ stage, ...fields }));
const id = 'spirit-animal';
const key = 'mindquiz.p02-r01.draft.' + id;
const vector = 'CDBADB';
const q = n => 'A-' + String(n).padStart(2, '0');
const expected = Object.fromEntries([...vector].map((c, i) => [q(i + 1), q(i + 1) + '-' + c]));
const cursor = 4;
const read = page => page.evaluate(k => localStorage.getItem(k), key);
const stores = page => page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]);
const now = page => page.evaluate(() => Date.now());
const action = (page, name) => page.locator('#modal-content [data-action="' + name + '"]');
const errors = [], dialogs = [];
const site = await startCandidateArtifact({ root });
let browser;

async function screen(page) {
  return page.evaluate(() => {
    const modal = document.querySelector('#modal-content');
    const intro = modal.querySelector('.mq-intro-main');
    const button = name => modal.querySelector('[data-action="' + name + '"]');
    const visible = node => {
      if (!node) return false;
      const rect = node.getBoundingClientRect();
      return rect.top >= 0 && rect.left >= 0 && rect.bottom <= innerHeight && rect.right <= innerWidth &&
        node.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2));
    };
    const text = intro?.innerText || '';
    return {
      viewport: [innerWidth, innerHeight], intro: text,
      start: !!button('start-test'), resume: !!button('resume-test'), restart: !!button('restart-test'),
      resumeVisible: visible(button('resume-test')),
      showsCursor: /第\s*4\s*题/u.test(text), showsCount: /(?:已答|答过|已完成)\s*6(?!\d)/u.test(text),
      question: modal.querySelector('[data-quiz-current]')?.innerText || null,
      answered: modal.querySelector('[data-quiz-answered]')?.innerText || null,
      selected: [...modal.querySelectorAll('[data-option-index][aria-pressed=true]')].map(el => el.dataset.optionId),
      dialog: document.querySelector('[role=alertdialog], dialog[open]')?.innerText || null,
    };
  });
}

try {
  const executablePath = engine === 'webkit' ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
  browser = await require('playwright')[engine].launch({ executablePath });
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, locale: 'zh-CN', reducedMotion: 'reduce' });
  context.setDefaultTimeout(7500);
  context.on('weberror', error => errors.push(error.error().message));
  await context.route('**/*', route => {
    const request = route.request();
    if (request.method() === 'GET' && new URL(request.url()).origin === site.origin) return route.continue();
    errors.push(request.method() + ' ' + request.url());
    return route.abort();
  });
  const stale = await context.newPage(), writer = await context.newPage();
  const url = site.url + 'tests/' + id;
  log('environment', { engine, version: browser.version(), node: process.version,
    playwright: require('playwright/package.json').version, manifest, origin: site.origin, viewport });
  for (const page of [stale, writer]) {
    page.on('dialog', async dialog => {
      dialogs.push({ type: dialog.type(), message: dialog.message() });
      await dialog.dismiss();
    });
    await page.goto(url);
    await action(page, 'start-test').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await action(page, 'resume-test').count(), 0);
    assert.deepEqual(await stores(page), [[], []]);
  }
  const initial = await screen(stale);
  assert.deepEqual(initial.viewport, [320, 568]);
  log('both-intros-without-draft', initial);
  await writer.bringToFront();
  await action(writer, 'start-test').tap();
  assert.equal(await action(writer, 'candidate-draft').isChecked(), false);
  const begin = await now(writer);
  await action(writer, 'candidate-draft').tap();
  assert.ok(await action(writer, 'candidate-draft').isChecked());
  for (let n = 1; n <= vector.length; n++) {
    const answer = writer.locator('[data-option-id="' + expected[q(n)] + '"]');
    await answer.tap();
    assert.equal(await answer.getAttribute('aria-pressed'), 'true');
    if (n < vector.length) await action(writer, 'next-question').press('Enter');
  }
  for (let n = vector.length; n > cursor; n--) await action(writer, 'go-back').press('Enter');
  await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  const reached = await screen(writer);
  assert.equal(reached.question, '4');
  assert.equal(reached.answered, '6');
  assert.deepEqual(reached.selected, ['A-04-A']);
  const raw = await read(writer);
  const record = JSON.parse(raw);
  assert.equal(record.questionId, q(cursor));
  assert.deepEqual(record.choices, expected);
  assert.ok(record.expiresAt >= begin + 86400000 && record.expiresAt <= await now(writer) + 86400000);
  assert.deepEqual(await stores(writer), [[key], []]);
  log('opted-in', { ...reached, record, sha256: hash(raw) });
  await shot(writer, 'saved');

  // Refresh only the writer. Neither page may save, resume, or change an
  // answer during the observation of the stale Start button.
  await writer.reload();
  await action(writer, 'resume-test').waitFor();
  const fresh = await screen(writer);
  assert.equal(await read(writer), raw);
  log('fresh-intro', fresh);
  await shot(writer, 'fresh');
  await writer.evaluate(k => {
    window.changes = [];
    addEventListener('storage', e => {
      if (e.key === k || e.key === null) window.changes.push({ key: e.key, removed: e.newValue === null });
    });
  }, key);

  await stale.bringToFront();
  const before = await screen(stale);
  log('stale-intro-before-start', before);
  assert.equal(await read(stale), raw);
  await shot(stale, 'stale');
  const clicked = before.start && await action(stale, 'start-test').isEnabled();
  if (clicked) await action(stale, 'start-test').tap();
  else assert.ok(before.resume, 'A live refresh must present the resume action');
  const immediate = await read(stale);
  // Allow both documents to receive storage notifications without taking
  // another user action or changing either page's draft state.
  await stale.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const after = await screen(stale);
  const latest = await read(writer), other = await read(stale);
  const events = await writer.evaluate(() => window.changes);
  const bytesRetained = raw === immediate && raw === other && raw === latest;
  const expiresAt = JSON.parse(latest)?.expiresAt ?? null;
  log('after-stale-start', { clicked, ...after, dialogs, events, errors, bytesRetained,
    beforeSha256: hash(raw), immediateSha256: hash(immediate), staleSha256: hash(other), writerSha256: hash(latest),
    originalExpiresAt: record.expiresAt, expiresAt, stores: await stores(stale) });
  await shot(stale, 'after');
  assert.deepEqual(errors, []);
  assert.ok(bytesRetained, 'A stale intro must not remove, overwrite, or renew a newer saved draft');
  assert.equal(expiresAt, record.expiresAt);
  assert.deepEqual(events, [], 'Starting from a stale intro must not modify the saved draft');
  assert.deepEqual(await stores(stale), [[key], []]);
  if (option === '--require-progress') assert.ok(fresh.showsCursor && fresh.showsCount && fresh.resumeVisible,
    'The saved intro must distinguish question 4 from six answered items and show Continue on the first screen');
  log('pass', { clicked, progressShown: fresh.showsCursor && fresh.showsCount, bytesRetained });
} finally {
  await browser?.close();
  await site.close();
}
