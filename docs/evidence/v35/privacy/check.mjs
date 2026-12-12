import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [root, engine, scope, again] = process.argv.slice(2);
assert.ok(root && ['chromium','webkit'].includes(engine) && ['a','c'].includes(scope) && !again,
  'Usage: node check.mjs <directory containing source,a,c> <chromium|webkit> <a|c>');
const req=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const load=script=>import(pathToFileURL(resolve(root,'source/scripts',script+'.mjs')));
const directory=resolve(root,scope);
const site=scope==='a' ? await (await load('serve-candidate-artifact')).startCandidateArtifact({root:directory})
  : await (await load('serve-internal-candidate')).startInternalCandidate(directory,{profile:'v32'});
const digest=raw=>createHash('sha256').update(raw).digest('hex');
const log=row=>console.log(JSON.stringify({scope,engine,...row}));
const animal='spirit-animal', relation='relationship-plans', station='twilight-station-story';
const base=site.origin+'/candidate/';
const act=(p,n)=>p.locator('#modal-content [data-action="'+n+'"]');
const heading=(p,n)=>p.locator('.mq-test[data-test-id="'+n+'"]');
const related=(p,n)=>p.locator('#modal-content .mq-related [data-test-id="'+n+'"]');
const report=p=>p.locator('#modal-content [data-result-key]');
const back=p=>p.locator('#modal-content [data-report-return]');
const save=p=>act(p,'candidate-save');
const read=p=>p.evaluate(()=>({persistent:localStorage.length,session:sessionStorage.length,
  history:localStorage.getItem('mindquiz.p02-r01.history'),writes:window.storageWrites??[]}));
const empty={persistent:0,session:0,history:null,writes:[]};
const row=p=>p.locator('[data-action="candidate-history"][data-record-id="spirit-animal"]');
const clear=p=>p.locator('[data-action="candidate-clear-history"]');
let browser,failed=false;
async function route(p,id,dist){
  const path='/candidate/tests/'+id;
  await p.waitForURL(site.origin+path);
  assert.deepEqual(await p.evaluate(()=>history.state),{mindquizCandidateRoute:{path,distance:dist}});
}
async function answer(page,id,letters){
  await heading(page,id).press('Enter');
  await act(page,'start-test').press('Enter');
  for(const letter of letters){
    await page.locator('#modal-content [data-option-id$="-'+letter+'"]').press('Enter');
    if(id!==animal) assert.equal(await act(page,'candidate-draft').count(),0);
    await act(page,'next-question').press('Enter');
  }
  await report(page).first().waitFor();
  await route(page,id,1);
  return await report(page).allTextContents();
}
async function preview(page,target){
  await related(page,target).press('Enter');
  await route(page,target,2);
  await act(page,'start-test').waitFor();
  await back(page).waitFor();
  assert.equal(await back(page).count(),1);
  assert.equal(await report(page).count(),0);
}
async function recover(page,id,target,body){
  await page.bringToFront();
  await back(page).click();
  await route(page,id,1);
  await report(page).first().waitFor();
  assert.deepEqual(await report(page).allTextContents(),body);
  assert.equal(await back(page).count(),0);
  assert.ok(await related(page,target).evaluate(el=>el===document.activeElement));
}
async function commit(page,peer){
  assert.ok(await save(page).isEnabled());
  await save(page).press('Enter');
  await page.locator('.mq-report-tools [data-action="candidate-save"]:disabled').filter({hasText:'已保存摘要'}).waitFor();
  await row(peer).waitFor();
  const state=await read(page);
  assert.deepEqual(await read(peer),state);
  assert.equal(state.persistent,1);
  assert.equal(state.session,0);
  const records=JSON.parse(state.history);
  assert.equal(records.length,1);
  assert.equal(records[0].testId,animal);
  assert.deepEqual(records[0].winners,[{key:'fox',name:'狐狸'}]);
  assert.deepEqual(Object.keys(records[0]).sort(),['completedAt','testId','testName','version','winners']);
  return state;
}
async function fox(page,peer){
  const body=await answer(page,animal,'CDBADBBCAC');
  assert.equal(await report(page).getAttribute('data-result-key'),'fox');
  assert.deepEqual(await read(page),empty);
  let state=await commit(page,peer);
  const saved=state;
  for(const [change,target] of [[false,'happiness-source'],[true,scope==='a'?'communication-style':station],[false,'happiness-source']]){
    await preview(page,target);
    await peer.bringToFront();
    await row(peer).waitFor();
    assert.deepEqual(await read(peer),state);
    if(change){
      await clear(peer).click();
      await row(peer).waitFor({state:'detached'});
      assert.deepEqual(await read(peer),empty);
    }
    await recover(page,animal,target,body);
    const disabled=await save(page).isDisabled();
    const label=await save(page).innerText();
    const notice=await page.locator('.mq-report-tools [role=status]').allInnerTexts();
    const after=await read(page);
    log({scenario:change?'cleared':state===saved?'kept':'kept-again',target,disabled,label,notice,
      savedRecords:after.persistent,identicalReport:true,focused:true});
    assert.equal(disabled,!change);
    assert.equal(label,change?'保存结果摘要':'已保存摘要');
    assert.deepEqual(after,change?empty:state);
    if(change){
      assert.ok(notice.join('').includes('已有变化'));
      assert.ok(!notice.join('').includes('已保存'));
      const replacement=await commit(page,peer);
      assert.notEqual(state.history,replacement.history);
      state=replacement;
      log({scenario:'manual-resave',record:'fox',visibleInSecondPage:true,changedReceipt:true});
    }
  }
}
async function only(page,peer,id){
  const target=id===relation?station:relation;
  const body=await answer(page,id,id===relation?'ADABBCCD':'ABABCCDD');
  assert.equal(body.length,4);
  assert.deepEqual(await read(page),empty);
  await preview(page,target);
  assert.deepEqual(await read(page),empty);
  await recover(page,id,target,body);
  for(const name of ['candidate-save','candidate-download','candidate-draft']) assert.equal(await act(page,name).count(),0);
  assert.equal(await act(page,'candidate-report-actions').innerText(),'跳到分享预览');
  await act(page,'candidate-share').press('Enter');
  await page.locator('.mq-share-preview canvas').waitFor();
  for(const name of ['candidate-save','candidate-share-toggle']) assert.equal(await act(page,name).count(),0);
  assert.equal(await page.locator('.mq-share-preview canvas').getAttribute('data-card-variant'),'invite');
  assert.equal(await page.locator('.mq-share-preview canvas').getAttribute('data-card-theme'),id);
  assert.equal(await act(page,'candidate-download').count(),1);
  await act(page,'candidate-share-back').click();
  await report(page).first().waitFor();
  assert.deepEqual(await report(page).allTextContents(),body);
  assert.deepEqual(await read(page),empty);
  assert.deepEqual(await read(peer),empty);
  await preview(page,target);
  await act(page,'start-test').press('Enter');
  await page.locator('#modal-content [data-quiz-current]').waitFor();
  assert.equal(await back(page).count(),0);
  await page.goBack();
  await route(page,id,1);
  await act(page,'start-test').waitFor();
  assert.equal(await report(page).count(),0);
  assert.equal(await back(page).count(),0);
  assert.deepEqual(await read(page),empty);
  assert.deepEqual(await read(peer),empty);
  log({scenario:id,target,retainedResults:body.length,focused:true,noSaveOrAutomaticDownload:true,sharePreview:"invite",
    clearedAfterStart:true,domStorageWrites:0});
}
async function run(id){
  const context=await browser.newContext({viewport:{width:375,height:812},reducedMotion:'reduce'});
  context.setDefaultTimeout(6500);
  const errors=[],requests=[],downloads=[],dialogs=[];
  try {
    if(id!==animal) await context.addInitScript(()=>{
      const writes=window.storageWrites=[];
      for(const method of ['setItem','removeItem','clear']){
        const original=Storage.prototype[method];
        Storage.prototype[method]=function(...args){
          writes.push(method);
          return original.apply(this,args);
        };
      }
    });
    const [page,peer]=await Promise.all([context.newPage(),context.newPage()]);
    for(const tab of [page,peer]){
      tab.on('pageerror',e=>errors.push(e.message));
      tab.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).origin!==site.origin)requests.push(r.method())});
      tab.on('download',()=>downloads.push('download'));
      tab.on('dialog',async d=>{dialogs.push(d.type());await d.dismiss()});
    }
    await Promise.all([page,peer].map(async tab=>{
      await tab.goto(base);
      await heading(tab,id).waitFor();
      assert.deepEqual(await read(tab),empty);
    }));
    await page.bringToFront();
    if(id===animal) await fox(page,peer);
    else await only(page,peer,id);
    log({scenario:id,errors,requests,downloads,dialogs});
    assert.deepEqual([errors,requests,downloads,dialogs],[[],[],[],[]]);
    log({scenario:id,passed:true});
  }finally{await context.close();}
}
try{
  browser=await req('playwright')[engine].launch();
  log({version:browser.version(),playwright:req('playwright/package.json').version,node:process.version,
    manifest:digest(await readFile(resolve(directory,scope==='a'?'artifact-manifest.json':'internal-manifest.json')))});
  for(const id of scope==='a'?[animal]:[animal,relation,station]){
    try{await run(id);}
    catch(e){failed=true;log({scenario:id,passed:false,error:e.message.slice(0,400),line:e.stack.match(/check\.mjs:(\d+)/)?.[1]});}
  }
}finally{await browser?.close();await site.close();}
if(failed)process.exitCode=1;
