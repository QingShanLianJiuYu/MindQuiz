// Run from the matching checkout. One engine, one isolated context at a time.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,engine='chromium']=process.argv.slice(2);
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const playwright=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const site=await startCandidateArtifact({root});
const key='mindquiz.p02-r01.history';
const log=data=>console.log(JSON.stringify({engine,...data}));
const control=(page,name)=>page.locator('[data-action="'+name+'"]').first();
const press=(page,name)=>control(page,name).press('Enter');
const browser=await playwright[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const snapshot=page=>page.evaluate(k=>({raw:localStorage.getItem(k),local:Object.keys(localStorage),session:Object.keys(sessionStorage)}),key);
const readReport=page=>page.evaluate(()=>{
 const rows=[...document.querySelectorAll('[data-result-key]')];
 const text=[...document.querySelectorAll('.mq-report-heading,.mq-result-entry,.mq-near-results,.mq-aside')].map(r=>r.textContent);
 return {keys:rows.map(r=>r.dataset.resultKey),scores:rows.map(r=>r.querySelector('.mq-score-note').textContent),
   actions:rows.map(r=>r.querySelector('[data-report-block=action] p').textContent),
   open:[...document.querySelectorAll('#modal-content details[open]')].map(r=>r.className),text};
});
async function preview(page,variant,names){
 const canvas=page.locator('canvas[data-card-variant="'+variant+'"]');
 await canvas.waitFor();
 const result=await canvas.evaluate(c=>({
  checked:document.querySelector('[data-action=candidate-share-toggle]').checked,
  label:c.getAttribute('aria-label'), caption:document.querySelector('figcaption').innerText,
  scope:document.querySelector('#mq-share-scope')?.textContent??'', url:c.toDataURL(),
  focused:document.activeElement.dataset.action??document.activeElement.tagName,
  scroll:document.querySelector('#modal-content').scrollTop
 }));
 assert.equal(result.checked,variant!=='invite');
 for(const name of names)for(const value of [result.label,result.caption,result.scope])assert.equal(value.includes(name),result.checked);
 assert.doesNotMatch(result.label+result.caption+result.scope,/加分|辅分|主分|7 分|8 分/);
 const {url,...fields}=result;
 return {...fields,sha256:sha(Buffer.from(url.split(',')[1],'base64'))};
}
async function run(partial){
 const scenario=partial?'valid-plus-broken':'clear-one-denial';
 const answers=partial?'1111111132':'3421422313';
 const names=partial?['猫头鹰','海豚','狮子']:['狐狸'];
 const keys=partial?['owl','dolphin','lion']:['fox'];
 const variant=partial?'tie':'role';
 const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce'});
 ctx.setDefaultTimeout(16000);
 const errors=[],dialogs=[],downloads=[];
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort());
 try{
  const a=await ctx.newPage(),b=await ctx.newPage();
  for(const page of [a,b]){
   page.on('pageerror',error=>errors.push(error.message));
   page.on('dialog',async d=>{dialogs.push(d.type());await d.dismiss()});
   page.on('download',d=>downloads.push(d.suggestedFilename()));
  }
  await b.goto(site.url);
  await a.goto(site.url+'tests/spirit-animal/');
  await press(a,'start-test');
  for(const answer of answers){await a.keyboard.press(answer);await press(a,'next-question');}
  await a.locator('[data-result-key] .mq-breakdown summary').first().press('Enter');
  await a.locator('.mq-versions summary').press('Enter');
  await press(a,'candidate-save');
  const status=a.locator('.mq-report-tools [role=status]');
  await status.filter({hasText:'已保存结果摘要'}).waitFor();
  await control(b,'candidate-history').waitFor();
  const original=await readReport(a),saved=await snapshot(a);
  assert.deepEqual(original.keys,keys);
  assert.deepEqual(original.open,['mq-breakdown','mq-versions']);
  assert.ok(original.actions.every(Boolean));
  if(!partial)assert.match(original.scores[0],/7 分全部来自 5 次辅分/);
  assert.deepEqual(saved,await snapshot(b));
  assert.deepEqual(JSON.parse(saved.raw)[0].winners.map(w=>w.key),keys);
  assert.deepEqual(saved.local,[key]);assert.deepEqual(saved.session,[]);
  await press(a,'candidate-share');
  const invite=await preview(a,'invite',names);
  const toggle=control(a,'candidate-share-toggle');
  await toggle.press('Space');
  const selected=await preview(a,variant,names);
  assert.notEqual(invite.sha256,selected.sha256);
  await a.evaluate(({key,partial})=>{
   window.historyEvents=[];window.denials=0;
   addEventListener('storage',e=>{if(e.key===key)window.historyEvents.push({trusted:e.isTrusted,removed:e.newValue===null})});
   if(partial)return;
   const get=Storage.prototype.getItem;
   Storage.prototype.getItem=function(k){
    if(this!==localStorage||k!==key)return get.call(this,k);
    Storage.prototype.getItem=get;window.denials++;
    throw new DOMException('One synthetic history read denial','SecurityError');
   };
  },{key,partial});
  let expected=null;
  if(partial){
   expected=JSON.stringify([...JSON.parse(saved.raw),{testId:'unrecognized-synthetic-row'}]);
   await b.evaluate(({key,expected})=>localStorage.setItem(key,expected),{key,expected});
  }else{
   await press(b,'candidate-clear-history');await press(b,'candidate-remove-confirm');
   await b.locator('#history-container [role=status]').filter({hasText:'已清除'}).waitFor();
  }
  await a.waitForFunction(()=>window.historyEvents.length>0);
  await a.bringToFront();
  const event=await a.evaluate(()=>({events:window.historyEvents,denials:window.denials}));
  assert.deepEqual(event,{events:[{trusted:true,removed:!partial}],denials:partial?0:1});
  const changed=await preview(a,variant,names);
  assert.deepEqual(changed,selected);
  assert.deepEqual(downloads,[]);
  const same=async()=>{
   const state=await snapshot(a);
   assert.deepEqual(state,await snapshot(b));
   assert.deepEqual(state,{raw:expected,local:partial?[key]:[],session:[]});
  };
  await same();
  const list=a.locator('#history-container');
  const historyNotice=await list.locator('[role=status]').textContent();
  assert.match(historyNotice,partial?/无法识别/:/无法读取/);
  assert.equal(await list.locator('[data-action=candidate-history]').count(),partial?1:0);
  assert.equal(await list.locator('[data-action=candidate-clear-history],[data-action=candidate-remove-one]').count(),0);
  const [file]=await Promise.all([a.waitForEvent('download'),press(a,'candidate-download')]);
  const bytes=await readFile(await file.path());
  assert.deepEqual(downloads,['心测-角色卡-灵魂动物.png']);
  assert.equal(sha(bytes),changed.sha256);
  await press(a,'candidate-share-back');
  const notice=await status.innerText();
  assert.match(notice,/暂时无法确认/);
  assert.doesNotMatch(notice,/已保存|已删除|已清除/);
  assert.equal(await control(a,'candidate-save').isEnabled(),true);
  assert.equal(await a.locator('[data-action=candidate-share]:focus').count(),1);
  assert.deepEqual(await readReport(a),original);
  await same();
  await press(a,'candidate-share');
  const fresh=await preview(a,'invite',names);
  assert.equal(fresh.sha256,invite.sha256);
  await toggle.press('Space');await preview(a,variant,names);await toggle.press('Space');
  assert.equal((await preview(a,'invite',names)).sha256,invite.sha256);
  await press(a,'candidate-share-back');
  assert.deepEqual(await readReport(a),original);
  let retry;
  if(partial){
   await press(a,'candidate-save');
   await status.filter({hasText:'为保留原记录'}).waitFor();
   retry=await status.innerText();
   assert.match(retry,/部分摘要无法识别.*本次没有保存/);
   assert.deepEqual(await readReport(a),original);
  }
  await same();assert.deepEqual(errors,[]);assert.deepEqual(dialogs,[]);
  assert.equal(await a.evaluate(()=>window.historyEvents.length),1);
  log({scenario,answers,keys,event,historyNotice,notice,retry,open:original.open,scores:original.scores,fullReportUnchanged:true,
   selectedBeforeAndAfter:selected.checked,focus:changed.focused,shareScroll:changed.scroll,
   png:{name:file.suggestedFilename(),matchesPreview:true,sha256:changed.sha256},
   defaultAndWithdrawnMatch:true,storageBoth:partial?'matching mixed bytes preserved':'empty',errors,dialogs});
 }finally{await ctx.close()}
}
try{
 log({source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),version:browser.version(),
  manifest:sha(await readFile(resolve(root,'artifact-manifest.json')))});
 await run(false);await run(true);
}finally{await browser.close();await site.close()}
