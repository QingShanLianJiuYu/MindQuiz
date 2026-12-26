import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { getCandidateTest } from '../../js/productContent.js';
import { fromTest, parseDraft, verifyVersions, versionDraft } from '../../scripts/content-workbench/contract.js';
import { embed } from '../../scripts/content-workbench/site.mjs';
import { startContentInspector } from '../../scripts/serve-content-inspector.mjs';

const [directory, ...extra] = process.argv.slice(2);
assert.ok(directory && !extra.length, 'Usage: node tests/ci/workbench-editor-browser.mjs <v32>');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;

// Valid, user-defined scoring directions can share names with editor fields.
// Never interpret those names as a request to change duration or fetch artwork.
const original = fromTest(getCandidateTest('communication-style'), 'editor-readback');
for (const [old, key] of [['direct', 'theme'], ['analytical', 'asset'], ['amiable', 'duration']]) {
  original.results[key] = original.results[old];
  delete original.results[old];
  for (const question of original.questions) {
    for (const { scores } of question.options) {
      if (!Object.hasOwn(scores, old)) continue;
      scores[key] = scores[old];
      delete scores[old];
    }
  }
}
// Check the exact text the browser hands back to the D loader. Escaping
// markup must neither create elements nor inflate the decoded file past 256 KiB.
async function checkEmbedding(page) {
  const input = fromTest(getCandidateTest('communication-style'), 'encoding-edge');
  input.summary = '</div><span data-unsafe> &lt; $&';
  const keys = Object.keys(input.results);
  input.questions = Array.from({ length: 32 }, (_, i) => ({
    id: 'q' + i, question: '第' + i + '题',
    options: Array.from({ length: 8 }, (_, j) => ({
      id: 'q' + i + 'o' + j, text: '<&'.repeat(100) + j, scores: { [keys[j % keys.length]]: 1 },
    })),
  }));
  const draft = await versionDraft(input);
  const html = embed('<div hidden id="snapshot"><!--data--></div>', draft);
  await page.setContent(html.toString());
  assert.equal(await page.locator('[data-unsafe]').count(), 0);
  const text = await page.locator('#snapshot').textContent();
  assert.deepEqual(parseDraft(text), draft);
  return Buffer.byteLength(text);
}

// Moving a row rebuilds its DOM. Keep the keyboard on that row, even with
// enlarged text or repeat events from the original Enter press.
async function checkOrdering(browser, url, errors) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });
  page.on('pageerror', error => errors.push(error.message));
  const enter = selector => page.locator(selector).press('Enter');
  const value = path => page.locator(`[data-path="${path}"]`).inputValue();
  const focused = async selector => {
    assert.ok(await page.locator(selector).evaluate(el => {
      const rect = el.getBoundingClientRect();
      return document.activeElement === el && rect.top >= -1 && rect.bottom <= innerHeight + 1;
    }), selector);
  };
  const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await page.goto(url);
  await page.locator('#revise').waitFor();
  await page.evaluate(() => document.documentElement.style.fontSize = '200%');
  await page.locator('#source').selectOption('spirit-animal');
  await enter('#revise');
  await page.locator('#questions').waitFor();
  await fits();
  const lines = await page.locator('.tools button, .shelf .row button').evaluateAll(buttons =>
    buttons.map(button => {
      const range = document.createRange();
      range.selectNodeContents(button);
      return new Set(Array.from(range.getClientRects(), rect => Math.round(rect.top))).size;
    }));
  assert.deepEqual(lines, Array(7).fill(1), 'editing actions remain readable at 320px with double text');
  await page.setViewportSize({ width: 780, height: 840 });
  await fits();
  await page.setViewportSize({ width: 320, height: 568 });
  await enter('#questions');
  await enter('[data-q="6"]');
  const question = await value('questions.6.question');
  const option = await value('questions.6.options.2.text');
  await page.locator('#question-up').focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await focused('#question-up');
  assert.equal(await value('questions.5.question'), question);
  await enter('[data-option-up="2"]');
  await focused('[data-option-up="1"]');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await focused('[data-path="questions.5.options.0.text"]');
  assert.equal(await value('questions.5.options.0.text'), option);
  await enter('#add-option');
  await focused('[data-path="questions.5.options.4.text"]');
  await page.keyboard.press('Enter');
  assert.equal(await value('questions.5.options.4.text'), '\n');
  page.once('dialog', dialog => dialog.accept());
  await enter('[data-option-delete="4"]');
  await focused('[data-path="questions.5.options.3.text"]');
  await page.close();
}

const draft = await versionDraft(original);
const site = await startContentInspector({ profile: 'v32', directory });
let browser;
try {
  browser = await engine.launch({ executablePath });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', async dialog => {
    errors.push(dialog.message());
    await dialog.dismiss();
  });
  const embeddedBytes = await checkEmbedding(page);
  await page.goto(site.origin + '/content-workbench/');
  const feedback = page.locator('#feedback');
  const history = page.locator('#history option');
  async function upload(data, accept) {
    await page.locator('#import-file').setInputFiles({
      name: 'review.json', mimeType: 'application/json', buffer: Buffer.from(data),
    });
    await page.waitForFunction(() => !document.getElementById('editor').inert);
    assert.equal(await feedback.evaluate(node => node.classList.contains('error')), !accept, await feedback.innerText());
    assert.equal(await history.count(), 1);
    assert.equal(await page.locator('[data-path="summary"]').inputValue(), draft.summary);
  }

  const json = JSON.stringify(draft);
  await upload(json, true);
  // The generic pale hover background must not hide white preview text.
  const preview = page.locator('#preview');
  await preview.hover();
  const contrast = await preview.evaluate(button => {
    const luminance = color => {
      const [r, g, b] = color.match(/[\d.]+/gu).map(value => Number(value) / 255)
        .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const style = getComputedStyle(button);
    const ink = luminance(style.color);
    const paper = luminance(style.backgroundColor);
    return (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05);
  });
  assert.ok(contrast >= 4.5, 'Preview hover text contrast: ' + contrast.toFixed(2));

  // The content, scoring, and report digests agree. Merely reordering fields,
  // unlike changing the sequence of options or results, is not a conflict.
  const reordered = { name: draft.name, ...draft, source: { versions: draft.source.versions, id: draft.source.id } };
  assert.equal(await verifyVersions(reordered), true);
  await upload(JSON.stringify(reordered), true);

  // A lossy UTF-8 decoder would replace this byte with U+FFFD, making the
  // checksum appear correct even though the file is malformed.
  const replacement = JSON.stringify(await versionDraft({ ...original, revision: 2, summary: '\uFFFD' }));
  const [before, after] = replacement.split('\uFFFD');
  await upload(Buffer.concat([Buffer.from(before), Buffer.from([0xff]), Buffer.from(after)]), false);
  await upload('{"id":"hidden",' + json.slice(1), false);
  const forged = structuredClone(original);
  forged.source.versions.report = 'different-version';
  forged.revision = 2;
  await upload(JSON.stringify(await versionDraft(forged)), false);

  await page.locator('#questions').click();
  const score = (index, key) => page.locator(`[data-path="questions.0.options.${index}.scores.${key}"]`);
  const aux = score(0, 'duration');
  assert.equal(await aux.inputValue(), '1');
  await aux.selectText();
  await aux.press('Minus');
  assert.equal(await aux.evaluate(field => field.validity.badInput), true);
  await page.locator('#validate').click();
  assert.equal(await aux.getAttribute('aria-invalid'), 'true');
  assert.equal(await history.count(), 1);

  // A malformed weight in the last column must not send an author to the
  // first direction or mark the entire row as erroneous.
  await feedback.getByRole('button').first().press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.path), 'questions.0.options.0.scores.duration');
  assert.equal(await page.locator('[aria-invalid=true]').count(), 1);
  await aux.fill('10');
  await score(0, 'asset').fill('-2');
  await page.locator('#validate').click();
  assert.equal(await page.locator('[aria-invalid=true]').count(), 2);
  assert.equal(await score(0, 'theme').getAttribute('aria-invalid'), 'false');
  assert.equal(await history.count(), 1);
  const correctAsset = feedback.getByRole('button').filter({ hasText: draft.results.asset.name });
  assert.match(await correctAsset.innerText(), /第 1 题.*选项 1/);
  await correctAsset.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.path), 'questions.0.options.0.scores.asset');
  await score(0, 'asset').fill('');
  assert.equal(await page.locator('[aria-invalid=true]').count(), 1);

  // Deliberate deletion is different from an unfinished numeric edit.
  await aux.fill('1');
  await aux.fill('');
  await score(0, 'theme').fill('4');
  await score(1, 'asset').fill('5');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator('#validate').click();
  await page.locator('#jump-checks').press('Enter');
  assert.ok(await page.locator('#checks h3').evaluate(node => {
    const rect = node.getBoundingClientRect();
    return node === document.activeElement && rect.y >= 0 && rect.bottom <= innerHeight;
  }));
  await page.locator('#return-validation').press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'validate');
  await score(0, 'theme').fill('5');
  await score(0, 'theme').fill('4');
  assert.equal(await page.locator('#jump-checks, #return-validation').count(), 0);
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  const actual = JSON.parse(await readFile(await file.path(), 'utf8'));
  assert.equal(await verifyVersions(actual), true);
  const expected = structuredClone(original);
  delete expected.questions[0].options[0].scores.duration;
  expected.questions[0].options[0].scores.theme = 4;
  expected.questions[0].options[1].scores.asset = 5;
  expected.revision = 2;
  assert.deepEqual(actual, await versionDraft(expected));
  assert.equal(await history.count(), 2);
  await checkOrdering(browser, site.origin + '/content-workbench/', errors);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ browser: engine.name(), version: browser.version(), embeddedBytes, invalidFiles: 3,
    reorderFocus: true, heldEnter: 'single move', largeTextFits: true,
    reorderedKeys: 'same version', incompleteWeight: 'blocked', weightFocus: 'precise', narrowCheckJump: true, scoreKeys: ['theme', 'asset', 'duration'],
    exportedRevision: actual.revision, pageErrors: errors.length }));
} finally {
  await browser?.close();
  await site.close();
}
