import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startContentInspector } from '../../scripts/serve-content-inspector.mjs';

const [directory, ...extra] = process.argv.slice(2);
assert.ok(directory && !extra.length, 'Usage: node tests/ci/workbench-source-browser.mjs <C artifact>');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const file = fileURLToPath(new URL('../../docs/evidence/v33/report-trial/spirit-animal-v2.json', import.meta.url));
const sha = data => createHash('sha256').update(data).digest('hex');
const raw = await readFile(file);
assert.equal(sha(raw), '18a6b1c603d38b6ca218db8a32a5692390086846947829eac4f3fc5c1da82a0e');
const original = JSON.parse(raw);
assert.equal(original.source.versions.report, 'spirit-animal-p02-r02-report-v1');
const expected = structuredClone(original);
expected.revision++;
expected.source.versions.report = 'spirit-animal-p02-r02-report-v2';
// Independently computed from sorted UTF-8 JSON of the content fields with source.versions.report v2.
expected.versions.content = 'spirit-animal-workbench-content-92c68bee251ad07fa7b5c9c6fecea2d954842c43f75247c8b88b407db2e786e9';

const site = await startContentInspector({ profile: 'v32', directory });
async function delayedEditor(page) {
  const url = site.origin + '/content-workbench/editor.js';
  const desk = page.locator('main.desk');
  const loading = page.locator('#loading');
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route(url, async route => {
    await pending;
    await route.continue();
  }, { times: 1 });
  try {
    await Promise.all([page.waitForRequest(url), page.locator('#open-workbench').click({ noWaitAfter: true })]);
    await loading.waitFor();
    assert.match(await loading.innerText(), /正在加载/);
    await desk.waitFor({ state: 'attached' });
    assert.ok(await desk.isHidden());
    assert.ok(await page.locator('#import-file').isHidden());
  } finally {
    release();
  }
  await desk.waitFor();
  assert.ok(await loading.isHidden());
  assert.ok(await page.locator('#import-file').isVisible());
}

const choose = async (page, input, files) => {
  await page.locator('main.desk').waitFor();
  if (input === '#upgrade-file' && await page.locator(input).isHidden()) {
    await page.locator('summary').filter({ hasText: '迁移旧版角色草稿' }).click();
  }
  await page.locator(input).setInputFiles(files);
  await page.locator('#editor:not([inert])').waitFor();
};
const json = draft => ({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(draft)) });
const history = page => page.locator('#history option').allTextContents();
const status = page => page.locator('#status').innerText();
const feedback = page => page.locator('#feedback.error').innerText();

async function download(page) {
  const [item] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  const buffer = await readFile(await item.path());
  assert.match(await status(page), /已请求导出/);
  await page.locator('#confirm-download').click();
  return { name: item.suggestedFilename(), mimeType: 'application/json', buffer };
}

async function preview(page) {
  await page.locator('#preview').click();
  await page.locator('[data-action=start-test]').click();
  for (const [index, letter] of [...'CDBADBBCAC'].entries()) {
    const id = 'A-' + String(index + 1).padStart(2, '0') + '-' + letter;
    await page.locator('[data-option-id="' + id + '"]').click();
    await page.locator('[data-action=next-question]').click();
  }
  await page.locator('[data-result-key=fox]').waitFor();
  assert.equal(await page.locator('[data-result-key]').count(), 1);
  assert.equal(await page.locator('.mq-lead').textContent(), original.results.fox.rationale);
  assert.deepEqual(await page.locator('.mq-evidence-list li').evaluateAll(nodes =>
    nodes.map(node => node.dataset.optionId)), ['A-06-B', 'A-07-B']);
  assert.equal(await page.locator('[data-action=candidate-share],[data-action=candidate-save]').count(), 0);
  await page.locator('[data-action=close-modal]').first().click();
}

let browser;
try {
  browser = await engine.launch({ executablePath });
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  context.setDefaultTimeout(7000);
  const errors = [], dialogs = [], rejected = {};
  let approve = false;
  context.on('weberror', event => errors.push(event.error().message));
  context.on('dialog', async dialog => {
    dialogs.push([dialog.type(), dialog.message()]);
    if (approve) await dialog.accept();
    else await dialog.dismiss();
  });
  const page = await context.newPage();
  await page.goto(site.url);
  await delayedEditor(page);
  await choose(page, '#import-file', file);
  rejected.ordinary = await feedback(page);
  assert.match(rejected.ordinary, /来源/);
  assert.equal(await page.locator('#upgrade-file').count(), 1);
  // The three invalid source versions carry matching content hashes. Reject
  // them even when all three draft checksums are self-consistent.
  const malformed = {
    summary: draft => { draft.summary += '未核实的改动'; },
    score: draft => { draft.questions[0].options[0].scores.owl = 1; },
    report: draft => { draft.results.fox.rationale += '改动'; },
    digest: draft => { draft.versions.content = expected.versions.content; },
    overflow: draft => { draft.revision = Number.MAX_SAFE_INTEGER; },
    unknown: draft => {
      draft.source.versions.report = 'spirit-animal-p02-r02-report-v9';
      draft.versions.content = 'spirit-animal-workbench-content-9ca3590cfcd892ccf235123528f92074c2f309db960deefb84d82fa8e513f276';
    },
    changedScoring: draft => {
      draft.source.versions.scoring = 'p02-r01-weighted-highest-ties-v2';
      draft.versions.content = 'spirit-animal-workbench-content-7427cc5242311b8e3f11363c8ace9e1ae2f7856dc642716ed0ccf2cba75aa99b';
    },
    changedContent: draft => {
      draft.source.versions.content = 'spirit-animal-p02-r01-content-v2';
      draft.versions.content = 'spirit-animal-workbench-content-560967f7edf021ce1e7a84af47c4aa700df7813d74ddfbe264018426a8e5cd21';
    },
  };
  for (const [label, change] of Object.entries(malformed)) {
    const draft = structuredClone(original);
    change(draft);
    await choose(page, '#upgrade-file', json(draft));
    rejected[label] = await feedback(page);
    const expectedError = ['unknown', 'changedScoring', 'changedContent'].includes(label)
      ? /仅支持.*报告 v1/ : label === 'overflow' ? /版本|revision/ : /摘要不一致/;
    assert.match(rejected[label], expectedError, label);
    assert.deepEqual(dialogs, [], label);
    assert.ok(await page.locator('#welcome').isVisible());
  }

  await choose(page, '#upgrade-file', file);
  assert.deepEqual(dialogs.map(([type]) => type), ['confirm']);
  assert.match(dialogs[0][1], /spirit-animal.*v2.*v3/);
  assert.ok(await page.locator('#welcome').isVisible());
  assert.ok(await page.locator('#draft').isHidden());
  assert.deepEqual(await history(page), []);
  approve = true;
  await choose(page, '#upgrade-file', file);
  approve = false;
  assert.deepEqual(dialogs, [dialogs[0], dialogs[0]]);
  assert.match(await page.locator('#feedback').innerText(), /旧稿 v2 迁移为 v3.*另行导出/);
  assert.match(await status(page), /草稿 v3.*尚未导出/);
  const upgraded = await download(page);
  assert.deepEqual(JSON.parse(upgraded.buffer), expected);

  await page.reload();
  assert.ok(await page.locator('#draft').isHidden());
  await choose(page, '#upgrade-file', upgraded);
  rejected.current = await feedback(page);
  assert.match(rejected.current, /普通导入/);
  assert.ok(await page.locator('#draft').isHidden());
  await choose(page, '#import-file', upgraded);
  assert.match(await status(page), /草稿 v3.*文件已核对/);
  assert.deepEqual((await download(page)).buffer, upgraded.buffer);
  await preview(page);

  const summary = page.locator('[data-path=summary]');
  const pending = '这次修改仍在编辑中。';
  await summary.fill(pending);
  const before = await history(page);
  await choose(page, '#upgrade-file', file);
  rejected.sameId = await feedback(page);
  assert.match(rejected.sameId, /标签/);
  assert.equal(await summary.inputValue(), pending);
  assert.match(await status(page), /未保存修改/);
  assert.deepEqual(await history(page), before);
  assert.equal(dialogs.length, 2);
  assert.deepEqual(errors, []);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  console.log(JSON.stringify({ engine: engine.name(), version: browser.version(), delayedEditor: true, rejected, confirm: dialogs[0][1],
    revision: expected.revision, versions: expected.versions, sha256: sha(upgraded.buffer), preview: 'CDBADBBCAC → fox' }));
} finally {
  await browser?.close();
  await site.close();
}
