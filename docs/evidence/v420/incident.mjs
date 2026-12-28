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

const path=resolve(process.env.MQ_EVIDENCE);
const key='mindquiz.p02-r01.draft.'+id;
console.log(JSON.stringify({engine:engine.name(),version:browser.version(),digest:createHash('sha256').update(manifest).digest('hex')}));
const rows=[];
try {
  for(const mode of ['busy','denied','clear']) {
    const ctx=await browser.newContext({viewport:{width:375,height:812},locale:'zh-CN',reducedMotion:'reduce'});
    ctx.setDefaultTimeout(60000);
    const page=await ctx.newPage(), writer=await ctx.newPage();
    const status=page.locator('[data-candidate-draft-status]');
    const settled=()=>page.locator('.mq-draft:not([aria-busy=true])').waitFor();
    await intro(writer);
    await prepare(page,1);
    await press(page,'next-question');
    await settled();
    const old=await read(page);
    assert.equal(JSON.parse(old).questionId,'A-02');
    assert.equal(Object.keys(JSON.parse(old).choices).length,1);
    if(mode!=='denied') {
      await writer.evaluate(key=>new Promise(ready=>{
        window.hold=navigator.locks.request(key,()=>new Promise(done=>{window.release=done;ready()}));
      }),key);
    } else {
      await page.evaluate(key=>{
        const set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(name,value) {
          if(name!==key)return set.call(this,name,value);
          Storage.prototype.setItem=set;
          throw new DOMException('Refuse one write','QuotaExceededError');
        };
      },key);
    }
    await page.bringToFront();
    if(mode==='clear')await draft(page).press('Space');else await select(page,fox[1]);
    await settled();
    assert.equal(await draft(page).isChecked(),false);
    assert.equal(await read(page),old);
    await status.scrollIntoViewIfNeeded();
    await page.screenshot({path:resolve(path,mode+'.png')});
    const row={mode,notice:await status.innerText(),oldPreserved:true};
    if(mode!=='denied')await writer.evaluate(()=>{window.release();return window.hold});
    if(mode==='busy') {
      await draft(page).press('Space');
      await settled();
      const stored=JSON.parse(await read(page));
      row.retry=await status.innerText();
      row.checked=await draft(page).isChecked();
      row.savedAnswers=Object.keys(stored.choices).length;
      row.updated=stored.expiresAt>JSON.parse(old).expiresAt;
      await status.scrollIntoViewIfNeeded();
      await page.screenshot({path:resolve(path,'retry.png')});
    } else if(mode==='clear') {
      row.canRetry=!!(await control(page,'retry-draft-clear').count());
      if(row.canRetry) {
        await press(page,'retry-draft-clear');await settled();
      }
      row.removed=(await read(page))===null;
    } else {
      for(let i=2;i<fox.length;i++){await press(page,'next-question');await select(page,fox[i]);}
      await press(page,'next-question');
      await page.locator('[data-result-key=fox]').waitFor();
      row.retained=(await read(page))===old;
      row.caution=await page.locator('[data-draft-clear-warning]').allTextContents();
      await page.screenshot({path:resolve(path,'report.png')});
    }
    await page.reload();
    await page.locator('#modal-content [data-action="start-test"], #modal-content [data-action="resume-test"]').first().waitFor();
    row.resume=!!(await control(page,'resume-test').count());
    if(row.resume) {
      await press(page,'resume-test');
      row.answered=Number(await page.locator('[data-quiz-answered]').innerText());
    }
    rows.push(row);console.log(JSON.stringify(row));
    await ctx.close();
  }
  assert.ok(rows[0].checked && rows[0].updated && rows[0].answered===2);
  assert.ok(rows[1].retained && rows[1].caution.length===1 && rows[1].answered===1);
  assert.ok(rows[2].canRetry && rows[2].removed && !rows[2].resume);
} finally {await browser.close();await server.close();}
