import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [source, directory, output] = process.argv.slice(2);
assert.ok(source && directory && output, 'Usage: node browser.mjs <beeb059 source> <v32> <output>');
await mkdir(output, { recursive: true });
const { startContentInspector } = await import(pathToFileURL(resolve(source, 'scripts/serve-content-inspector.mjs')));
const browserModules = createRequire(join(resolve(process.env.QA_BROWSER_DIR), 'package.json'))('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? 'webkit' : 'chromium';
const sha = buffer => createHash('sha256').update(buffer).digest('hex');
const basis = JSON.parse(await readFile(new URL('../report-basis/summary.json', import.meta.url)));
const animal = basis.results.find(item => item.id === 'spirit-animal');
assert.equal(animal.vectors, 4 ** 10);
assert.equal(sha(await readFile(join(source, 'js/productContent.js'))), basis.source['productContent.js']);
const solo = animal.results.filter(row => row.sole.minimum === 0).map(row => row.key);
const tied = animal.results.filter(row => row.sole.minimum > 0 && row.tied.minimum === 0).map(row => row.key);
assert.deepEqual(solo, ['wolf', 'eagle', 'bear', 'fox', 'dolphin', 'deer', 'turtle']);
assert.deepEqual(tied, ['leopard', 'butterfly', 'lion', 'snake']);
const vectors = [
  ['CDBADBBCAC', ['fox'], 7, 'fox', 'secondary'],
  ['AABBBCADBC', ['eagle', 'owl', 'deer', 'snake'], 7, 'snake', 'secondary'],
  ['AAACACAAAA', ['owl'], 11, 'owl', 'primary'],
];

async function download(page, name) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  const bytes = await readFile(await file.path());
  await writeFile(join(output, name), bytes);
  await page.locator('#confirm-download').click();
  return bytes;
}

async function author(page) {
  await page.locator('#source').selectOption('spirit-animal');
  await page.locator('#revise').click();
  const original = JSON.parse(await download(page, 'spirit-animal-v1.json'));
  assert.equal(original.revision, 1);
  assert.deepEqual(original.source.versions, animal.versions);
  const expected = structuredClone(original);
  await page.locator('#results').click();
  for (const key of [...solo, ...tied]) {
    const item = expected.results[key];
    item.rationale += '同一次选择可以给几个角色加分。' + (solo.includes(key)
      ? '即使只拿到辅分，' + item.name + '也有可能靠累加排到第一。'
      : '单靠各题的辅分，' + item.name + '也可能与其他角色并列第一。');
    await page.locator('[data-r="' + key + '"]').click();
    await page.locator('[data-path="results.' + key + '.rationale"]').fill(item.rationale);
  }
  await page.locator('#validate').click();
  await page.locator('#feedback').filter({ hasText: '结构校验通过' }).waitFor();
  const bytes = await download(page, 'spirit-animal-v2.json');
  const revised = JSON.parse(bytes);
  assert.notEqual(revised.versions.report, original.versions.report);
  expected.versions.report = revised.versions.report;
  expected.revision = 2;
  assert.deepEqual(revised, expected);
  console.log(JSON.stringify({ engine, solo, tied, unchanged: 'owl', original: original.versions,
    revised: revised.versions, revision: revised.revision, sha256: sha(bytes) }));
  return { revised, bytes };
}

async function answer(page, draft, [letters, winners, score, target, direction], retry) {
  const choices = draft.questions.map((q, i) => q.options.find(item => item.id.endsWith('-' + letters[i])));
  const totals = Object.fromEntries(Object.keys(draft.results).map(key =>
    [key, choices.reduce((sum, item) => sum + (item.scores[key] ?? 0), 0)]));
  assert.deepEqual(Object.keys(totals).filter(key => totals[key] === Math.max(...Object.values(totals))), winners);
  assert.equal(totals[target], score);
  const signals = key => choices.filter(item => item.scores[key] > 0).map(item => ({
    id: item.id, text: item.text, weight: item.scores[key],
    direction: item.scores[key] < Math.max(...Object.values(item.scores)) ? 'secondary' : 'primary',
  })).sort((a, b) => b.weight - a.weight);
  assert.ok(signals(target).every(item => item.direction === direction));
  await page.locator(retry ? '[data-action=restart-test]' : '[data-action=start-test]').click();
  for (const choice of choices) {
    await page.locator('[data-option-id="' + choice.id + '"]').click();
    await page.locator('[data-action=next-question]').press('Enter');
  }
  assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes =>
    nodes.map(node => node.dataset.resultKey)), winners);
  for (const key of winners) {
    const item = page.locator('[data-result-key="' + key + '"]');
    const explanation = winners.length === 1 ? page.locator('.mq-lead') : item.locator('.mq-result-rationale');
    assert.equal(await explanation.textContent(), draft.results[key].rationale);
    const lines = item.locator('.mq-evidence-list li');
    const shown = signals(key).slice(0, 2);
    assert.equal(await lines.count(), shown.length);
    for (const [index, signal] of shown.entries()) {
      assert.equal(await lines.nth(index).locator('strong').textContent(), signal.text);
      assert.equal((await lines.nth(index).textContent()).includes('加辅分'), signal.direction === 'secondary');
    }
  }
  if (winners.length > 1) await page.locator('[data-winner-key="' + target + '"]').click();
  await page.screenshot({ path: join(output, target + '.png') });
  console.log(JSON.stringify({ engine, letters, winners, target, score, contributions: signals(target).map(
    ({ id, weight, direction }) => [id, weight, direction]), checkedLabels: 'all winners', result: 'pass' }));
}

const site = await startContentInspector({ profile: 'v32', directory });
let browser;
try {
  browser = await browserModules[engine].launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 960 }, reducedMotion: 'reduce' });
  context.setDefaultTimeout(8000);
  const errors = [], requests = [];
  context.on('weberror', error => errors.push(error.error().message));
  context.on('request', req => requests.push([req.method(), new URL(req.url())]));
  const editor = await context.newPage();
  await editor.goto(site.url);
  await editor.locator('#open-workbench').click();
  const { revised, bytes } = await author(editor);
  await editor.close();
  const page = await context.newPage();
  await page.goto(site.origin + '/content-workbench/');
  await page.locator('#import-file').setInputFiles(join(output, 'spirit-animal-v2.json'));
  await page.locator('#draft').waitFor();
  assert.deepEqual(await download(page, 'roundtrip.json'), bytes);
  await page.locator('#preview').click();
  for (const [i, vector] of vectors.entries()) await answer(page, revised, vector, i > 0);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  assert.deepEqual(await context.cookies(), []);
  assert.deepEqual(errors, []);
  assert.ok(requests.every(([method,url]) => method === 'GET' && url.origin === site.origin && !url.pathname.startsWith('/api/')));
  console.log(JSON.stringify({ engine, version: browser.version(), storage: 0, api: 0, result: 'pass' }));
} finally {
  await browser?.close();
  await site.close();
}
