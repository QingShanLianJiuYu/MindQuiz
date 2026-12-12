import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [originalSource, originalArtifact, trialDir, engine] = process.argv.slice(2);
const trial = 'spirit-animal-p02-r02-report-v2';
const original = 'spirit-animal-p02-r02-report-v1';
const hash = data => createHash('sha256').update(data).digest('hex');
const artifact = (directory, filename) => readFile(resolve(directory, filename));
const load = async (src, root, expected) => {
  const { startCandidateArtifact } = await import(pathToFileURL(resolve(src, 'scripts/serve-candidate-artifact.mjs')));
  const raw = await artifact(root, 'artifact-manifest.json');
  assert.equal(hash(raw), expected);
  return { start: port => startCandidateArtifact({ root, port }), manifest: JSON.parse(raw), digest: expected };
};
const initial = await load(originalSource, originalArtifact, '571c0f2c29c1208d8ef04b44b2699e52f06c7e8876f38b74eb2534a5e3fc8bdf');
const experiment = await load(resolve(trialDir, 'source'), resolve(trialDir, 'a'), 'e074dedb1649224a3d09b586798a9627681cbec12baf7f9d424446c01ab2a502');
const names = m => m.manifest.files.map(f => f.path);
assert.deepEqual(names(initial), names(experiment));
const changed = names(initial).filter((name, i) => initial.manifest.files[i].sha256 !== experiment.manifest.files[i].sha256);
assert.deepEqual(changed.sort(), ['css/product-candidate.css', 'js/candidate-entry.js', 'js/productArt.js', 'js/productContent.js', 'js/productHistory.js', 'js/productShare.js', 'js/productStorage.js', 'js/productView.js']);
const playwright = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const browser = await playwright[engine].launch({ executablePath: engine === 'webkit' ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE });
let server = await initial.start(0);
const { origin, url } = server;
const port = Number(new URL(origin).port);
const log = details => console.log(JSON.stringify(details));
log({ engine, version: browser.version(), origin, before: initial.digest, trial: experiment.digest, changed });
const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
page.setDefaultTimeout(8000);
const errors = [];
page.on('request', r => { if (r.method() !== 'GET' || new URL(r.url()).origin !== origin) errors.push(r.url()); });
page.on('pageerror', error => errors.push(error.message));
const modal = page.locator('#modal-content');
const action = name => modal.locator('[data-action="' + name + '"]');
const history = () => page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.history'));
const id = 'spirit-animal';
const expected = {
  'A-02-A': '在不打扰它的位置守一会儿，留意它是否有变化',
  'A-03-A': '在人群中穿梭，和不同圈子都聊上几句',
  'A-10-B': '社交狂欢——和朋友聚会、旅行、冒险',
  'A-06-B': '想把有点冷场的气氛聊开',
  'A-07-B': '智囊团——提供创意和解决方案',
};
async function play(vector, key, version, evidence, flags) {
  await page.goto(url + 'tests/' + id);
  await action('start-test').click();
  for (const option of vector) {
    await modal.locator('[data-option-id$="-' + option + '"]').click();
    await action('next-question').click();
  }
  const entry = modal.locator('[data-result-key="' + key + '"]');
  await entry.waitFor();
  assert.equal(await modal.locator('[data-result-key]').count(), 1);
  const rows = entry.locator('.mq-evidence-list li');
  assert.deepEqual(await rows.locator('strong').allTextContents(), evidence.map(k => expected[k]));
  const text = await rows.allInnerTexts();
  assert.deepEqual(text.map(t => t.includes('辅分 +')), flags);
  await modal.locator('.mq-versions > summary').click();
  assert.ok((await modal.locator('.mq-versions').innerText()).includes(version));
  log({ vector, key, version, evidence, text });
}
async function inspect(stage, version, raw) {
  await page.goto(url);
  const record = page.locator('[data-action="candidate-history"]');
  await record.waitFor();
  // Count real scoring invocations without changing their inputs or return values.
  await page.evaluate(async version => {
    const { getCandidateTest } = await import('/js/productContent.js');
    const { TestEngine } = await import('/js/tests.js');
    if (getCandidateTest('spirit-animal').versions.report !== version) throw Error('Unexpected active report');
    const calculate = TestEngine.prototype.calculateResult;
    window.scoreCalls = 0;
    TestEngine.prototype.calculateResult = function (...args) {
      window.scoreCalls++;
      return calculate.apply(this, args);
    };
  }, version);
  await record.click();
  const reader = modal.locator('.mq-history-reader');
  await reader.locator('summary').click();
  assert.equal(await reader.locator('h2').innerText(), JSON.parse(raw)[0].winners[0].name);
  const text = await reader.innerText();
  for (const v of Object.values(JSON.parse(raw)[0].version)) assert.ok(text.includes(v));
  assert.equal(await modal.locator('.mq-report-grid, .mq-evidence-list').count(), 0);
  assert.equal(await history(), raw);
  const calls = await page.evaluate(() => window.scoreCalls);
  assert.equal(calls, 0);
  log({ stage, active: version, stored: hash(raw), scoreCalls: calls, text });
  return text;
}
async function switchTo(candidate) {
  await server.close();
  server = await candidate.start(port);
  assert.equal(server.origin, origin);
}
const message = '本机只保留这项测试最近一次保存的摘要。用本次结果替换上次摘要吗？';
const save = action('candidate-save');
const dialogs = [];
let accept = false;
page.on('dialog', async dialog => {
  dialogs.push({ type: dialog.type(), message: dialog.message(), accept });
  if (accept) await dialog.accept();
  else await dialog.dismiss();
});
async function clickSave(stage, key, decision = null) {
  const before = await history();
  const offset = dialogs.length;
  accept = decision === 'confirm';
  await save.click();
  if (decision !== 'cancel') await modal.locator('.mq-report-tools [role="status"]').filter({ hasText: '已保存结果摘要' }).waitFor();
  const after = await history();
  const received = dialogs.slice(offset);
  assert.deepEqual(received, decision ? [{ type: 'confirm', message, accept }] : []);
  let focusRestored;
  if (decision === 'cancel') {
    assert.equal(after, before);
    assert.ok(await save.isEnabled());
    focusRestored = await save.evaluate(node => document.activeElement === node);
    assert.equal(focusRestored, true);
    assert.equal(await modal.locator('[data-result-key="fox"]').count(), 1);
  } else {
    assert.notEqual(after, before);
    assert.equal(await save.isDisabled(), true);
  }
  const records = JSON.parse(after);
  assert.equal(records.length, 1);
  assert.deepEqual(Object.keys(records[0]).sort(), ['completedAt','testId','testName','version','winners']);
  assert.equal(records[0].testId, id);
  assert.deepEqual(records[0].winners, [{ key, name: key === 'dolphin' ? '海豚' : '狐狸' }]);
  assert.equal(records[0].version.report, decision === 'confirm' ? trial : original);
  log({ stage, received, before: before && hash(before), after: hash(after), records, focusRestored });
  return after;
}
async function clear(stage) {
  await page.goto(url);
  await page.locator('[data-action="candidate-clear-history"]').click();
  assert.equal(await history(), null);
  assert.equal(await page.locator('[data-action="candidate-history"]').count(), 0);
  log({ stage, removed: true });
}

try {
  const dolphin = 'AAAAAACDCB';
  await play(dolphin, 'dolphin', original, ['A-02-A', 'A-03-A'], [false, false]);
  assert.equal(await history(), null);
  const raw = await clickSave('original-first', 'dolphin');
  const baseline = await inspect('original', original, raw);
  await switchTo(experiment);
  assert.equal(await inspect('upgrade-v1', trial, raw), baseline);
  await play(dolphin, 'dolphin', trial, ['A-02-A', 'A-10-B'], [true, false]);
  assert.equal(await history(), raw);
  await play('CDBADBBCAC', 'fox', trial, ['A-06-B', 'A-07-B'], [true, true]);
  assert.equal(await history(), raw);
  assert.equal(await clickSave('cancel', 'dolphin', 'cancel'), raw);
  const newer = await clickSave('confirm', 'fox', 'confirm');
  assert.notEqual(newer, raw);
  const current = await inspect('current-v2', trial, newer);
  await switchTo(initial);
  assert.equal(await inspect('rollback-v2', original, newer), current);
  await play(dolphin, 'dolphin', original, ['A-02-A', 'A-03-A'], [false, false]);
  assert.equal(await history(), newer);
  await clear('rollback-clear');
  assert.equal(dialogs.length, 2);
  assert.deepEqual(errors, []);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  log({ passed: true, sameOrigin: origin, dialogs: dialogs.length, preservedV1: hash(raw), preservedV2: hash(newer) });
} finally {
  await browser.close();
  await server.close();
}
