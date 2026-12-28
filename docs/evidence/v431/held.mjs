// node held.mjs <five> <source> <fresh-output-dir> [baseline|verify]
// Playwright's second down without up requests a real browser repeat. No DOM
// events are dispatched, app callbacks patched, or storage keys seeded here.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, appendFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source, output, mode = 'baseline', ...extras] = process.argv.slice(2);
assert(artifact && source && output && !extras.length && ['baseline', 'verify'].includes(mode));
const root = resolve(artifact);
const require = createRequire(process.env.QA_BROWSER_DIR ?
  resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const engine = require('playwright')[process.env.MQ_INTERNAL_WEBKIT === '1' ? 'webkit' : 'chromium'];
const executablePath = engine.name() === 'webkit' ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const sha = value => createHash('sha256').update(value).digest('hex');
const manifest = sha(await readFile(resolve(root, 'artifact-manifest.json')));
if (mode === 'baseline') assert.equal(manifest, '29055d4aeeed7e4c66b77f81c337e81c4f2f2e14f56c126da8d440e99ffca5ee');
const { startCandidateArtifact } = await import(pathToFileURL(resolve(source, 'scripts/serve-candidate-artifact.mjs')));
await mkdir(output);
const log = async (event, data) => {
  const line = JSON.stringify({ event, ...data });
  await appendFile(resolve(output, 'record.jsonl'), line + '\n');
  console.log(line);
};
const key = 'mindquiz.p02-r01.history';
const inputs = { fox: 'CDBADBBCAC', dolphin: 'AAAAAACDCB', tie: 'AAAAAAAACB', wolf: 'ADBDABCAAC' };
const action = (tab, name) => tab.locator('[data-action="' + name + '"]');
const raw = tab => tab.evaluate(k => localStorage.getItem(k), key);
const results = tab => tab.locator('#modal-content [data-result-key]').evaluateAll(nodes => nodes.map(n => n.dataset.resultKey));
const site = await startCandidateArtifact({ root });
let browser;
const cases = [], errors = [];
async function answer(tab, type) {
  await tab.goto(site.url + 'tests/spirit-animal');
  await action(tab, 'start-test').press('Enter');
  for (const letter of inputs[type]) {
    await tab.locator('#modal-content [data-option-id$="-' + letter + '"]').press('Enter');
    await action(tab, 'next-question').press('Enter');
  }
  await tab.locator('#modal-content [data-result-key]').first().waitFor();
  assert.deepEqual(await results(tab), type === 'tie' ? ['owl', 'dolphin', 'lion'] : [type]);
  await log('answered', { type, keys: await results(tab) });
}
async function save(tab, expected) {
  let confirmation;
  if (expected === 'wolf') tab.once('dialog', async dialog => {
    confirmation = [dialog.type(), dialog.message()];
    await dialog.accept();
  });
  await action(tab, 'candidate-save').press('Enter');
  await tab.getByRole('button', { name: '已保存摘要', exact: true }).waitFor();
  if (expected === 'wolf') assert.deepEqual(confirmation, ['confirm', '本机只保留这项测试最近一次保存的摘要。用本次结果替换上次摘要吗？']);
  const bytes = await raw(tab);
  assert.deepEqual(JSON.parse(bytes).map(row => [row.testId, row.winners.map(w => w.key)]), [['spirit-animal', [expected]]]);
  await log('saved', { expected, confirmation, bytes: Buffer.byteLength(bytes), sha256: sha(bytes) });
  return bytes;
}
async function watch(tab) {
  await tab.evaluate(historyKey => {
    const trace = [];
    const start = performance.now();
    const emit = (event, props) => trace.push({
      type: event.type, ms: Math.round(performance.now() - start), trusted: event.isTrusted,
      focus: document.hasFocus(), visibility: document.visibilityState, ...props,
    });
    // At window bubble phase the application's key handlers have already run.
    for (const type of ['keydown', 'keyup', 'click']) window.addEventListener(type, e => {
      if (e.target.matches('[data-check-summary], [data-history-practice]')) emit(e, {
        key: e.key, repeat: e.repeat, detail: e.detail, prevented: e.defaultPrevented,
        expanded: e.target.getAttribute('aria-expanded'), label: e.target.textContent,
      });
    });
    window.addEventListener('storage', event => { if (event.key === historyKey) emit(event); });
    document.addEventListener('visibilitychange', e => emit(e));
    for (const type of ['blur', 'focus']) window.addEventListener(type, e => emit(e));
    window.__heldEvents = trace;
  }, key);
}
async function check(tab, name, beforeBytes, writer) {
  const practice = name === 'practice';
  const button = tab.locator(practice ? '[data-history-practice]' : '[data-check-summary]');
  const snapshot = () => button.evaluate(b => {
    const text = document.getElementById(b.getAttribute('aria-controls'));
    return {
      expanded: b.getAttribute('aria-expanded') === 'true', label: b.textContent,
      text: text.textContent, displayed: !!(text.textContent && text.getClientRects().length),
      focused: document.activeElement === b, pageFocused: document.hasFocus(),
    };
  });
  const take = stage => tab.screenshot({ path: resolve(output, name + '-' + stage + '.png') });
  const keys = await results(tab);
  const expectedName = practice ? '除了等回复' : '「狐狸」';
  let bytes = beforeBytes;
  await tab.bringToFront();
  assert.equal(await raw(tab), bytes);
  if (practice) await tab.locator('.mq-history-reader .mq-versions summary').press('Tab');
  else await action(tab, keys.length === 1 ? 'candidate-save' : 'candidate-share').press('Shift+Tab');
  const start = await snapshot();
  assert(start.focused && !start.expanded && !start.text);
  if (!writer) {
    await tab.keyboard.press('Enter');
    const open = await snapshot();
    assert(open.focused && open.expanded && open.displayed && open.text.includes(expectedName));
  }
  const initial = await snapshot();
  // Install once per document. On the second visit, retain only this trial's events.
  if (writer) await tab.evaluate(() => { window.__heldEvents.length = 0; });
  else await watch(tab);
  let first, revoked, replay;
  try {
    await tab.keyboard.down('Enter');
    first = await snapshot();
    assert(first.focused && first.expanded === !!writer);
    if (writer) {
      assert(first.displayed && first.text.includes(expectedName));
      // A second real page explicitly saves a different result during the held
      // interval. This is an arranged interleaving, not an OS timing sample.
      bytes = await save(writer, 'wolf');
      await tab.locator('#mq-local-summary').filter({ hasText: '本机历史已刷新，请重新核对。' }).waitFor();
      revoked = await snapshot();
      assert(!revoked.expanded && !/[狼狐]/.test(revoked.text));
      assert.equal(await raw(tab), bytes);
    } else assert.equal(first.text, '');
    if (!practice) await take('before-repeat');
    await tab.keyboard.down('Enter');
    replay = await snapshot();
  } finally { await tab.keyboard.up('Enter'); }
  const released = await snapshot();
  if (!practice) await take('after-repeat');
  const events = await tab.evaluate(() => window.__heldEvents);
  const downs = events.filter(e => e.type === 'keydown');
  const clicks = events.filter(e => e.type === 'click');
  const repeat = downs.length === 2 && downs[0].repeat === false && downs[1].repeat === true &&
    events.filter(e => e.type === 'keyup').length === 1 && events.every(e => e.trusted);
  const unchanged = await raw(tab) === bytes;
  const reopened = released.expanded && released.displayed && released.text.includes(writer ? '「狼」' : expectedName);
  const verdict = !repeat ? 'repeat-not-observed' : reopened && clicks.length === 2 ? 'reopened'
    : clicks.length === 1 && !released.expanded && released.text === (revoked?.text ?? '') ? 'protected' : 'other';
  await log('held', { name, keys, initial, first, revoked, replay, released, events, verdict, unchanged, sha256: sha(bytes) });
  cases.push({ name, verdict });
  assert(unchanged && released.focused);
  assert.deepEqual(await results(tab), keys);
  assert.deepEqual(replay, released);
  if (writer) assert(events.some(e => e.type === 'storage' && e.trusted));
  // An independent Enter after keyup must still work in either baseline state.
  if (released.expanded) await tab.keyboard.press('Enter');
  assert(!(await snapshot()).expanded);
  await tab.keyboard.press('Enter');
  const opened = await snapshot();
  assert(opened.expanded && opened.displayed && opened.focused && opened.text.includes(writer ? '「狼」' : expectedName));
  await tab.keyboard.press('Enter');
  const closed = await snapshot();
  assert(!closed.expanded && closed.focused && !closed.text);
  assert.equal(await raw(tab), bytes);
  await log('deliberate', { name, opened, closed, unchanged: true });
}
try {
  browser = await engine.launch({ executablePath });
  const viewport = { width: 375, height: 812 };
  await log('setup', { mode, manifest, engine: engine.name(), version: browser.version(), viewport, inputs });
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', serviceWorkers: 'block' });
  context.setDefaultTimeout(6000);
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === site.origin) return route.continue();
    errors.push('external-request-blocked');
    return route.abort();
  });
  context.on('page', tab => tab.on('pageerror', error => errors.push(error.name)));
  const tab = await context.newPage();
  await answer(tab, 'fox');
  assert.equal(await raw(tab), null);
  const fox = await save(tab, 'fox');
  await answer(tab, 'tie');
  await check(tab, 'tie', fox);
  await tab.goto(site.url + '#history-section');
  await action(tab, 'candidate-history').press('Enter');
  await tab.locator('.mq-history-reader').waitFor();
  await check(tab, 'practice', fox);
  await answer(tab, 'dolphin');
  await check(tab, 'single', fox);
  const writer = await context.newPage();
  await answer(writer, 'wolf');
  await check(tab, 'other-page', fox, writer);
  assert.equal(await raw(tab), await raw(writer));
  await log('summary', { cases, errors });
  assert.deepEqual(errors, []);
  if (mode === 'verify') assert(cases.every(item => item.verdict === 'protected'));
} finally {
  await browser?.close();
  await site.close();
}
