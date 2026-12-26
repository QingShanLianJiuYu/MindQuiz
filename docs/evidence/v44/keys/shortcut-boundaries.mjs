import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact] = process.argv.slice(2);
assert.ok(artifact, 'Supply the verified five-item build.');
const root = resolve(artifact);
const {startCandidateArtifact} = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const {chromium,webkit} = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const manifest = createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex');
const site = await startCandidateArtifact({root});
const issues = [];
let browser;
try {
  browser = await engine.launch({executablePath});
  const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',locale:'zh-CN'});
  page.setDefaultTimeout(12000);
  const action = name => page.locator('#modal-content [data-action="' + name + '"]');
  const state = () => page.evaluate(() => ({
    question:Number(document.querySelector('[data-quiz-current]')?.textContent),
    pick:Number(document.querySelector('[data-option-index][aria-pressed=true]')?.dataset.optionIndex) + 1,
    dialog:!!document.querySelector('.confirm-dialog'),
  }));
  console.log(JSON.stringify({engine:engine.name(),version:browser.version(),manifest}));
  await page.goto(site.url+'tests/meeting-role');
  await action('start-test').press('Enter');
  await page.keyboard.press('5');
  assert.equal((await state()).pick,5);
  await action('next-question').press('Enter');
  const target = page.locator('[data-option-index="0"]');
  const expected = {question:2,pick:1,dialog:false};
  async function restore() {
    if ((await state()).dialog) await page.keyboard.press('Escape');
    if ((await state()).question === 1) await action('next-question').press('Enter');
    await target.focus();
    await page.keyboard.press('1');
    assert.deepEqual(await state(),expected);
  }
  await page.evaluate(() => {
    window.lastKey = null;
    window.addEventListener('keydown', e => {
      window.lastKey = {key:e.key,code:e.keyCode,composing:e.isComposing,trusted:e.isTrusted,prevented:e.defaultPrevented};
    });
  });
  async function record(label, method, options = {}) {
    const event = await page.evaluate(() => window.lastKey);
    const actual = await state();
    const expectedState = options.dialog ? {...expected,dialog:true} : expected;
    assert.equal(event.trusted,method !== 'synthetic');
    if (options.isComposing) assert.equal(event.composing,true);
    if (options.keyCode) assert.equal(event.code,options.keyCode);
    const ok = event.prevented === !!options.consumed && JSON.stringify(actual) === JSON.stringify(expectedState);
    console.log(JSON.stringify({label,method,event,actual,ok}));
    if (!ok) issues.push(label);
  }
  for (const chord of ['Control+2','Alt+3','Meta+4','Control+5','Control+ArrowLeft','Control+Backspace']) {
    await restore();
    await page.keyboard.press(chord);
    await record(chord,'browser');
  }
  // The current answering screen has no text fields. These isolated fixtures guard host UI.
  for (const [tag,key] of [['input','3'],['textarea','Backspace'],['div','4'],['select','ArrowLeft']]) {
    await restore();
    await page.evaluate(tag => {
      const el = document.createElement(tag);
      if (tag === 'div') el.contentEditable = 'true';
      document.querySelector('.mq-question-body').append(el);
      el.id = 'fixture-edit';
      el.focus();
    },tag);
    assert.ok(await page.locator('#fixture-edit').evaluate(el => el === document.activeElement));
    await page.keyboard.press(key);
    await record(tag + ' ' + key,'temporary-field');
    await page.evaluate(() => document.querySelector('#fixture-edit')?.remove());
  }
  for (const [label,key,options] of [
    ['IME number','4',{isComposing:true}],
    ['IME backward','Backspace',{isComposing:true}],
    ['IME legacy','3',{keyCode:229}],
    ['IME Escape','Escape',{isComposing:true}],
    ['IME dialog Escape','Escape',{isComposing:true,dialog:true}],
    ['consumed number','5',{consumed:true}],
    ['consumed backward','ArrowLeft',{consumed:true}],
    ['consumed Escape','Escape',{consumed:true}],
    ['tab switch','Tab',{ctrlKey:true,shiftKey:true}],
  ]) {
    await restore();
    if (options.dialog) await page.keyboard.press('Escape');
    if (key === 'Tab') await action('close-modal').focus();
    await page.evaluate(({key,opts}) => {
      const e = new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...opts});
      if (opts.consumed) e.preventDefault();
      document.activeElement.dispatchEvent(e);
    },{key,opts:options});
    await record(label,'synthetic',options);
  }
  await restore();
  await page.keyboard.press('ArrowLeft');
  assert.deepEqual(await state(), {question:1,pick:5,dialog:false});
  await action('close-modal').focus();
  await page.keyboard.press('Shift+Tab');
  assert.ok(await action('candidate-draft').evaluate(n => n === document.activeElement));
  await page.keyboard.press('Tab');
  assert.ok(await action('close-modal').evaluate(n => n === document.activeElement));
  await page.keyboard.press('Escape');
  assert.ok((await state()).dialog);
  await page.keyboard.press('Escape');
  assert.deepEqual(await state(), {question:1,pick:5,dialog:false});
  console.log(JSON.stringify({unmodifiedControls:'pass',issues}));
  assert.deepEqual(issues,[]);
} finally { await browser?.close(); await site.close(); }
