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

async function downloadFile(page) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  return { name: file.suggestedFilename(), mimeType: 'application/json', buffer: await readFile(await file.path()) };
}

async function download(page) {
  return JSON.parse((await downloadFile(page)).buffer);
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

// Capture the actual bytes, including their verified version digests. Neither
// the sequence numbers nor the conflicts are manufactured by editing the files.
async function recovery(context) {
  const read = file => JSON.parse(file.buffer);
  const open = async () => {
    const page = await context.newPage();
    await page.goto(site.origin + '/content-workbench/');
    return page;
  };
  const choose = (page, files) => page.locator('#import-file').setInputFiles(files);
  const history = page => page.locator('#history option').allTextContents();
  const produce = async (page, key) => {
    await page.locator('#source').selectOption('communication-style');
    await page.locator('#new-id').fill(key);
    await page.locator('#copy').click();
    return downloadFile(page);
  };
  const source = await open();
  const files = [await produce(source, 'recovery-check')];
  for (let version = 2; version <= 13; version++) {
    // Confirm that the prior download reached disk. Pace the real edits to
    // avoid Chromium's ten-automatic-downloads-per-second limit.
    await source.locator('#confirm-download').click();
    await field(source, 'summary').fill('从真实对话中挑选开场方式。修订稿 ' + version);
    await source.waitForTimeout(150);
    files.push(await downloadFile(source));
    assert.equal(read(files.at(-1)).revision, version);
  }
  await source.close();
  const [first, second] = files;

  const parallel = await open();
  assert.deepEqual(read(await produce(parallel, 'recovery-check')), read(first));
  await field(parallel, 'summary').fill('独立修改的第二版。');
  const conflict = await downloadFile(parallel);
  assert.equal(read(conflict).revision, read(second).revision);
  assert.notEqual(read(conflict).versions.content, read(second).versions.content);
  await parallel.locator('#confirm-download').click();
  // Only v2 has been checked. The earlier v1 download still needs its own acknowledgement.
  assert.match(await parallel.locator('#status').innerText(), /快照 v1/);
  await parallel.locator('#history').selectOption('0');
  await parallel.locator('#confirm-snapshot').click();
  assert.doesNotMatch(await parallel.locator('#status').innerText(), /待导出/);
  const foreign = await produce(parallel, 'another-test');
  assert.notEqual(read(foreign).id, read(first).id);
  await parallel.close();

  const page = await open();
  try {
    assert.equal(await page.locator('#draft').isVisible(), false);
    await choose(page, [second, first]);
    await page.locator('#history option').nth(1).waitFor({ state: 'attached' });
    const versions = await history(page);
    assert.deepEqual(versions.map(row => row.split(' ')[0]), ['v1', 'v2']);
    assert.equal(await field(page, 'summary').inputValue(), read(second).summary);
    assert.deepEqual(await download(page), read(second));

    const broken = { name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{') };
    const rejected = {};
    for (const [label, batch] of Object.entries({
      damaged: [files[3], broken],
      mixed: [files[3], foreign],
      conflicting: [files[3], second, { ...conflict, name: 'parallel.json' }],
      oversized: files,
    })) {
      await choose(page, batch);
      await page.locator('#feedback.error').waitFor();
      rejected[label] = await page.locator('#feedback').innerText();
      assert.deepEqual(await history(page), versions);
      assert.deepEqual(await download(page), read(second));
    }
    assert.match(rejected.damaged, /JSON/);
    assert.match(rejected.mixed, /不同测试/);
    assert.match(rejected.conflicting, /版本冲突/);
    assert.match(rejected.oversized, /12/);
    const pending = '未保存的第三次修改';
    await field(page, 'summary').fill(pending);
    await confirm(page, () => choose(page, files.slice(0, 4)), false);
    assert.equal(await field(page, 'summary').inputValue(), pending);
    assert.deepEqual(await history(page), versions);
    await confirm(page, () => page.locator('#discard').click(), true);
    await page.locator('#history').selectOption('0');
    await confirm(page, () => page.locator('#restore').click(), true);
    const restored = await download(page);
    assert.deepEqual(restored, { ...read(first), revision: 3 });
    const retained = await history(page);
    assert.deepEqual(retained.slice(0, 2), versions);
    assert.equal(retained.length, 3);
    assert.match(retained[2], /^v3 /);
    // A second restore proves that v2 is still usable, not just a visible label.
    await page.locator('#history').selectOption('1');
    await confirm(page, () => page.locator('#restore').click(), true);
    assert.deepEqual(await download(page), { ...read(second), revision: 4 });
    await choose(page, [first, second]);
    await page.locator('#feedback').filter({ hasText: /4 个版本/ }).waitFor();
    assert.deepEqual(await download(page), { ...read(second), revision: 4 });
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);

    const limit = await open();
    await choose(limit, files.slice(0, 12).reverse());
    await limit.locator('#history option').nth(11).waitFor({ state: 'attached' });
    assert.deepEqual(await download(limit), read(files[11]));
    assert.equal((await history(limit)).length, 12);
    await limit.close();
    return { selected: [2, 1], restored: [3, 4], retained, rejected, cancellationKeptChanges: true, acceptedFiles: 12 };
  } catch (error) {
    console.error(JSON.stringify({ recovery: await page.locator('#feedback').allTextContents(), history: await history(page) }));
    throw error;
  } finally {
    await page.close();
  }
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
    const recovered = await recovery(context);
    assert.deepEqual(errors, []);
    assert.ok(requests.every(([method, url]) => method === 'GET' && url.origin === site.origin &&
      url.pathname !== '/fixture.svg' && !url.pathname.startsWith('/api/')));
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.deepEqual(await context.cookies(), []);
    console.log(JSON.stringify({ engine: engine.name(), version: browser.version(), invalidFiles, recovered,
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
