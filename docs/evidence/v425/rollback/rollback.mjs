// Use two verified five artifacts, one fresh isolated browser context, no user data.
// Arguments: old checkout, old five, new source, new five, new output dir, reviewed new product SHA.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const [priorSource,priorFive,nextSource,nextFive,out,newCommit]=process.argv.slice(2);
const oldCommit='6bdeba853ee191466446bebefb50a1ee7cf387ff';
const known={
  old:{source:priorSource,root:priorFive,commit:oldCommit,
       digest:'b5d688983804210c08c5fa76770be653abfd7c9370e2ce4b2a489568c33e27d8'},
  candidate:{source:nextSource,root:nextFive,commit:newCommit,
       digest:'02a1d6a0d4a2966935829bfb083dad7e29e64a665559863204cfbd23e8e892bc'},
};
const catalog=['spirit-animal','communication-style','happiness-source','ei-person','meeting-role'];
const assets=['js/candidate-entry.js','js/productHistory.js','js/productStorage.js','js/productView.js',
  'js/quizModal.js','js/productTeamContent.js','js/productContent.js','js/productReportPresentation.js','css/product-candidate.css'];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const git=(dir,...args)=>execFileSync('git',['-C',dir,...args],{env:{...process.env,GIT_OPTIONAL_LOCKS:'0'}});
const txt=(dir,...args)=>git(dir,...args).toString().trim();
const log=row=>console.log(JSON.stringify(row));
assert.equal(txt(priorSource,'rev-parse','HEAD'),oldCommit);
assert.equal(txt(priorSource,'status','--porcelain','-uall'),'');
assert.equal(newCommit,'5ac61022a22fe007146bbb35eb44dcc68894c257');
for(const [label,version] of Object.entries(known)){
 const {source,root,digest,commit}=version;
 const raw=await readFile(resolve(root,'artifact-manifest.json'));
 assert.equal(sha(raw),digest);
 const manifest=JSON.parse(raw);
 assert.equal(manifest.files.length+1,46);
 assert.deepEqual(manifest.testIds,catalog);
 const files=new Map(manifest.files.map(item=>[item.path,item.sha256]));
 for(const file of [...assets.filter(f=>f!=='js/candidate-entry.js'),'js/tests.js','js/main.js']){
   const bytes=await readFile(resolve(source,file));
   const expected=file==='js/main.js'?manifest.source.mainSha256:files.get(file);
   assert.equal(sha(bytes),expected,file);
   if(commit)assert.equal(sha(git(source,'show',commit+':'+file)),expected,file);
 }
 const server='scripts/serve-candidate-artifact.mjs';
 const serverBytes=await readFile(resolve(source,server));
 assert.equal(sha(serverBytes),sha(git(priorSource,'show',oldCommit+':'+server)));
 version.files=files;
 version.start=(await import(pathToFileURL(resolve(source,server)))).startCandidateArtifact;
 log({label,commit,manifest:digest,sourceMain:manifest.source.mainSha256,filesIncludingManifest:46});
}
await mkdir(out);
const engine='chromium';
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw[engine].launch({executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
const page=await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce'});
page.setDefaultTimeout(90000);
const errors=[];
page.on('pageerror',err=>errors.push(err.message));
page.on('response',r=>{if(!r.ok())errors.push([new URL(r.url()).pathname,r.status()]);});
// Call through to native methods. Inspection below reads via property access to avoid counting its own reads.
await page.addInitScript(()=>{
 const methods=['getItem','setItem','removeItem','clear','key'];
 const events=[];
 for(const method of methods){
   const native=Storage.prototype[method];
   Storage.prototype[method]=function(...args){
     if(this===localStorage)events.push({method,key:String(args[0]??'')});
     return Reflect.apply(native,this,args);
   };
 }
 Object.defineProperty(window,'reviewTrace',{value:()=>events.splice(0)});
});
const modal=page.locator('#modal-content');
const button=k=>modal.locator('[data-action="'+k+'"]');
const press=k=>button(k).press('Enter');
const id='meeting-role',name='团队协作时，你愿意先做什么？';
const draftPrefix='mindquiz.p02-r01.draft.',draftKey=draftPrefix+id,historyKey='mindquiz.p02-r01.history';
const v=n=>'meeting-role-p03-r01-report-v'+n;
const finder=page.locator('#history-container [data-action=candidate-find-drafts]');
const panel=page.locator('#mq-draft-results'),items=panel.locator('[data-action=candidate-draft-intro]');
const raw=key=>page.evaluate(k=>localStorage[k]??null,key);
const trace=()=>page.evaluate(()=>window.reviewTrace());
const generic='挑一条会影响下一步的说法，记入「有出处」或「待核对」。需要核对时，再给它写一个复查时间。';
const privateText=/T-0[1-5]-[A-E]|实际库存___件|能用___件|清点能用的工具|清单___件/;
const keys=()=>page.evaluate(()=>Object.keys(localStorage).sort());
let site;
const observed=[];
async function capture(tag){
 const file=tag+'.png';
 const bytes=await page.screenshot({path:resolve(out,file),animations:'disabled'});
 log({file,sha256:sha(bytes)});
}
async function intact(draft,summary){
 assert.equal(await raw(draftKey),draft);
 assert.equal(await raw(historyKey),summary);
 assert.deepEqual(await keys(),[...(draft?[draftKey]:[]),...(summary?[historyKey]:[])].sort());
}
async function swap(version){
 const {root,start,digest,files}=known[version];
 const previous=site?.origin;
 await page.goto('about:blank');
 if(site)await site.close();
 site=await start({root,port:previous?Number(new URL(previous).port):0});
 if(previous)assert.equal(site.origin,previous);
 const pending=assets.map(async file=>{
   const r=await page.waitForResponse(site.origin+'/'+file);
   assert.equal(r.status(),200);
   assert.equal(r.headers()['cache-control'],'no-store');
   const actual=sha(await r.body());
   assert.equal(actual,files.get(file),file);
   return [file,actual];
 });
 const [matched]=await Promise.all([Promise.all(pending),page.goto(site.url+'#history-section')]);
 await page.locator('#history-container h2').waitFor();
 const events=await trace();
 assert.ok(events.every(e=>e.method==='getItem'&&e.key===historyKey));
 assert.equal(await finder.count(),version==='old'?0:1);
 log({version,manifest:digest,sameOrigin:!!previous,engine,browser:browser.version(),homeDraftReads:0,homeWrites:0,matched:Object.fromEntries(matched)});
}
async function openOld(){
 // Direct entry and Enter only. Do not reproduce the known old catalog double click.
 await page.goto(site.url+'tests/'+id);
 await modal.locator('.mq-intro-main').waitFor();
}
async function choose(n){
 await modal.locator('[data-option-index="'+(n-1)+'"]').press('Enter');
 await press('next-question');
}
async function partial(summary){
 await page.goto(site.url+'tests/'+id);
 await press('start-test');
 for(const d of [3,1])await choose(d);
 assert.equal(await modal.locator('[data-quiz-current]').innerText(),'3');
 assert.equal(await button('candidate-draft').isChecked(),false);
 await button('candidate-draft').press('Space');
 await modal.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
 const draft=await raw(draftKey);
 const record=JSON.parse(draft);
 assert.deepEqual(record.choices,{'T-01':'T-01-C','T-02':'T-02-C'});
 assert.equal(record.questionId,'T-03');
 assert.ok(record.expiresAt>Date.now());
 assert.equal(record.contentVersion,'meeting-role-p03-r01-content-v1');
 assert.equal(record.scoringVersion,'meeting-role-p03-r01-scoring-v1');
 await press('close-modal');
 await page.locator('#quiz-exit-message').filter({hasText:'已保存'}).waitFor();
 await page.locator('[data-confirm=exit]').press('Enter');
 await page.locator('#test-modal').waitFor({state:'hidden'});
 await intact(draft,summary);
 return draft;
}
async function resume(tag,draft,summary){
 await button('resume-test').waitFor();
 assert.match((await modal.locator('.mq-resume-count').innerText()).replace(/\s+/g,' '),/已答 2 \/ 5 题 · 回到第 3 题/);
 await intact(draft,summary);
 await press('resume-test');
 assert.equal(await modal.locator('[data-quiz-answered]').innerText(),'2');
 assert.equal(await modal.locator('[data-quiz-current]').innerText(),'3');
 assert.equal(await button('candidate-draft').isChecked(),true);
 await intact(draft,summary);
 await capture(tag+'-resumed');
 log({tag,resumedAt:3,answered:2,consent:true,draftBytesUnchanged:true,expiryUnchanged:true,summaryBytesUnchanged:true});
}
async function save(rev){
 await press('candidate-save');
 await page.getByRole('button',{name:'已保存摘要'}).waitFor();
 const bytes=await raw(historyKey);
 const rows=JSON.parse(bytes);
 assert.equal(rows.length,1);
 const [record]=rows;
 assert.deepEqual(Object.keys(record).sort(),['completedAt','testId','testName','version','winners']);
 assert.equal(record.testId,id);
 assert.equal(record.testName,name);
 assert.equal(record.version.report,v(rev));
 assert.deepEqual(record.winners,[{key:'verification',name:'核实信息'}]);
 assert.doesNotMatch(bytes,privateText);
 return bytes;
}
async function complete(rev,old){
 for(const d of (rev===2?[3,1,2,1,5]:[2,1,5]))await choose(d);
 const result=modal.locator('[data-result-key=verification]');
 await result.waitFor();
 assert.match(await result.locator('.mq-score-note').innerText(),/3 分/);
 const line=result.locator('.mq-action-note p');
 await intact(null,old);
 if(rev===2) {
   assert.equal(await result.locator('select').count(),0);
   assert.equal(await line.innerText(),generic);
 }else{
   const menu=result.locator('select');
   assert.deepEqual(await menu.locator('option').evaluateAll(opts=>opts.map(o=>o.value)),['T-01-C','T-02-C','T-05-C']);
   await menu.selectOption('T-05-C');
   assert.match(await line.innerText(),/清单.*实际库存.*待核对/);
 }
 await line.evaluate(e=>e.scrollIntoView({block:'center'}));
 await capture('report-v'+rev);
 let prompts=0;
 if(rev===3){
   page.once('dialog',d=>{prompts++;return d.dismiss();});
   await press('candidate-save');
   await intact(null,old);
   page.once('dialog',d=>{prompts++;return d.accept();});
 }
 const summary=await save(rev);
 if(rev===3)assert.equal(prompts,2);
 await intact(null,summary);
 log({report:rev,sheet:'31215',winner:'verification',score:3,personalNotes:rev===3,declinedThenAccepted:prompts===2});
 return summary;
}
// The previous release has not seen v3 before. Observe each capability separately.
// Treat unseen rows, missing reader or unavailable actions as observations, not inferred success.
async function reviewHistory(tag,draft,summary,{observeOnly=false}={}){
 const record=JSON.parse(summary)[0];
 await intact(draft,summary);
 const entry=page.locator('#history-container [data-action=candidate-history][data-record-id=meeting-role]');
 const reading={tag,report:record.version.report,rowListed:await entry.isVisible(),readerOpened:false,
   titleMatches:false,testNameMatches:false,versionShown:false,actionCount:null,genericVisible:false,personalTextVisible:false};
 if(reading.rowListed){
   await entry.press('Enter');
   const reader=modal.locator('.mq-history-reader');
   reading.readerOpened=await reader.isVisible();
   if(reading.readerOpened){
     reading.titleMatches=(await reader.locator('h2').innerText()).trim()==='核实信息';
     reading.testNameMatches=(await reader.innerText()).includes(name);
     const versions=reader.locator('.mq-versions');
     if(await versions.count()){
       await versions.locator('summary').press('Enter');
       reading.versionShown=(await versions.innerText()).includes(record.version.report);
     }
     const actions=reader.locator('[data-history-practice]');
     reading.actionCount=await actions.count();
     if(reading.actionCount)await actions.first().press('Enter');
     const visible=await reader.innerText();
     reading.genericVisible=visible.includes(generic);
     reading.personalTextVisible=privateText.test(visible);
     assert.equal(await reader.locator('.mq-breakdown,[data-result-key]').count(),0);
   }
 }
 await capture(tag+'-history');
 reading.historyBytesPreserved=(await raw(historyKey))===summary;
 reading.draftBytesPreserved=(await raw(draftKey))===draft;
 reading.writes=(await trace()).filter(e=>['setItem','removeItem','clear'].includes(e.method)).length;
 observed.push(reading);
 log(reading);
 assert.equal(reading.writes,0);
 await intact(draft,summary);
 assert.equal(reading.personalTextVisible,false);
 if(!observeOnly){
   assert.ok(reading.rowListed&&reading.readerOpened&&reading.titleMatches&&reading.testNameMatches);
   assert.ok(reading.versionShown&&reading.actionCount===1&&reading.genericVisible);
 }
 if(await modal.locator('.mq-history-reader').isVisible()){
   await press('close-modal');
   await page.locator('#test-modal').waitFor({state:'hidden'});
 }
}
async function lookup(tag,draft,summary){
 await page.goto(site.url+'#history-section');
 await finder.waitFor();
 assert.equal(await finder.getAttribute('aria-expanded'),'false');
 assert.equal(await panel.textContent(),'');
 assert.equal(await items.count(),0);
 await intact(draft,summary);
 const initial=await trace();
 assert.ok(initial.every(e=>e.method==='getItem'&&e.key===historyKey));
 const reads=[];
 for(const method of ['Enter','Space']){
   await finder.press(method);
   await items.first().waitFor();
   assert.equal(await finder.getAttribute('aria-expanded'),'true');
   assert.deepEqual(await items.allInnerTexts(),[name]);
   assert.equal((await panel.innerText()).trim(),name);
   await intact(draft,summary);
   const events=await trace();
   assert.deepEqual(events,catalog.map(id=>({method:'getItem',key:draftPrefix+id})));
   reads.push(events.length);
   if(method==='Enter'){
     await finder.press('Escape');
     assert.equal(await items.count(),0);
     assert.equal(await panel.textContent(),'');
     assert.equal(await finder.getAttribute('aria-expanded'),'false');
     assert.deepEqual(await trace(),[]);
     await intact(draft,summary);
   }
 }
 await items.first().scrollIntoViewIfNeeded();
 await capture(tag+'-found');
 await items.first().press('Enter');
 await button('resume-test').waitFor();
 assert.equal(await modal.locator('#test-modal-title').innerText(),name);
 assert.equal(await items.count(),0);
 await intact(draft,summary);
 const events=await trace();
 assert.ok(events.length>=2&&events.every(e=>e.method==='getItem'&&e.key===draftKey));
 log({lookup:tag,homeDraftReads:0,explicitReads:reads,writes:0,nameOnly:true,collapsed:true,
      introRechecked:true,bytesUnchanged:true,expiryUnchanged:true});
}
try{
 await swap('old');
 await intact(null,null);
 await openOld();
 await press('start-test');
 const v2=await complete(2,null);
 const first=await partial(v2);
 await swap('candidate');
 await reviewHistory('candidate-v2',first,v2);
 await lookup('from-v2',first,v2);
 await resume('from-v2',first,v2);
 const v3=await complete(3,v2);
 const second=await partial(v3);
 await swap('old');
 await reviewHistory('old-v3',second,v3,{observeOnly:true});
 await openOld();
 await resume('old-v3',second,v3);
 await swap('candidate');
 await reviewHistory('return-v3',second,v3);
 await lookup('return-v3',second,v3);
 await resume('return-v3',second,v3);
 await button('candidate-draft').press('Space');
 const cleared=modal.locator('[data-candidate-draft-status]').filter({hasText:'已清除本机草稿'});
 await cleared.waitFor();
 await intact(null,v3);
 await page.goto(site.url+'#history-section');
 await finder.press('Enter');
 await page.locator('#mq-draft-message').filter({hasText:'没有可续答的进度'}).waitFor();
 assert.equal(await items.count(),0);
 assert.equal(await page.locator('[data-action=candidate-history][data-record-id=meeting-role]').count(),1);
 await intact(null,v3);
 await capture('progress-cleared');
 assert.deepEqual(errors,[]);
 log({result:'pass',sameOrigin:true,legacyReading:observed[1],resumed:3,clearedOnlyDraft:true,errors});
}finally{
 await browser.close();
 if(site)await site.close();
}
