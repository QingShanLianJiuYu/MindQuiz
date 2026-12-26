import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [oldSource, oldBuild, nextSource, nextBuild, directory, engine] = process.argv.slice(2);
const pw = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const browser = await pw[engine].launch({ executablePath: process.env['MQ_' + engine.toUpperCase() + '_EXECUTABLE'] });
const sum = bytes => createHash('sha256').update(bytes).digest('hex');
const log = data => console.log(JSON.stringify(data));
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'zh-CN', reducedMotion: 'reduce' });
page.setDefaultTimeout(9000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('response', r => { if (!r.ok()) errors.push([r.status(), new URL(r.url()).pathname]); });
let site;
async function swap(source, root) {
  const { startCandidateArtifact } = await import(pathToFileURL(resolve(source, 'scripts/serve-candidate-artifact.mjs')));
  const origin = site?.origin;
  if (site) await site.close();
  site = await startCandidateArtifact({ root, port: origin ? Number(new URL(origin).port) : 0 });
  if (origin) assert.equal(site.origin, origin);
  log({ engine, version: browser.version(), digest: sum(await readFile(resolve(root, 'artifact-manifest.json'))), sameOrigin: !!origin });
}
const a = key => page.locator('#modal-content [data-action="' + key + '"]');
const press = key => a(key).press('Enter');
const intro = () => page.goto(site.url + 'tests/happiness-source');
const read = key => page.evaluate(k => localStorage.getItem('mindquiz.p02-r01.' + k), key);
const history = () => read('history');
const draft = () => read('draft.happiness-source');
const select = n => page.locator('[data-option-index="' + (Number(n) - 1) + '"]').press('Enter');
const finish = async answers => {
  for (const n of answers) { await select(n); await press('next-question'); }
  await page.locator('[data-result-key]').first().waitFor();
};
const picture = async name => {
  const file = engine + '-' + name + '.png';
  const bytes = await page.screenshot({ path: resolve(directory, file), animations: 'disabled' });
  log({ file, sha256: sum(bytes) });
};
async function save() {
  await press('candidate-save');
  await page.getByRole('button', { name: '已保存摘要' }).waitFor();
  return history();
}
async function checkSummary(bytes, actions) {
  await page.goto(site.url);
  await page.locator('[data-action=candidate-history][data-record-id=happiness-source]').press('Enter');
  const reader = page.locator('.mq-history-reader');
  await reader.waitFor();
  const buttons = reader.locator('[data-history-practice]');
  assert.equal(await buttons.count(), actions);
  if (actions) {
    await buttons.nth(0).press('Enter');
    assert.match(await reader.innerText(), /问候一个你想联系的人/);
    await buttons.nth(1).press('Enter');
    assert.match(await reader.innerText(), /慢慢喝杯水/);
  }
  assert.equal(await reader.locator('[data-result-key],.mq-breakdown').count(), 0);
  assert.equal(await history(), bytes);
  await picture(JSON.parse(bytes)[0].version.report.slice(-2) + '-history-' + actions);
}
try {
  await mkdir(directory, { recursive: true });
  await swap(oldSource, oldBuild);
  await intro();
  await press('start-test');
  await finish('344134');
  const stored = await save();
  assert.equal(JSON.parse(stored)[0].version.report, 'happiness-source-p02-r02-report-v3');
  await intro();
  await press('start-test');
  await select('3');
  await press('next-question');
  await select('4');
  await a('candidate-draft').check();
  await page.locator('[data-candidate-draft-status]').filter({ hasText: '本机已保存进度' }).waitFor();
  const partial = await draft();
  assert.equal(Object.keys(JSON.parse(partial).choices).length, 2);
  await swap(nextSource, nextBuild);
  await checkSummary(stored, 2);
  await intro();
  assert.equal(await draft(), partial);
  await press('resume-test');
  assert.equal(await page.locator('[data-quiz-current]').innerText(), '2');
  assert.equal(await page.locator('[data-option-index="3"]').getAttribute('aria-pressed'), 'true');
  await press('next-question');
  await finish('4134');
  assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes => nodes.map(n => n.dataset.resultKey)), ['relational','serenity']);
  assert.match(await page.locator('[data-result-key=relational]').innerText(), /回忆题只/);
  assert.equal(await page.locator('[data-result-key=serenity] .mq-preference-note').count(), 0);
  await page.waitForFunction(() => !localStorage.getItem('mindquiz.p02-r01.draft.happiness-source'));
  assert.equal(await history(), stored);
  const prompts = [];
  for (const replace of [false, true]) {
    page.once('dialog', d => { prompts.push(d.message()); return replace ? d.accept() : d.dismiss(); });
    if (!replace) {
      await press('candidate-save');
      assert.equal(await history(), stored);
    } else await save();
  }
  const fresh = await history();
  assert.equal(prompts.length, 2);
  assert.equal(JSON.parse(fresh)[0].version.report, 'happiness-source-p02-r02-report-v4');
  assert.deepEqual(JSON.parse(fresh)[0].winners, JSON.parse(stored)[0].winners);
  await swap(oldSource, oldBuild);
  await checkSummary(fresh, 0);
  await swap(nextSource, nextBuild);
  await checkSummary(fresh, 2);
  assert.deepEqual(errors, []);
  log({ prompts, storedDraftChoices: 2, afterFinish: await draft(), oldHistoryPreserved: true,
    replacementConfirmed: true, rollbackPractices: 0, restoredPractices: 2, errors, result: 'pass' });
} finally {
  await browser.close();
  if (site) await site.close();
}
