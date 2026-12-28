import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source] = process.argv.slice(2);
assert.ok(artifact, 'Provide a standalone candidate directory and optionally its source checkout.');
const root = resolve(artifact);
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const manifest = await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json'));
const scripts = source ? pathToFileURL(resolve(source, 'scripts') + '/') : new URL('../../scripts/', import.meta.url);
const server = internal
  ? await (await import(new URL('serve-internal-candidate.mjs', scripts))).startInternalCandidate(root, { profile: 'v32' })
  : await (await import(new URL('serve-candidate-artifact.mjs', scripts))).startCandidateArtifact({ root });
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const browser = await engine.launch({ executablePath });
const id = 'spirit-animal';
const fox = 'CDBADBBCAC';
const control = (page, action) => page.locator('#modal-content [data-action="' + action + '"]');
const draft = page => control(page, 'candidate-draft');
const select = (page, letter) => page.locator('[data-option-id$="-' + letter + '"]').press('Enter');
const press = (page, action) => control(page, action).press('Enter');
const intro = (page, test = id) => page.goto(server.origin + '/candidate/tests/' + test);

// Only the application writes drafts. Compare its exact bytes without logging answers.
const read = (page, test = id) => page.evaluate(key => localStorage.getItem(key), 'mindquiz.p02-r01.draft.' + test);
const saved = page => page.locator('[data-candidate-draft-status]').filter({ hasText: '本机已保存进度' }).waitFor();
async function checkProgress(page, question, answered, selected = null) {
  assert.equal(await page.locator('[data-quiz-current]').innerText(), String(question));
  assert.equal(await page.locator('[data-quiz-answered]').innerText(), String(answered));
  const picked = page.locator('[data-option-id][aria-pressed=true]');
  if (selected) assert.ok((await picked.getAttribute('data-option-id')).endsWith('-' + selected));
  else assert.equal(await picked.count(), 0);
}

async function prepare(page, count, retain = true, test = id) {
  await intro(page, test);
  await press(page, 'start-test');
  for (let i = 0; i < count; i++) {
    if (i) await press(page, 'next-question');
    await select(page, fox[i]);
  }
  if (retain) {
    await draft(page).check();
    await saved(page);
  }
  const raw = await read(page, test);
  assert.equal(Boolean(raw), retain);
  return raw;
}

async function refusedClear(first, writer, scenario) {
  const previous = await prepare(first, 2);
  await first.evaluate(key => {
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function (name) {
      if (this !== localStorage || name !== key) return remove.call(this, name);
      Storage.prototype.removeItem = remove;
      throw new DOMException('One refused removal', 'SecurityError');
    };
  }, 'mindquiz.p02-r01.draft.' + id);
  await draft(first).press('Space');
  const receipt = first.locator('[data-candidate-draft-status]');
  await receipt.filter({ hasText: /未允许清除|未能清除/ }).waitFor();
  assert.equal(await draft(first).isChecked(), false);
  assert.equal(await read(first), previous);
  await press(first, 'next-question');
  await select(first, fox[2]);
  assert.equal(await read(first), previous, 'Declining storage stops automatic writes');
  const retry = control(first, 'retry-draft-clear');
  assert.equal(await retry.count(), 1);
  await intro(writer);
  await press(writer,'resume-test');
  const key = 'mindquiz.p02-r01.draft.' + id;
  assert.equal(await writer.locator('[data-candidate-draft-status]').count(),0);
  await writer.evaluate(key => {
    const locks=navigator.locks, original=locks.request.bind(locks);
    const gate=new Promise(done=>{window.releaseWriter=done;});
    locks.request = (name, options, callback) => {
      if (name!==key) return original(name, options, callback);
      delete locks.request;
      return original(name,options,async lock=>{
        if (!lock) throw new Error('Writer did not get the native lock');
        const result=await callback(lock);
        window.pausedAfterApplicationCallback=true;
        await gate;
        return result;
      });
    };
  },key);
  await select(writer,'A');
  await writer.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).choices['A-02']==='A-02-A',key);
  const replacement=await read(writer);
  assert.notEqual(replacement,previous);
  await writer.waitForFunction(()=>window.pausedAfterApplicationCallback===true);
  const held=()=>writer.evaluate(async key=>(await navigator.locks.query()).held.filter(x=>x.name===key).length,key);
  const info=async stage=>{
    const observation={stage,held:await held(),retry:await retry.count(),checked:await draft(first).isChecked(),
      focused:await receipt.evaluate(el=>el===document.activeElement),
      firstStatus:await receipt.innerText(),
      firstMatches:(await read(first))===replacement,writerMatches:(await read(writer))===replacement,
      writerReceipt:await writer.locator('[data-candidate-draft-status]').allTextContents()};
    console.log(JSON.stringify(observation));
    assert.equal(observation.firstMatches,true);
    assert.equal(observation.writerMatches,true);
    assert.equal(observation.checked,false);
    return observation;
  };
  assert.equal(await held(),1);
  await first.bringToFront();
  await info('storage-changed-lock-held');
  if (scenario==='interleaved') {
    await retry.press('Enter');
    let failure;
    try {
      await receipt.filter({hasText:/其他页面/}).waitFor();
    } catch (err) { failure=err; }
    assert.equal(failure?.name,'TimeoutError');
    assert.match(failure.message,/4000ms/);
    console.log(JSON.stringify({attempt:'original assertion',failure:failure.name,timeout:4000}));
    const busy=await info('first-retry-under-lock');
    assert.equal(busy.retry,1);
    assert.match(busy.firstStatus,/正忙.*稍后重试/);
    assert.equal(busy.focused,true);
    assert.equal(busy.held,1);
  }
  assert.equal(await writer.locator('.mq-draft').getAttribute('aria-busy'),'true');
  await writer.evaluate(()=>window.releaseWriter());
  await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  assert.equal(await draft(writer).isChecked(),true);
  const released=await info('writer-confirmed');
  assert.equal(released.held,0);
  assert.equal(released.retry,1);
  await first.bringToFront();
  await retry.press('Enter');
  await receipt.filter({hasText:/其他页面/}).waitFor();
  const changed=await info('explicit-retry-after-release');
  assert.equal(changed.retry,0);
  assert.equal(changed.focused,true);
  await press(first,'next-question');
  assert.equal(await read(first),replacement);
  await intro(first);
  await press(first,'resume-test');
  await checkProgress(first,2,2,'A');
  assert.equal(await read(first),replacement);
  assert.equal(await read(writer),replacement);
  console.log(JSON.stringify({scenario,restoredAt:2,answers:2,matchingBytes:true,passed:true}));
}
try {
  console.log(JSON.stringify({engine:engine.name(),version:browser.version(),manifest:createHash('sha256').update(manifest).digest('hex')}));
  for (const scenario of ['interleaved','wait-for-writer']) {
    const context=await browser.newContext({viewport:{width:375,height:812}});
    context.setDefaultTimeout(4000);
    try {
      const first=await context.newPage(),writer=await context.newPage();
      await refusedClear(first,writer,scenario);
    } finally {await context.close();}
  }
} finally {await browser.close();await server.close();}
