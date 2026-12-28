// Local-only reproduction. Real quiz, browser input, localStorage and Web Locks.
// Hold just one request immediately BEFORE it reaches navigator.locks.request.
// No write or read is simulated. An actual second page creates contention.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source, output, expect='before', ...rest] = process.argv.slice(2);
assert.ok(artifact && source && output && !rest.length && ['before','after','observe'].includes(expect),
  'node pending.mjs <artifact> <source> <new-evidence-folder> [before|after|observe]');
const root=resolve(artifact), out=resolve(output), scripts=pathToFileURL(resolve(source,'scripts')+'/');
await mkdir(out);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const internal=existsSync(resolve(root,'internal-manifest.json'));
const manifest=digest(await readFile(resolve(root,internal?'internal-manifest.json':'artifact-manifest.json')));
const { chromium, webkit }=createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR,'package.json') : import.meta.url)('playwright');
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium;
const executablePath=engine===webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE;
const site=internal ? await (await import(new URL('serve-internal-candidate.mjs',scripts))).startInternalCandidate(root,{profile:'v32'})
  : await (await import(new URL('serve-candidate-artifact.mjs',scripts))).startCandidateArtifact({root});
const key='mindquiz.p02-r01.draft.spirit-animal', path='/candidate/tests/spirit-animal';
const viewport={width:1180,height:920}, errors=[], failures=[];
const say=async row=>{
  const line=JSON.stringify({utc:new Date().toISOString(),...row});
  console.log(line);
  await appendFile(resolve(out,'events.jsonl'),line+'\n');
};
const read=page=>page.evaluate(k=>localStorage.getItem(k),key);
const receipt=raw=>({sha256:digest(raw),bytes:Buffer.byteLength(raw),
  choice:JSON.parse(raw).choices['A-01'],question:JSON.parse(raw).questionId});
let browser;
try {
  browser=await engine.launch({executablePath});
  await say({engine:engine.name(),version:browser.version(),manifest,profile:internal?'v32':'five',viewport,expect,
    control:'delay the next request before the native lock, with unmodified browser storage'});
  for(const scenario of ['success','busy','refresh']) {
    const context=await browser.newContext({viewport,reducedMotion:'reduce'});
    context.setDefaultTimeout(8000);
    context.on('page',p=>p.on('pageerror',err=>errors.push(err.message)));
    const page=await context.newPage();
    const action=name=>page.locator('[data-action="'+name+'"]');
    const option=letter=>page.locator('[data-option-id="A-01-'+letter+'"]');
    const draft=action('candidate-draft');
    const status=page.locator('[data-candidate-draft-status]');
    const shot=name=>page.screenshot({path:resolve(out,scenario+'-'+name+'.png')});
    const view=()=>page.evaluate(()=>{
      const saved=document.querySelector('[data-candidate-draft-status]');
      const selected=document.querySelector('[data-option-id][aria-pressed=true]');
      const box=saved?.getBoundingClientRect();
      return {selected:selected?.dataset.optionId,status:saved?.innerText??'',
        checked:document.querySelector('[data-action=candidate-draft]')?.checked,
        busy:document.querySelector('.mq-draft')?.getAttribute('aria-busy')==='true',
        visible:!!box&&box.height>0&&box.top>=0&&box.bottom<=innerHeight,
        optionVisible:!!selected && selected.getBoundingClientRect().top>=0 && selected.getBoundingClientRect().bottom<=innerHeight,
        clicked:window.qaWait?.clicked,requested:window.qaWait?.requested,forwarded:window.qaWait?.forwarded,
        ifAvailable:window.qaWait?.ifAvailable};
    });
    try {
      await page.goto(site.origin+path);
      await action('start-test').click();
      await option('A').click();
      await draft.check();
      await status.filter({hasText:'本机已保存进度'}).waitFor();
      await page.locator('.mq-draft:not([aria-busy=true])').waitFor();
      const initial=await read(page);
      const first=await view();
      assert.equal(receipt(initial).choice,'A-01-A');
      assert.equal(first.selected,'A-01-A');
      assert.ok(first.checked&&!first.busy);
      if(scenario==='success')await shot('saved-A');
      await say({scenario,stage:'initial',...first,storage:receipt(initial)});
      const other=scenario==='busy'?await context.newPage():null;
      if(other){
        await other.goto(site.origin+'/candidate/');
        assert.equal(await read(other),initial);
        await page.bringToFront();
      }
      await page.evaluate(k=>{
        const manager=navigator.locks, native=manager.request.bind(manager);
        const probe=window.qaWait={requested:false,forwarded:false};
        document.addEventListener('click',e=>{if(e.isTrusted)probe.clicked=e.target.closest('[data-option-id]')?.dataset.optionId;},true);
        manager.request=(name,options,callback)=>{
          if(name!==k)return native(name,options,callback);
          delete manager.request;
          probe.requested=true;
          probe.ifAvailable=options.ifAvailable;
          return new Promise(resolve=>{
            probe.release=()=>{probe.forwarded=true;resolve(native(name,options,callback));};
          });
        };
      },key);
      await option('B').click();
      await page.waitForFunction(()=>window.qaWait.requested);
      await shot('pending-B');
      const pending=await view(), held=await read(page);
      assert.equal(pending.clicked,'A-01-B');
      assert.equal(pending.selected,'A-01-B');
      assert.ok(pending.checked&&pending.busy&&pending.requested&&!pending.forwarded&&pending.ifAvailable);
      assert.equal(held,initial);
      const stale=/本机已保存进度/.test(pending.status);
      await say({scenario,stage:'pending',...pending,stale,unchanged:true,storage:receipt(held)});
      if(expect==='before'&&(!stale||!pending.visible||!pending.optionVisible))failures.push(scenario+' did not show stale receipt');
      if(expect==='after'&&stale)failures.push(scenario+' still claims saved');
      if(other){
        const lock=await other.evaluate(k=>new Promise(resolve=>{
          const wait=new Promise(done=>{window.releaseLock=done;});
          window.holding=navigator.locks.request(k,{mode:'exclusive'},held=>{
            resolve(held.name===k&&held.mode==='exclusive');
            return wait;
          });
        }),key);
        assert.equal(lock,true);
        await say({scenario,stage:'other-page-holds-native-exclusive-lock',sameBytes:await read(other)===initial});
      }
      if(scenario!=='refresh'){
        await page.evaluate(()=>window.qaWait.release());
        await page.locator('.mq-draft:not([aria-busy=true])').waitFor();
        const settled=await view(), final=await read(page);
        assert.ok(settled.forwarded&&!settled.busy);
        assert.equal(settled.selected,'A-01-B');
        if(other){
          await other.evaluate(async()=>{window.releaseLock();await window.holding;});
          assert.equal(final,initial);
          assert.equal(await read(other),initial);
          assert.ok(!settled.checked);
          assert.match(settled.status,/正忙.*未保存/);
        }else{
          assert.ok(settled.checked);
          assert.match(settled.status,/本机已保存进度/);
          assert.equal(receipt(final).choice,'A-01-B');
        }
        await shot('settled');
        await say({scenario,stage:'settled',...settled,unchanged:final===initial,storage:receipt(final)});
      }
      // In the refresh arm the old page is discarded without releasing its request.
      await page.reload();
      await action('resume-test').click();
      const expected=scenario==='success'?'B':'A';
      await option(expected).waitFor();
      const recovered=await view(), raw=await read(page);
      assert.equal(recovered.selected,'A-01-'+expected);
      assert.equal(receipt(raw).choice,recovered.selected);
      if(expected==='A')assert.equal(raw,initial);
      assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[1,0]);
      if(scenario==='refresh')await shot('resumed-A');
      await say({scenario,stage:'resumed',selected:recovered.selected,unchanged:raw===initial,storage:receipt(raw)});
    } catch(error) {
      await shot('exception').catch(()=>{});
      throw error;
    } finally { await context.close(); }
  }
  await say({errors,failures});
  assert.deepEqual(errors,[]);
  assert.deepEqual(failures,[]);
} finally {
  await browser?.close();
  await site.close();
}
