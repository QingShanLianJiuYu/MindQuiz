import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, output] = process.argv.slice(2);
assert.ok(artifact, 'Supply the verified five-item build.');
const root = resolve(artifact);
const { startCandidateArtifact } = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const manifest = createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex');
const site = await startCandidateArtifact({ root });
let browser;
const draftKey = 'mindquiz.p02-r01.draft.meeting-role';
const button = (p, action) => p.locator('#modal-content [data-action="' + action + '"]');
const open = (p, action) => p.goto(site.url + 'tests/meeting-role').then(() => button(p, action).press('Enter'));
const ready = p => p.locator('.mq-draft:not([aria-busy=true])').waitFor();
const picked = p => p.locator('[data-option-index][aria-pressed=true]').evaluateAll(ns => ns.map(n => Number(n.dataset.optionIndex) + 1));
const rawDraft = p => p.evaluate(key => localStorage.getItem(key), draftKey);
const selected = raw => JSON.parse(raw).choices['T-01'];
async function shot(p, name) {
  if (output) await p.screenshot({ path:resolve(output,engine.name() + '-' + name + '.png') });
}
const issues = [];
const check = (ok, msg) => { if (!ok) issues.push(msg); };
try {
  if (output) await mkdir(output, { recursive:true });
  browser = await engine.launch({executablePath});
  const context = await browser.newContext({viewport:{width:390,height:920},reducedMotion:'reduce',locale:'zh-CN'});
  console.log(JSON.stringify({engine:engine.name(),version:browser.version(),manifest}));
  const [first,second] = await Promise.all([context.newPage(),context.newPage()]);
  context.setDefaultTimeout(15000);
  await open(first,'start-test');
  await first.keyboard.press('1');
  await button(first,'candidate-draft').press('Space');
  await ready(first);
  const saved = await rawDraft(first);
  assert.equal(selected(saved),'T-01-A');
  await open(second,'resume-test');
  assert.deepEqual(await picked(second),[1]);
  await first.bringToFront();
  await first.locator('[data-option-index="0"]').focus();
  await first.evaluate(() => {
    window.observed = [];
    window.addEventListener('keydown', e => {
      if (e.code === 'Digit5') window.observed.push({key:e.key,ctrl:e.ctrlKey,trusted:e.isTrusted,prevented:e.defaultPrevented});
    });
  });
  await shot(first,'initial');
  await first.keyboard.press('Control+5');
  await ready(first);
  const observed = await first.evaluate(() => window.observed);
  const after = await rawDraft(first);
  const visible = await picked(first);
  await shot(first,'after-shortcut');
  assert.equal(observed.length,1, 'The driver did not deliver this shortcut to the page.');
  check(!observed[0].prevented,'page consumed Ctrl+5');
  check(visible.join() === '1','shortcut replaced the first visible answer');
  check(after === saved,'shortcut rewrote the saved draft');
  await second.bringToFront();
  await second.keyboard.press('2');
  await ready(second);
  const retained = await button(second,'candidate-draft').isChecked();
  const loaded = await rawDraft(second);
  const conflict = !!(await second.locator('[data-candidate-draft-status]').filter({hasText:'停止保存'}).count());
  assert.deepEqual(await picked(second),[2]);
  await shot(second,'after-intended-answer');
  check(retained && !conflict,'a shortcut triggered an unintended draft conflict');
  check(selected(loaded) === 'T-01-B','the second page could not save its deliberate edit');
  await second.reload();
  await button(second,'resume-test').press('Enter');
  const resumed = await picked(second);
  check(resumed.join() === '2','reopening did not restore the deliberate edit');
  await shot(second,'resumed');
  console.log(JSON.stringify({observed,visible,draftChanged:after !== saved,secondPage:{retained,conflict},resumed,issues}));
  assert.deepEqual(issues,[]);
} finally { await browser?.close(); await site.close(); }
