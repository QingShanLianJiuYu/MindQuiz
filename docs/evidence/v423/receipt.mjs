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
const scripts = source ? pathToFileURL(resolve(source, 'scripts') + '/') : new URL('../../../scripts/', import.meta.url);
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

const path=resolve(process.env.MQ_EVIDENCE);
const key='mindquiz.p02-r01.draft.'+id;
console.log(JSON.stringify({engine:engine.name(),version:browser.version(),digest:createHash('sha256').update(manifest).digest('hex')}));
const rows=[];
// Only pause delivery of a native lock response. Both pages keep their real
// input events, storage and draft implementation. Never log the raw draft.
try {
  for (const mode of ['cleared', 'denied', 'held']) {
    const ctx = await browser.newContext({ viewport:{width:375,height:812}, locale:'zh-CN', reducedMotion:'reduce' });
    ctx.setDefaultTimeout(60000);
    const page = await ctx.newPage(), writer = await ctx.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const status = page.locator('[data-candidate-draft-status]');
    const retry = control(page,'retry-draft-clear');
    await intro(writer);
    const old = await prepare(page,1);
    assert.equal(JSON.parse(old).choices['A-01'], 'A-01-C');
    if (mode === 'held') {
      await writer.evaluate(key => new Promise(ready => {
        window.hold = navigator.locks.request(key, () => new Promise(done => { window.release = done; ready(); }));
      }),key);
    }
    await page.bringToFront();
    await page.evaluate(({key,mode}) => {
      const request = navigator.locks.request.bind(navigator.locks);
      navigator.locks.request = (name,options,fn) => {
        if (name !== key) return request(name,options,fn);
        delete navigator.locks.request;
        return window.currentWrite = request(name,options,lock => new Promise(done => {
          window.granted = Boolean(lock);
          window.resume = () => done(fn(lock));
        }));
      };
      if (mode === 'denied') {
        const remove = Storage.prototype.removeItem;
        Storage.prototype.removeItem = function (name) {
          if (name !== key) return remove.call(this,name);
          Storage.prototype.removeItem = remove;
          throw new DOMException('One refused removal','SecurityError');
        };
      }
    }, {key,mode});
    await select(page, 'B');
    await page.waitForFunction(() => typeof window.resume === 'function');
    assert.equal(await page.evaluate(() => window.granted),mode !== 'held');
    await draft(page).press('Space');
    assert.equal(await draft(page).isChecked(),false);
    assert.match(await status.innerText(),/正在清除/);
    assert.equal(await read(page),old);
    await page.evaluate(async () => {
      window.resume();
      await window.currentWrite;
      await new Promise(ready => requestAnimationFrame(() => requestAnimationFrame(ready)));
    });
    const value = await read(page);
    assert.equal(value,mode === 'cleared' ? null : old);
    assert.equal(await read(writer),value);
    const notice = await status.innerText();
    const busy = !!await page.locator('.mq-draft[aria-busy=true]').count();
    const hasRetry = !!await retry.count();
    await status.evaluate(el => el.scrollIntoView({block:'center'}));
    await page.screenshot({path:resolve(path,mode+'.png')});
    await page.keyboard.press('Escape');
    const dialog = page.locator('.confirm-dialog');
    const exit = await dialog.innerText();
    await dialog.locator('[data-confirm=cancel]').press('Enter');
    if(mode === 'held') await writer.evaluate(() => {window.release();return window.hold;});
    const passed = !busy && (mode === 'cleared'
      ? !hasRetry && /已清除/.test(notice)
      : hasRetry && /未能清除/.test(notice) && /未能清除/.test(exit));
    if (hasRetry) {
      await retry.press('Enter');
      await status.filter({hasText:/已清除/}).waitFor();
      assert.equal(await draft(page).isChecked(),false);
      assert.equal(await read(page),null);
      assert.equal(await read(writer),null);
    }
    await page.reload();
    await page.locator('[data-action=resume-test],[data-action=start-test]').first().waitFor();
    const retained = !!await control(page,'resume-test').count();
    assert.equal(retained, value !== null && !hasRetry);
    if(retained) {
      await press(page,'resume-test');
      await checkProgress(page,1,1,'C');
    }
    assert.deepEqual(errors,[]);
    const row={mode,notice,busy,hasRetry,exit,retainedBeforeRetry:value!==null,retainedAfterReload:retained,passed};
    console.log(JSON.stringify(row));
    rows.push(row);
    await ctx.close();
  }
  assert.deepEqual(rows.map(r => r.passed),[true,true,true]);
} finally {
  await browser.close();
  await server.close();
}
