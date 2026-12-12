import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [trialDir, engine] = process.argv.slice(2);
const root = resolve(trialDir, 'trial');
const { startCandidateArtifact } = await import(pathToFileURL(resolve(trialDir, 'source/scripts/serve-candidate-artifact.mjs')));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = sha(await readFile(resolve(root, 'artifact-manifest.json')));
const server = await startCandidateArtifact({ root });
const playwright = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const browser = await playwright[engine].launch({ executablePath: engine === 'webkit' ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE });
const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
context.setDefaultTimeout(8000);
const page = await context.newPage();
const other = await context.newPage();
const log = data => console.log(JSON.stringify(data));
log({ engine, version: browser.version(), digest, origin: server.origin });
const key = 'mindquiz.p02-r01.history';
const stored = tab => tab.evaluate(k => localStorage.getItem(k), key);
const action = name => page.locator('#modal-content [data-action="' + name + '"]');
const save = action('candidate-save');
const read = other.locator('[data-action="candidate-history"]');
const clear = other.locator('[data-action="candidate-clear-history"]');
async function answer(vector, result) {
  await page.goto(server.url + 'tests/spirit-animal');
  await action('start-test').click();
  for (const letter of vector) {
    await page.locator('#modal-content [data-option-id$="-' + letter + '"]').click();
    await action('next-question').click();
  }
  await page.locator('[data-result-key="' + result + '"]').waitFor();
}
async function clearFromSecond() {
  await clear.click({ timeout: 2500 });
  assert.equal(await read.count(), 0);
  assert.equal(await stored(other), null);
  return { removed: true };
}
try {
  await answer('AAAAAACDCB', 'dolphin');
  await save.click();
  const old = await stored(page);
  assert.equal(JSON.parse(old)[0].winners[0].key, 'dolphin');
  await answer('CDBADBBCAC', 'fox');
  await other.goto(server.url);
  await read.waitFor();
  assert.equal(await stored(other), old);
  assert.equal(new URL(page.url()).origin, new URL(other.url()).origin);
  log({ event: 'same-origin', original: sha(old), secondTab: await read.innerText() });
  const wait = page.waitForEvent('dialog');
  const saving = save.click({ timeout: 15000 });
  const dialog = await wait;
  assert.equal(dialog.type(), 'confirm');
  log({ event: 'first-dialog-open', message: dialog.message() });
  const clearing = clearFromSecond().catch(e => ({ failure: e.message }));
  let timer;
  const timeout = new Promise(resolve => { timer = setTimeout(() => resolve({ timeout: true }), 3500); });
  const state = await Promise.race([clearing, timeout]);
  clearTimeout(timer);
  log({ event: 'before-first-accept', ...state });
  await dialog.accept();
  await saving;
  const after = await clearing;
  if (!state.removed) {
    log({ event: 'unconfirmed-concurrency', after });
    process.exitCode = 2;
  } else {
    await page.locator('.mq-report-tools [role="status"]').waitFor();
    const first = await stored(page);
    const second = await stored(other);
    const notice = await page.locator('.mq-report-tools [role="status"]').allInnerTexts();
    const enabled = await save.isEnabled();
    log({ event: 'after-first-accept', first: JSON.parse(first), second: JSON.parse(second), enabled, notice });
    assert.equal(first, null, 'Previous consent cannot recreate a cleared summary');
    assert.equal(second, null);
    assert.ok(enabled);
    assert.match(notice.join(''), /变化/);
    await save.click();
    const saved = JSON.parse(await stored(page));
    assert.equal(saved.length, 1);
    assert.equal(saved[0].winners[0].key, 'fox');
    log({ event: 'fresh-explicit-click', saved });
  }
} finally {
  await browser.close();
  await server.close();
}
