import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [originalSource, originalArtifact, trialDir, engine] = process.argv.slice(2);
const hash = data => createHash('sha256').update(data).digest('hex');
const artifact = (directory, filename) => readFile(resolve(directory, filename));
const load = async (src, root, expected) => {
  const { startCandidateArtifact } = await import(pathToFileURL(resolve(src, 'scripts/serve-candidate-artifact.mjs')));
  const raw = await artifact(root, 'artifact-manifest.json');
  assert.equal(hash(raw), expected);
  return { start: port => startCandidateArtifact({ root, port }), manifest: JSON.parse(raw), digest: expected };
};
const initial = await load(originalSource, originalArtifact, '571c0f2c29c1208d8ef04b44b2699e52f06c7e8876f38b74eb2534a5e3fc8bdf');
const experiment = await load(resolve(trialDir, 'source'), resolve(trialDir, 'trial'), '476b48c31cc352808f4daca215aa8e94e54e637b4e7af61011c765cf4e0947d1');
const names = m => m.manifest.files.map(f => f.path);
assert.deepEqual(names(initial), names(experiment));
const changed = names(initial).filter((name, i) => initial.manifest.files[i].sha256 !== experiment.manifest.files[i].sha256);
assert.deepEqual(changed.sort(), ['js/candidate-entry.js', 'js/productStorage.js']);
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
const message = '本机只保留这项测试最近一次保存的摘要。用本次结果替换上次摘要吗？';
const save = action('candidate-save');
const dialogs = [];
let accept = false;
page.on('dialog', async dialog => {
  dialogs.push({ type: dialog.type(), message: dialog.message(), accept });
  if (accept) await dialog.accept();
  else await dialog.dismiss();
});
async function switchTo(candidate) {
  await server.close();
  server = await candidate.start(port);
  assert.equal(server.origin, origin);
}
async function answer(key) {
  const vector = key === 'dolphin' ? 'AAAAAACDCB' : 'CDBADBBCAC';
  await page.goto(url + 'tests/' + id);
  await action('start-test').click();
  for (const option of vector) {
    await modal.locator('[data-option-id$="-' + option + '"]').click();
    await action('next-question').click();
  }
  await modal.locator('[data-result-key="' + key + '"]').waitFor();
  assert.equal(await modal.locator('[data-result-key]').count(), 1);
}
async function clickSave(stage, key, decision = null) {
  const before = await history();
  const offset = dialogs.length;
  accept = decision === 'confirm';
  await save.click();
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
  assert.equal(records[0].version.report, 'spirit-animal-p02-r02-report-v1');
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
  await answer('dolphin');
  assert.equal(await history(), null);
  await clickSave('original-first', 'dolphin');
  await answer('fox');
  await clickSave('original-replace', 'fox');
  await clear('reset-before-trial');
  await switchTo(experiment);
  await answer('dolphin');
  assert.equal(await history(), null);
  const old = await clickSave('trial-first', 'dolphin');
  await answer('fox');
  assert.equal(await history(), old);
  assert.equal(await clickSave('trial-cancel', 'dolphin', 'cancel'), old);
  const replacement = await clickSave('trial-confirm', 'fox', 'confirm');
  await switchTo(initial);
  await page.goto(url);
  const record = page.locator('[data-action="candidate-history"]');
  await record.click();
  const reader = modal.locator('.mq-history-reader');
  await reader.locator('summary').click();
  assert.equal(await reader.locator('h2').innerText(), '狐狸');
  assert.equal(await history(), replacement);
  const text = await reader.innerText();
  for (const v of Object.values(JSON.parse(replacement)[0].version)) assert.ok(text.includes(v));
  log({ stage: 'rollback', text, digest: hash(replacement) });
  await clear('rollback-clear');
  assert.equal(dialogs.length, 2);
  assert.deepEqual(errors, []);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  log({ passed: true, sameOrigin: origin, dialogs: dialogs.length });
} finally {
  await browser.close();
  await server.close();
}
