// Real quiz, Web Locks, storage and same-origin partner tab. Only delivery
// of a single, already-resolved native lock result is gated in the first tab.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source, output, expect='before', ...rest] = process.argv.slice(2);
assert.ok(artifact && source && output && !rest.length && ['before','after','observe'].includes(expect),
  'node settle.mjs <artifact> <source> <new-evidence-folder> [before|after|observe]');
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
const viewport=process.env.MQ_NARROW==='1'?{width:390,height:844}:{width:1180,height:920}, errors=[], failures=[];
const say=async row=>{
  const line=JSON.stringify({utc:new Date().toISOString(),...row});
  console.log(line);
  await appendFile(resolve(out,'events.jsonl'),line+'\n');
};
const read=page=>page.evaluate(k=>localStorage.getItem(k),key);
const receipt=raw=>raw===null?null:({sha256:digest(raw),bytes:Buffer.byteLength(raw),
  choice:JSON.parse(raw).choices['A-01'],question:JSON.parse(raw).questionId});
let browser;
const action=(page,name)=>page.locator('[data-action="'+name+'"]');
const select=(page,letter)=>page.locator('[data-option-id="A-01-'+letter+'"]').click();
const idle=page=>page.locator('.mq-draft:not([aria-busy=true])').waitFor();
async function state(page){
  return page.evaluate(()=>{
    const check=document.querySelector('[data-action=candidate-draft]');
    const output=document.querySelector('[data-candidate-draft-status]');
    const box=output?.getBoundingClientRect();
    return {
      selected:document.querySelector('[data-option-id][aria-pressed=true]')?.dataset.optionId??null,
      checked:check?.checked,busy:check?.closest('.mq-draft').getAttribute('aria-busy')==='true',
      status:output?.innerText??'', visible:!!box&&box.height>0&&box.top>=0&&box.bottom<=innerHeight,
      active:document.activeElement?.dataset.optionId??document.activeElement?.dataset.action??document.activeElement?.tagName,
    };
  });
}
async function arm(page){
  await page.evaluate(key=>{
    const locks=navigator.locks, request=locks.request.bind(locks);
    const p=window.probe={events:[],log:[],released:false};
    const record=stage=>p.log.push([stage,Math.round(performance.now())]);
    const hold=new Promise(resolve=>{
      p.release=()=>{p.released=true;record('deliver');resolve();};
    });
    window.addEventListener('storage',e=>{
      if(e.key!==key||e.storageArea!==localStorage)return;
      record('storage');
      p.events.push({trusted:e.isTrusted,prior:e.oldValue,current:e.newValue,delivered:p.released,
        busy:document.querySelector('.mq-draft')?.getAttribute('aria-busy')==='true'});
    });
    document.addEventListener('click',e=>{
      if(e.isTrusted&&e.target.closest('[data-option-id="A-01-B"]'))record('trusted-click-B');
    },true);
    locks.request=(name,options,fn)=>{
      if(name!==key)return request(name,options,fn);
      delete locks.request;
      p.options=options;
      return request(name,options,fn).then(async value=>{
        record('native-done');
        p.result=value;
        await hold;
        return value;
      });
    };
  },key);
}
const release=async page=>{
  await page.evaluate(()=>window.probe.release());
  await idle(page);
  await page.evaluate(()=>window.probe.log.push(['settled',Math.round(performance.now())]));
};
try {
  browser=await engine.launch({executablePath});
  await say({engine:engine.name(),version:browser.version(),manifest,profile:internal?'v32':'five',viewport,expect,
    control:'one native lock result is withheld only after successful resolution, not while holding the lock'});
  for(const scenario of ['replace','clear','delivered-first']){
    const context=await browser.newContext({viewport,reducedMotion:'reduce'});
    context.setDefaultTimeout(10000);
    context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    const page=await context.newPage();
    const shot=name=>page.screenshot({path:resolve(out,scenario+'-'+name+'.png')});
    const before=scenario==='delivered-first', cleared=scenario==='clear';
    try {
      await page.goto(site.origin+path);
      await action(page,'start-test').click();
      await select(page,'A');
      await action(page,'candidate-draft').check();
      await page.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
      await idle(page);
      const first=await read(page);
      assert.equal(receipt(first).choice,'A-01-A');
      await arm(page);
      await select(page,'B');
      await page.waitForFunction(()=>window.probe.result!==undefined);
      const committed=await read(page);
      const native=await page.evaluate(async k=>{
        const {held,pending}=await navigator.locks.query();
        const p=window.probe;
        return {held:held.some(x=>x.name===k),queued:pending.some(x=>x.name===k),success:p.result===true,options:p.options};
      },key);
      assert.deepEqual(native,{held:false,queued:false,success:true,options:{mode:'exclusive',ifAvailable:true}});
      assert.equal(receipt(committed).choice,'A-01-B');
      const pending=await state(page);
      assert.ok(pending.busy&&pending.checked&&pending.selected==='A-01-B');
      await say({scenario,stage:'native-complete',native,pending,initial:receipt(first),committed:receipt(committed)});
      if(before)await release(page);
      const writer=await context.newPage();
      await writer.goto(site.origin+path);
      await action(writer,'resume-test').click();
      assert.equal((await state(writer)).selected,'A-01-B');
      assert.equal(await read(writer),committed);
      if(cleared)await action(writer,'candidate-draft').uncheck();
      else await select(writer,'C');
      await idle(writer);
      const changed=await read(writer),writerState=await state(writer);
      if(cleared){
        assert.equal(changed,null);
        assert.match(writerState.status,/已清除/);
      }else assert.equal(receipt(changed).choice,'A-01-C');
      await page.bringToFront();
      await page.waitForFunction(()=>window.probe.events.length>0);
      const events=await page.evaluate(()=>window.probe.events);
      assert.equal(events.length,1);
      const [{trusted,prior,current,delivered,busy}]=events;
      assert.ok(trusted);
      assert.equal(prior,committed);
      assert.equal(current,changed);
      assert.equal(delivered,before);
      assert.equal(busy,!before);
      assert.equal(await read(page),changed);
      await say({scenario,stage:'event',trusted,delivered,busy,priorMatchesCommitted:true,currentMatchesWriter:true,
        writerState,writerStorage:receipt(changed),oldPage:await state(page)});
      if(!before)await release(page);
      const meta=await page.evaluate(()=>({timeline:window.probe.log,eventCount:window.probe.events.length}));
      assert.equal(meta.eventCount,1);
      assert.deepEqual(meta.timeline.map(row=>row[0]),before?
        ['trusted-click-B','native-done','deliver','settled','storage']:
        ['trusted-click-B','native-done','storage','deliver','settled']);
      await shot('settled');
      const result=await state(page);
      assert.equal(result.selected,'A-01-B');
      assert.equal(result.busy,false);
      const stale=result.checked&&/本机已保存进度/.test(result.status);
      assert.equal(await read(page),changed);
      assert.equal(await read(writer),changed);
      await say({scenario,stage:'settled',...meta,result,stale,storage:receipt(changed),writerBytesPreserved:true});
      if(before||expect==='after'){
        if(result.checked||/本机已保存进度/.test(result.status))failures.push(scenario+' did not retract the receipt');
      }else if(expect==='before'&&(!stale||!result.visible))failures.push(scenario+' no stale receipt');
      if(stale){
        await page.keyboard.press('Escape');
        const dialog=page.locator('.confirm-dialog');
        await dialog.waitFor();
        const notice=await dialog.locator('#quiz-exit-message').innerText();
        assert.match(notice,/无法确认/);
        await dialog.locator('[data-confirm=cancel]').click();
        assert.equal((await state(page)).selected,'A-01-B');
        assert.equal((await state(page)).checked,false);
        assert.equal(await read(page),changed);
        await say({scenario,stage:'in-app-exit-rechecks',notice,afterStay:await state(page)});
      }
      await page.reload();
      if(cleared){
        await action(page,'start-test').waitFor();
        assert.equal(await action(page,'resume-test').count(),0);
      }else{
        await action(page,'resume-test').click();
        await page.locator('[data-option-id="A-01-C"][aria-pressed=true]').waitFor();
      }
      if(!before)await shot('recovered');
      assert.equal(await read(page),changed);
      assert.equal(await read(writer),changed);
      assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[cleared?0:1,0]);
      await say({scenario,stage:'reload',resumable:!cleared,selected:(await state(page)).selected,writerBytesPreserved:true});
    }catch(e){
      await shot('exception').catch(()=>{});
      throw e;
    }finally{await context.close();}
  }
  await say({errors,failures});
  assert.deepEqual(errors,[]);
  assert.deepEqual(failures,[]);
}finally{
  await browser?.close();
  await site.close();
}
