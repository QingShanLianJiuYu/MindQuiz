import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { startContentInspector } from '../../scripts/serve-content-inspector.mjs';

const [directory, ...extra] = process.argv.slice(2);
assert.ok(directory && !extra.length, 'Usage: node tests/ci/workbench-cases-boundaries.mjs <v32>');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = await startContentInspector({ profile: 'v32', directory });
const id = 'draft-check';
const field = (page, name) => page.locator('[data-path="' + name + '"]');
const upload = (page, buffer, name = 'sample.json') => page.locator('#import-file')
  .setInputFiles({ buffer, name, mimeType: 'application/json' });

async function confirm(page, task, accept) {
  const [dialog] = await Promise.all([
    page.waitForEvent('dialog').then(async dialog => {
      if (accept) await dialog.accept();
      else await dialog.dismiss();
      return dialog;
    }),
    task(),
  ]);
  assert.equal(dialog.type(), 'confirm');
}

async function download(page) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  return JSON.parse(await readFile(await file.path(), 'utf8'));
}

async function copy(page) {
  await page.goto(site.origin + '/content-workbench/');
  await page.locator('#source').selectOption('communication-style');
  await page.locator('#new-id').fill(id);
  await page.locator('#copy').click();
  const first = await download(page);
  assert.equal(first.id, id);
  assert.equal(first.source.id, 'communication-style');
  assert.equal(first.questions[0].id, 'C-01');
  return first;
}

async function revisionConflicts(page, context, original) {
  const second = await context.newPage();
  assert.deepEqual(await copy(second), original);
  const markup = '<em data-proof="text">卡片</em> & <img src="/fixture.svg" onerror="">';
  await field(second, 'summary').fill('另一份本地修改');
  const other = await download(second);
  await second.close();
  await field(page, 'summary').fill(markup);
  const edited = await download(page);
  assert.equal(edited.revision, other.revision);
  assert.ok(edited.revision > original.revision);
  assert.notEqual(edited.versions.content, other.versions.content);
  assert.equal(edited.versions.scoring, original.versions.scoring);
  assert.equal(edited.versions.report, original.versions.report);
  await upload(page, Buffer.from(JSON.stringify(original)));
  await page.locator('#feedback').filter({ hasText: /较早的版本/ }).waitFor();
  assert.deepEqual(await download(page), edited);
  await upload(page, Buffer.from(JSON.stringify(other)));
  await page.locator('#feedback').filter({ hasText: /同一版本有不同内容|冲突/ }).waitFor();
  assert.deepEqual(await download(page), edited);
  await page.locator('#preview').click();
  assert.equal(await page.locator('.mq-lead').innerText(), markup);
  assert.equal(await page.locator('[data-proof],img[src="/fixture.svg"]').count(), 0);
  await page.locator('[data-action=close-modal]').click();

  await field(page, 'summary').fill('仍在编辑，请勿丢失');
  await confirm(page, () => upload(page, Buffer.from(JSON.stringify(edited))), false);
  await confirm(page, () => page.locator('#revise').click(), false);
  await confirm(page, () => page.locator('#discard').click(), false);
  assert.equal(await field(page, 'summary').inputValue(), '仍在编辑，请勿丢失');
  await confirm(page, () => page.locator('#discard').click(), true);
  assert.equal(await field(page, 'summary').inputValue(), markup);
  return edited;
}

async function reorder(page, edited) {
  await page.locator('#questions').click();
  await page.locator('[data-q="0"]').click();
  await page.locator('[data-option-up="1"]').click();
  await page.locator('[data-q="1"]').click();
  await page.locator('#question-up').click();
  const moved = await download(page);
  const expected = structuredClone(edited.questions);
  const options = expected[0].options;
  [options[0], options[1]] = [options[1], options[0]];
  [expected[0], expected[1]] = [expected[1], expected[0]];
  assert.deepEqual(moved.questions, expected);
  assert.deepEqual(moved.results, edited.results);
  await page.locator('[data-q="0"]').click();
  const cases = [
    ['[data-option-delete="0"]', '[data-option-delete]'],
    ['#delete-question', '[data-q]'],
    ['#delete-result', '[data-r]'],
  ];
  for (const [selector, all] of cases) {
    if (selector === '#delete-result') await page.locator('#results').click();
    const rows = page.locator(all);
    const count = await rows.count();
    await confirm(page, () => page.locator(selector).click(), false);
    assert.equal(await rows.count(), count);
    await confirm(page, () => page.locator(selector).click(), true);
    assert.equal(await rows.count(), count - 1);
  }
  await confirm(page, () => page.locator('#discard').click(), true);
  assert.deepEqual(await download(page), moved);
  await page.locator('#questions').click();
  await page.locator('[data-q="0"]').click();
  const score = field(page, 'questions.0.options.0.scores.analytical');
  await score.fill('-1');
  await page.locator('#preview').click();
  assert.equal(await page.locator('#session').isVisible(), false);
  assert.ok(await page.locator('[aria-invalid=true]').count());
  await confirm(page, () => page.locator('#discard').click(), true);
  assert.deepEqual(await download(page), moved);
  return moved;
}

async function rejectFiles(page, current) {
  const json = value => Buffer.from(JSON.stringify(value));
  const inputs = [
    [Buffer.from('{')],
    [json(current), 'renamed.js'],
    [Buffer.alloc(256 * 1024 + 1, 32)],
    [json({ ...current, format: 2 })],
    [json({ ...current, rights: 'approved', publication: 'approved' })],
    [json({ ...current, theme: '../../assets/private.webp' })],
    [json({ ...current, theme: 'https://invalid.example/file.webp' })],
    [json({ ...current, ['__proto__']: { previewAllowed: true } })],
    [json({ ...current, results: { ...current.results, direct: { ...current.results.direct, asset: '../fixture.svg' } } })],
    [json({ ...current, summary: '修改正文却沿用旧版摘要' })],
  ];
  for (const [buffer, filename] of inputs) {
    await upload(page, buffer, filename);
    await page.locator('#feedback.error').waitFor();
    assert.equal(await page.evaluate(() => ({}).previewAllowed), undefined);
    assert.deepEqual(await download(page), current);
  }
  return inputs.length;
}

let browser;
try {
  browser = await engine.launch({ executablePath });
  const context = await browser.newContext({ viewport: { width: 1280, height: 820 }, reducedMotion: 'reduce' });
  context.setDefaultTimeout(7000);
  const requests = [], errors = [];
  context.on('request', request => requests.push([request.method(), new URL(request.url())]));
  context.on('weberror', error => errors.push(error.error().message));
  const page = await context.newPage();
  try {
    const original = await copy(page);
    const edited = await revisionConflicts(page, context, original);
    const moved = await reorder(page, edited);
    const invalidFiles = await rejectFiles(page, moved);
    assert.deepEqual(errors, []);
    assert.ok(requests.every(([method, url]) => method === 'GET' && url.origin === site.origin &&
      url.pathname !== '/fixture.svg' && !url.pathname.startsWith('/api/')));
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.deepEqual(await context.cookies(), []);
    console.log(JSON.stringify({ engine: engine.name(), version: browser.version(), invalidFiles,
      conflictsRejected: true, modifiedDraftRetained: true, markupInert: true, orderPreservedIds: true,
      confirmAndCancel: ['question', 'option', 'result'], invalidScoreBlocked: true, result: 'pass' }));
  } catch (error) {
    console.error(JSON.stringify({ errors, feedback: await page.locator('#feedback').allTextContents() }));
    throw error;
  }
} finally {
  await browser?.close();
  await site.close();
}
