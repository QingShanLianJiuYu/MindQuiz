import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root,engine,...extra]=process.argv.slice(2);
assert.ok(root && ['chromium','webkit'].includes(engine) && !extra.length,
  'Usage: node ambiguity.mjs <root containing source/ and a/> <chromium|webkit>');
const req=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const directory=resolve(root,'a');
const {startCandidateArtifact}=await import(pathToFileURL(resolve(root,'source/scripts/serve-candidate-artifact.mjs')));
const site=await startCandidateArtifact({root:directory});
const sha=raw=>createHash('sha256').update(raw).digest('hex');
const log=row=>console.log(JSON.stringify(row));
const key='mindquiz.p02-r01.history';
const action=(page,id)=>page.locator('#modal-content [data-action="'+id+'"]');
const history=page=>page.evaluate(key=>localStorage.getItem(key),key);
const waitForPaint=page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
let browser;
try{
  assert.equal(new URL(site.origin).hostname,'127.0.0.1');
  const catalog=site.origin+'/candidate/';
  const {getCandidateTest}=await import(pathToFileURL(resolve(directory,'js/productContent.js')));
  const animal=getCandidateTest('spirit-animal');
  const talk=getCandidateTest('communication-style');
  const make=(t,k,minute)=>({testId:t.id,testName:t.name,winners:[{key:k,name:t.results[k].name}],
    version:{...t.versions},completedAt:'2026-12-01T10:0'+minute+':00.000Z'});
  const fox=make(animal,'fox',3), wolf=make(animal,'wolf',2), dolphin=make(animal,'dolphin',1), direct=make(talk,'direct',3);
  const entries='[data-action="candidate-history"]';
  browser=await req('playwright')[engine].launch();
  log({engine,version:browser.version(),playwright:req('playwright/package.json').version,node:process.version,
    scope:'a',manifest:sha(await readFile(resolve(directory,'artifact-manifest.json')))});
  let failures=0;
  async function scenario(label,initial,callback){
    const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(8000);
    const faults=[],confirms=[];
    page.on('pageerror',e=>faults.push(e.name));
    page.on('download',()=>faults.push('download'));
    page.on('dialog',async dialog=>{
      if(label==='conflicting-save' && dialog.type()==='confirm'){
        confirms.push(dialog.message());
        await dialog.accept();
      }else{
        faults.push('unexpected-dialog');
        await dialog.dismiss();
      }
    });
    try{
      await page.route('**/*',route=>{
        const request=route.request();
        if(new URL(request.url()).origin===site.origin && request.method()==='GET')return route.continue();
        faults.push('external-or-write');
        return route.abort();
      });
      // A fresh context and the verified local origin only. No synthetic storage events.
      await page.addInitScript(({origin,key,raw})=>{
        if(location.origin!==origin || window!==window.top)return;
        const originalSet=Storage.prototype.setItem;
        originalSet.call(localStorage,key,raw);
        const stats=window.qaCounts={storageEvents:0,appWrites:0};
        addEventListener('storage',()=>{stats.storageEvents++;});
        // Simulate a same-document replacement using the native method. Do not
        // notify listeners; this origin's document will receive no storage event.
        window.qaReplace=next=>originalSet.call(localStorage,key,next);
        for(const method of ['setItem','removeItem','clear']){
          const original=Storage.prototype[method];
          Storage.prototype[method]=function(...args){
            stats.appWrites++;
            return original.apply(this,args);
          };
        }
      },{origin:site.origin,key,raw:JSON.stringify(initial)});
      await page.goto(catalog);
      await page.locator('#history-container h2').waitFor();
      assert.equal(await history(page),JSON.stringify(initial));
      const data=await callback(page,initial);
      const stats=await page.evaluate(()=>({...window.qaCounts,local:localStorage.length,session:sessionStorage.length}));
      const passed=data.safe && !stats.storageEvents && !stats.appWrites && stats.local===1 && stats.session===0 && !faults.length;
      log({label,...data,...stats,...(confirms.length?{confirms}:{}),faults,passed});
      if(!passed)failures++;
    }catch(e){
      failures++;
      log({label,passed:false,error:e.message.slice(0,240),line:e.stack.match(/ambiguity\.mjs:(\d+)/)?.[1]});
    }finally{await page.close();}
  }
  await scenario('conflicting-save',[fox,wolf],async(page,rows)=>{
    await page.locator('.mq-test[data-test-id="spirit-animal"]').press('Enter');
    await action(page,'start-test').press('Enter');
    for(const letter of 'AAAAAACDCB'){
      await page.locator('#modal-content [data-option-id$="-'+letter+'"]').press('Enter');
      await action(page,'next-question').press('Enter');
    }
    const results=page.locator('#modal-content [data-result-key]');
    await results.first().waitFor();
    assert.deepEqual(await results.evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),['dolphin']);
    const save=action(page,'candidate-save');
    const buttonEnabled=await save.isEnabled();
    if(buttonEnabled){
      await save.click();
      await page.waitForFunction(()=>{
        const feedback=document.querySelector('#modal-content .mq-report-tools [role="status"]');
        return !!feedback?.innerText?.trim();
      },null,{timeout:3000}).catch(()=>{});
    }
    await waitForPaint(page);
    const after=await history(page);
    const status=(await page.locator('#modal-content .mq-report-tools [role="status"]').allInnerTexts()).join('');
    const label=await save.innerText();
    const unchanged=after===JSON.stringify(rows);
    return {buttonEnabled,stored:JSON.parse(after??'[]').map(r=>r.winners.map(w=>w.key)),unchanged,labelText:label,status,
      safe:unchanged && !/已保存/.test(label+status)};
  });
  for(const [group,first] of [['duplicate',fox],['distinct',direct]]){
    for(const mode of ['replace','reorder']){
      await scenario(group+'-'+mode,[first,wolf],async(page,initial)=>{
        const buttons=page.locator('#history-container '+entries);
        const labels=await buttons.allInnerTexts();
        const ids=await buttons.evaluateAll(nodes=>nodes.map(n=>n.id));
        // A duplicate group may be intentionally unavailable; valid distinct
        // rows must continue to be addressable.
        if(labels.length!==2 || !(await buttons.nth(1).isEnabled())){
          return {skippedActivation:true,labels,safe:group==='duplicate' && await history(page)===JSON.stringify(initial)};
        }
        const target=await buttons.nth(1).elementHandle();
        const clicked=await target.innerText();
        assert.ok(clicked.endsWith('狼'));
        const replacement=mode==='replace'?[first,dolphin]:[wolf,first];
        const raw=JSON.stringify(replacement);
        await page.evaluate(raw=>window.qaReplace(raw),raw);
        assert.equal(await history(page),raw);
        assert.equal(await target.innerText(),clicked);
        await target.press('Enter');
        await waitForPaint(page);
        const reader=page.locator('#modal-content .mq-history-reader');
        const title=(await reader.locator('h2').allInnerTexts()).join('');
        const controls=await reader.locator('[data-history-practice]').count();
        const notice=(await page.locator('#history-container [role=status]').allInnerTexts()).join('');
        const refreshed=await buttons.allInnerTexts();
        const mustReview=group==='duplicate'||mode==='replace';
        const second=replacement[1].winners[0].name;
        let retry=null;
        if(!title && refreshed.length===2 && refreshed[1].endsWith(second)){
          await buttons.nth(1).press('Enter');
          await waitForPaint(page);
          retry=(await reader.locator('h2').allInnerTexts()).join('');
        }
        const unchanged=await history(page)===raw;
        const reviewed=!title && !controls && retry===second && !!notice;
        // Changed or reordered duplicate rows require another explicit selection.
        // A unique unchanged wolf may move with its test ID when records reorder.
        const safe=unchanged && (reviewed || (!mustReview && title==='狼'));
        return {clicked,after:replacement.map(r=>r.winners[0].key),title,controls,unchanged,
          duplicateDOMId:ids[0]===ids[1],notice,retry,safe};
      });
    }
  }
  log({scenarios:5,failures});
  if(failures)process.exitCode=1;
}finally{await browser?.close();await site.close();}
