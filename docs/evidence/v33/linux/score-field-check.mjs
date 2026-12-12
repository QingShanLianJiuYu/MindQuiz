// Independent regression for legal direction IDs matching other editor fields.
// Run from the repository root with the verified --internal-v32 build path.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { startContentInspector } from '../../../../scripts/serve-content-inspector.mjs';
import { fromTest, versionDraft } from '../../../../scripts/content-workbench/contract.js';
import { getCandidateTest } from '../../../../js/productContent.js';

const { chromium, webkit } = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const browserType = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const [directory] = process.argv.slice(2);
const hash = async file => createHash('sha256').update(await readFile(file)).digest('hex');
const site = await startContentInspector({ profile: 'v32', directory });
let browser;
try {
  browser = await browserType.launch();
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const sample = fromTest(getCandidateTest('communication-style'), 'field-name-sample');
  const labels = { direct: 'theme', amiable: 'duration', analytical: 'asset', expressive: 'name' };
  for (const object of [sample.results, ...sample.questions.flatMap(q => q.options.map(o => o.scores))]) {
    for (const [key, replacement] of Object.entries(labels)) {
      if (Object.hasOwn(object, key)) {
        object[replacement] = object[key];
        delete object[key];
      }
    }
  }
  const draft = await versionDraft(sample);
  await page.goto(site.origin + '/content-workbench/');
  await page.locator('#import-file').setInputFiles({
    name: 'sample.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(draft)),
  });
  await page.locator('#questions').waitFor();
  const focus = await page.evaluate(() => document.activeElement.id || document.activeElement.tagName);
  await page.locator('#questions').click();
  const weight = key => page.locator('[data-path="questions.0.options.0.scores.' + key + '"]');
  for (const [key, value] of Object.entries({ theme: '5', duration: '', asset: '2', name: '1' })) {
    await weight(key).fill(value);
  }
  await page.locator('#validate').click();
  await page.locator('#feedback').filter({ hasText: /结构校验通过|结构错误/ }).waitFor();
  const feedback = await page.locator('#feedback').innerText();
  assert.deepEqual(errors, []);
  assert.equal(focus, 'title');
  assert.match(feedback, /结构校验通过/);
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  const saved = JSON.parse(await readFile(await file.path(), 'utf8'));
  const scores = saved.questions[0].options[0].scores;
  assert.deepEqual(scores, { theme: 5, asset: 2, name: 1 });
  assert.equal(saved.theme, draft.theme);
  assert.equal(saved.duration, draft.duration);
  assert.equal(saved.name, draft.name);
  assert.deepEqual(saved.results, draft.results);
  assert.equal(saved.versions.content, draft.versions.content);
  assert.equal(saved.versions.report, draft.versions.report);
  assert.notEqual(saved.versions.scoring, draft.versions.scoring);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({
    engine: browserType.name(), version: browser.version(), focus, errors, scores,
    editor_sha256: await hash('scripts/content-workbench/editor.js'),
    manifest_sha256: await hash(resolve(directory, 'internal-manifest.json')),
  }));
} finally {
  await browser?.close();
  await site.close();
}
