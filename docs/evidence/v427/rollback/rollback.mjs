// One Chromium page, one loopback origin, two real form lifecycles. No injected state.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire,registerHooks} from 'node:module';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const [priorSource,priorFive,nextSource,nextFive,out,newCommit,newDigest]=process.argv.slice(2);
const known={
 old:{source:priorSource,root:priorFive,commit:'6bdeba853ee191466446bebefb50a1ee7cf387ff',digest:'b5d688983804210c08c5fa76770be653abfd7c9370e2ce4b2a489568c33e27d8'},
 candidate:{source:nextSource,root:nextFive,commit:newCommit,digest:newDigest}
};
const catalog=['spirit-animal','communication-style','happiness-source','ei-person','meeting-role'];
const assets=['js/candidate-entry.js','js/productHistory.js','js/productStorage.js','js/productView.js',
 'js/quizModal.js','js/productTeamContent.js','js/productContent.js','js/productReportPresentation.js','css/product-candidate.css'];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const git=(dir,...args)=>execFileSync('git',['-C',dir,...args],{env:{...process.env,GIT_OPTIONAL_LOCKS:'0'}});
const txt=(dir,...args)=>git(dir,...args).toString().trim();
let phase='preflight',stage='sources';
const log=row=>console.log(JSON.stringify({phase,...row}));
function clean({source,commit}){
 assert.equal(txt(source,'rev-parse','HEAD'),commit);
 assert.equal(txt(source,'status','--porcelain','-uall'),'');
}
// A clean checkout may not have its own node_modules. Reuse exactly the
// prior locked Acorn dependency only. Keep both original policies and verifiers.
const tools=source=>resolve(source,'scripts/candidate-build');
const depLock=await readFile(resolve(tools(priorSource),'package-lock.json'));
assert.deepEqual(await readFile(resolve(tools(nextSource),'package-lock.json')),depLock);
const acorn=JSON.parse(await readFile(resolve(tools(priorSource),'node_modules/acorn/package.json')));
assert.equal(acorn.version,JSON.parse(depLock).packages['node_modules/acorn'].version);
const policy=src=>pathToFileURL(resolve(tools(src),'policy.mjs')).href;
const dependency=registerHooks({resolve(specifier,context,next){
  if(specifier==='acorn' && context.parentURL===policy(nextSource)){
    return next(specifier,{...context,parentURL:policy(priorSource)});
  }
  return next(specifier,context);
}});
log({sharedAcorn:acorn.version,lockSha256:sha(depLock)});
for(const [label,version] of Object.entries(known)){
 const {source,root,digest,commit}=version;
 assert.match(commit,/^[a-f0-9]{40}$/);assert.match(digest,/^[a-f0-9]{64}$/);
 clean(version);
 const raw=await readFile(resolve(root,'artifact-manifest.json'));
 assert.equal(sha(raw),digest);
 const manifest=JSON.parse(raw);
 assert.deepEqual(manifest.testIds,catalog);
 const files=new Map(manifest.files.map(item=>[item.path,item]));
 assert.equal(files.size,manifest.files.length);
 for(const [name,file] of files){
   assert.ok(!name.includes('..')&&!name.startsWith('/'));
   const local=await readFile(resolve(root,name));
   assert.equal(local.length,file.bytes,name);assert.equal(sha(local),file.sha256,name);
 }
 for(const file of [...assets.filter(f=>f!=='js/candidate-entry.js'),'js/tests.js','js/main.js']){
   const bytes=await readFile(resolve(source,file));
   const expected=file==='js/main.js'?manifest.source.mainSha256:files.get(file).sha256;
   assert.equal(sha(bytes),expected,file);
   assert.equal(sha(git(source,'cat-file','blob',commit+':'+file)),expected,file);
 }
 const server='scripts/serve-candidate-artifact.mjs';
 const serverBytes=await readFile(resolve(source,server));
 assert.equal(sha(serverBytes),sha(git(source,'cat-file','blob',commit+':'+server)));
 const {verifyCandidateArtifact}=await import(pathToFileURL(resolve(source,'scripts/build-candidate.mjs')));
 assert.deepEqual(await verifyCandidateArtifact(root),manifest);
 version.files=files;
 version.start=(await import(pathToFileURL(resolve(source,server)))).startCandidateArtifact;
 log({label,commit,manifest:digest,sourceMain:manifest.source.mainSha256,filesIncludingManifest:files.size+1,clean:true,
      files:Object.fromEntries([...files].map(([k,v])=>[k,v.sha256]))});
}
dependency.deregister();
assert.notEqual(newCommit,known.old.commit);assert.notEqual(newDigest,known.old.digest);
const team={id:'meeting-role',name:'团队协作时，你愿意先做什么？',digits:'31215',q:'T',old:2,next:3,
  choices:{'T-01':'T-01-C','T-02':'T-02-C'},content:'meeting-role-p03-r01-content-v1',scoring:'meeting-role-p03-r01-scoring-v1',
  prefix:'meeting-role-p03-r01-report-v',winner:'verification',title:'核实信息',score:3,
  generic:'挑一条会影响下一步的说法，记入「有出处」或「待核对」。需要核对时，再给它写一个复查时间。',
  options:['T-01-C','T-02-C','T-05-C'],line:/清单.*实际库存.*待核对/};
const voice={id:'communication-style',name:'你的沟通风格是什么？',digits:'134333',q:'C',old:4,next:5,
  choices:{'C-01':'C-01-A','C-02':'C-02-C'},content:'communication-style-p02-r01-content-v1',scoring:'p02-r01-weighted-highest-ties-v1',
  prefix:'communication-style-p02-r02-report-v',winner:'amiable',title:'先听清彼此需求',score:10,
  generic:'可以问「现在你想我先听一会儿，还是一起想一个下一步？」',
  options:['C-02-C','C-05-C','C-06-C'],line:/我对刚才最后一点有点不同的想法。您现在方便聊两句吗/};
const privateText=/[TC]-0[1-6]-[A-E]|实际库存___件|能用___件|清点能用的工具|清单___件|找个机会私下说|第 2、5、6 题|数字我这边有点出入|我对刚才最后一点|请教讲者/;
const draftPrefix='mindquiz.p02-r01.draft.',draftKey=x=>draftPrefix+x.id,historyKey='mindquiz.p02-r01.history';
const ttl=24*60*60*1000;
await mkdir(out);
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw.chromium.launch({headless:true,args:['--single-process','--no-zygote'],timeout:60000,executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
let site,origin=null,cut=0;
const page=await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce'});
page.setDefaultTimeout(45000);
const errors=[];
page.on('pageerror',err=>errors.push(err.name));
page.on('response',r=>{if(!r.ok())errors.push('HTTP '+r.status())});
page.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)errors.push('external request')});
// Native Storage call-through only. No storage injection or clock manipulation.
await page.addInitScript(()=>{
 const events=[];
 for(const method of ['getItem','setItem','removeItem','clear','key']){
   const native=Storage.prototype[method];
   Storage.prototype[method]=function(...args){
     if(this===localStorage)events.push({method,key:String(args[0]??'')});
     return Reflect.apply(native,this,args);
   };
 }
 Object.defineProperty(window,'reviewTrace',{value:()=>events.splice(0)});
 Object.defineProperty(window,'reviewPeek',{value:()=>({events:events.slice(),started:performance.timeOrigin})});
});
const modal=page.locator('#modal-content');
const button=k=>modal.locator('[data-action="'+k+'"]');
const press=k=>button(k).press('Enter');
const section=page.locator('#history-container');
const entry=x=>section.locator('[data-action=candidate-history][data-record-id="'+x.id+'"]');
const finder=section.locator('[data-action=candidate-find-drafts]');
const panel=page.locator('#mq-draft-results'),items=panel.locator('[data-action=candidate-draft-intro]');
const raw=key=>page.evaluate(k=>localStorage[k]??null,key);
const now=()=>page.evaluate(()=>Date.now());
const trace=()=>page.evaluate(()=>window.reviewTrace());
const writes=e=>['setItem','removeItem','clear'].includes(e.method);
const rows=history=>history?JSON.parse(history):[];
const drafts=new Map();
let history=null;
const historyURL=()=>site.url+'#history-section';
const hidden=()=>page.locator('#test-modal').waitFor({state:'hidden'});
async function capture(tag){
 const file=phase+'-'+tag+'.png';
 const bytes=await page.screenshot({path:resolve(out,file),animations:'disabled',timeout:45000});
 log({file,sha256:sha(bytes)});
}
async function intact(){
 const state=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage[k]])));
 const expected=Object.fromEntries(drafts);
 if(history!==null)expected[historyKey]=history;
 // Do not print the raw choices or timestamps on mismatch.
 assert.deepEqual(Object.keys(state).sort(),Object.keys(expected).sort());
 for(const [k,v] of Object.entries(expected))assert.equal(sha(state[k]),sha(v),'exact '+k);
 const clock=await now();
 for(const value of drafts.values())assert.ok(JSON.parse(value).expiresAt>clock,'unexpired');
}
async function swap(version){
 stage='swap '+version;
 const {root,start,digest,files}=known[version];
 await page.goto('about:blank');
 if(site){const old=site;site=null;await old.close();}
 site=await start({root,port:origin?Number(new URL(origin).port):0});
 if(origin===null)origin=site.origin;
 assert.equal(site.origin,origin);assert.equal(new URL(origin).hostname,'127.0.0.1');
 const pending=assets.map(async file=>{
   const r=await page.waitForResponse(site.origin+'/'+file);
   assert.equal(r.status(),200);assert.equal(r.headers()['cache-control'],'no-store');
   const actual=sha(await r.body());assert.equal(actual,files.get(file).sha256,file);
   return [file,actual];
 });
 const [matched]=await Promise.all([Promise.all(pending),page.goto(historyURL())]);
 await section.locator('h2').waitFor();
 const events=await trace();
 assert.ok(events.every(e=>e.method==='getItem'&&e.key===historyKey));
 assert.equal(await finder.count(),version==='old'?0:1);
 await intact();
 // Also read every declared asset over the live server, separately from page loads.
 const http={};
 for(const [file,expected] of files){
   const resp=await page.request.get(origin+'/'+file,{maxRedirects:0});
   try {
     assert.equal(resp.status(),200,file);assert.equal(resp.headers()['cache-control'],'no-store',file);
     const bytes=await resp.body();assert.equal(bytes.length,expected.bytes,file);
     http[file]=sha(bytes);assert.equal(http[file],expected.sha256,file);
   }finally{await resp.dispose()}
 }
 await intact();
 log({version,manifest:digest,sameOrigin:cut>0,cut:++cut,engine:'chromium',browser:browser.version(),homeDraftReads:0,homeWrites:0,
      matched:Object.fromEntries(matched),http,httpStatus:200,noStore:true});
}
async function openIntro(x){
 await page.goto(site.url+'tests/'+x.id);
 await modal.locator('.mq-intro-main').waitFor();await intact();
}
async function choose(n){
 await modal.locator('[data-option-index="'+(+n-1)+'"]').press('Enter');
 await press('next-question');
}
async function partial(x,tag){
 stage='partial '+tag;
 await openIntro(x);await press('start-test');
 for(const d of x.digits.slice(0,2))await choose(d);
 assert.equal(await modal.locator('[data-quiz-current]').innerText(),'3');
 assert.equal(await button('candidate-draft').isChecked(),false);
 const lower=await now();
 await button('candidate-draft').press('Space');
 await modal.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
 const bytes=await raw(draftKey(x));
 const d=JSON.parse(bytes);
 const upper=await now();
 assert.deepEqual(d.choices,x.choices);assert.equal(d.questionId,x.q+'-03');
 assert.ok(d.expiresAt>=lower+ttl&&d.expiresAt<=upper+ttl,'24h save interval');
 assert.equal(d.contentVersion,x.content);assert.equal(d.scoringVersion,x.scoring);
 drafts.set(draftKey(x),bytes);
 await press('close-modal');
 await page.locator('#quiz-exit-message').filter({hasText:'已保存'}).waitFor();
 await page.locator('[data-confirm=exit]').press('Enter');await hidden();await intact();
 log({partial:tag,test:x.id,answered:2,question:3,ttlHours:24,hash:sha(bytes),expiryProvedAtSave:true,exitUnchanged:true});
}
async function resume(x,tag){
 stage='resume '+tag;
 await button('resume-test').waitFor();
 const count=(await modal.locator('.mq-resume-count').innerText()).replace(/\s+/g,' ');
 assert.ok(count.includes('已答 2 / '+x.digits.length+' 题 · 回到第 3 题'));
 await intact();await press('resume-test');
 assert.equal(await modal.locator('[data-quiz-answered]').innerText(),'2');
 assert.equal(await modal.locator('[data-quiz-current]').innerText(),'3');
 assert.equal(await button('candidate-draft').isChecked(),true);
 await intact();await capture(tag+'-resumed');
 log({tag,resumedAt:3,answered:2,consent:true,draftBytesUnchanged:true,hash:sha(drafts.get(draftKey(x))),expiryUnchanged:true,summaryBytesUnchanged:true});
}
async function clearDraft(x){
 stage='discard '+x.id;
 await trace();
 await button('candidate-draft').press('Space');
 await modal.locator('[data-candidate-draft-status]').filter({hasText:'已清除本机草稿'}).waitFor();
 const events=(await trace()).filter(writes);
 assert.deepEqual(events,[{method:'removeItem',key:draftKey(x)}]);
 drafts.delete(draftKey(x));await intact();
 await page.goto(historyURL());await finder.waitFor();await finder.press('Enter');
 if(!drafts.size)await page.locator('#mq-draft-message').filter({hasText:'没有可续答的进度'}).waitFor();
 else await items.first().waitFor();
 assert.deepEqual(await items.allInnerTexts(),[voice,team].filter(k=>drafts.has(draftKey(k))).map(k=>k.name));
 assert.equal(await section.locator('[data-action=candidate-history]').count(),rows(history).length);
 await intact();await capture('cleared-'+x.q);
 log({discarded:x.id,otherDraftKept:drafts.size,historyRows:rows(history).length,draftWrites:events.length,historyBytesUnchanged:true});
}
async function complete(x,upgrade){
 const rev=upgrade?x.next:x.old;
 stage='complete v'+rev;
 for(const d of x.digits.slice(upgrade?2:0))await choose(d);
 const result=modal.locator('[data-result-key='+x.winner+']');
 await result.waitFor();
 assert.equal(await modal.locator('[data-result-key]').count(),1);
 assert.match(await result.locator('.mq-score-note').innerText(),new RegExp(x.score+' 分'));
 drafts.delete(draftKey(x));await intact();
 const line=result.locator('.mq-action-note p');
 const menu=result.locator('select');
 let heading=null,lead=null;
 if(x===voice){
   heading=await modal.locator('.mq-report-heading h2').innerText();
   lead=await modal.locator('.mq-report-heading .mq-lead').innerText();
   assert.equal(heading,upgrade?'找个机会私下说':'先听清彼此需求');
   assert.equal(lead,upgrade?'第 2、5、6 题，你选择私下商量怎么核对数字、说明礼物是否用得上、请教讲者。':'先确认对方需要什么');
   await capture('heading-v'+rev);
 }
 if(x===team&&!upgrade){
   assert.equal(await menu.count(),0);assert.equal(await line.innerText(),x.generic);
 }else{
   assert.deepEqual(await menu.locator('option').evaluateAll(opts=>opts.map(o=>o.value)),x.options);
   await menu.selectOption(x.options.at(-1));
   assert.match(await line.innerText(),x.line);
 }
 await line.evaluate(e=>e.scrollIntoView({block:'center'}));await capture('report-v'+rev);
 let prompts=0;
 if(upgrade){
   page.once('dialog',d=>{prompts++;return d.dismiss()});
   await press('candidate-save');await intact();
   page.once('dialog',d=>{prompts++;return d.accept()});
 }
 await press('candidate-save');await page.getByRole('button',{name:'已保存摘要'}).waitFor();
 assert.equal(prompts,upgrade?2:0);
 const bytes=await raw(historyKey);
 const [record,...others]=rows(bytes);
 assert.deepEqual(others,rows(history).filter(r=>r.testId!==x.id));
 assert.deepEqual(Object.keys(record).sort(),['completedAt','testId','testName','version','winners']);
 assert.equal(record.testId,x.id);assert.equal(record.testName,x.name);
 assert.deepEqual(record.version,{content:x.content,scoring:x.scoring,report:x.prefix+rev});
 assert.deepEqual(record.winners,[{key:x.winner,name:x.title}]);
 assert.doesNotMatch(bytes,privateText);
 history=bytes;await intact();
 log({report:rev,sheet:x.digits,winner:x.winner,score:x.score,heading,lead,declinedThenAccepted:prompts===2,historyCount:others.length+1,
      summaryHash:sha(bytes),otherRowsPreserved:true,personalNoteInSummary:false});
}
async function reviewHistory(x,tag,legacy=false){
 stage='read '+tag;
 const record=rows(history).find(r=>r.testId===x.id);
 await intact();await trace();
 assert.equal(await entry(x).count(),1);
 assert.ok(await entry(x).isVisible());await entry(x).press('Enter');
 const reader=modal.locator('.mq-history-reader');await reader.waitFor();
 assert.equal((await reader.locator('h2').innerText()).trim(),x.title);
 assert.ok((await reader.innerText()).includes(x.name));
 const versions=reader.locator('.mq-versions');
 await versions.locator('summary').press('Enter');
 const displayed=await versions.innerText();
 for(const v of Object.values(record.version))assert.ok(displayed.includes(v));
 const actions=reader.locator('[data-history-practice]');
 const actionCount=await actions.count();
 if(actionCount)await actions.first().press('Enter');
 const visible=await reader.innerText();
 const genericVisible=visible.includes(x.generic);
 assert.equal(await reader.locator('.mq-breakdown,[data-result-key]').count(),0);
 await capture(tag+'-history');
 const mutations=(await trace()).filter(writes);
 log({tag,reportRead:record.version.report,rowListed:true,readerOpened:true,titleMatches:true,testNameMatches:true,versionShown:true,
      actionCount,genericVisible,personalTextVisible:privateText.test(visible),summaryHash:sha(history),
      draftHash:drafts.has(draftKey(x))?sha(drafts.get(draftKey(x))):null,writes:mutations.length,
      historyBytesPreserved:(await raw(historyKey))===history,draftBytesPreserved:(await raw(draftKey(x)))===(drafts.get(draftKey(x))??null)});
 assert.equal(mutations.length,0);await intact();assert.doesNotMatch(visible,privateText);
 assert.equal(actionCount,legacy?0:1);assert.equal(genericVisible,!legacy);
 await press('close-modal');await hidden();await intact();
}
async function lookup(x,tag){
 stage='lookup '+tag;
 if(tag==='pair'){
   // Exiting a direct test returns to /candidate/ using replaceState. Recreate
   // the original hash-only navigation and prove where its older events came from.
   assert.equal(page.url(),site.url);
   const before=await page.evaluate(()=>window.reviewPeek());
   assert.deepEqual(before.events.filter(writes),[{method:'setItem',key:draftKey(x)}]);
   const response=await page.goto(historyURL());
   const after=await page.evaluate(()=>window.reviewPeek());
   assert.equal(response,null);assert.equal(after.started,before.started);
   assert.deepEqual(after.events.slice(0,before.events.length),before.events);
   const delta=after.events.slice(before.events.length);
   assert.ok(delta.every(e=>e.method==='getItem'&&e.key===historyKey));
   assert.ok(after.events.some(e=>e.method==='setItem'&&e.key===draftKey(x)));
   await intact();
   log({hashOnly:true,documentReused:true,earlierDraftWrites:1,priorEvents:before.events.length,
        combinedEvents:after.events.length,newHistoryReads:delta.length,newDraftReads:0,newWrites:0});
 }
 // Require a full navigation for every home-start assertion, including the pair.
 await page.goto('about:blank');
 const home=await page.goto(historyURL());
 assert.equal(home.status(),200);await finder.waitFor();
 assert.equal(await finder.getAttribute('aria-expanded'),'false');
 assert.equal(await panel.textContent(),'');assert.equal(await items.count(),0);await intact();
 const initial=await trace();assert.ok(initial.length>0);assert.ok(initial.every(e=>e.method==='getItem'&&e.key===historyKey));
 const reads=[];
 const names=[voice,team].filter(k=>drafts.has(draftKey(k))).map(k=>k.name);
 for(const method of ['Enter','Space']){
   await finder.press(method);await items.first().waitFor();
   assert.equal(await finder.getAttribute('aria-expanded'),'true');
   assert.deepEqual(await items.allInnerTexts(),names);
   assert.equal((await panel.innerText()).replace(/\s/g,''),names.join(''));
   await intact();
   const events=await trace();assert.deepEqual(events,catalog.map(id=>({method:'getItem',key:draftPrefix+id})));
   reads.push(events.length);
   if(method==='Enter'){
     await finder.press('Escape');assert.equal(await items.count(),0);assert.equal(await panel.textContent(),'');
     assert.equal(await finder.getAttribute('aria-expanded'),'false');assert.deepEqual(await trace(),[]);await intact();
   }
 }
 const target=items.filter({hasText:x.name});await target.scrollIntoViewIfNeeded();
 await capture(tag+'-found');await target.press('Enter');await button('resume-test').waitFor();
 assert.equal(await modal.locator('#test-modal-title').innerText(),x.name);
 assert.equal(await items.count(),0);await intact();
 const events=await trace();assert.ok(events.length>=2&&events.every(e=>e.method==='getItem'&&e.key===draftKey(x)));
 log({lookup:tag,newDocument:true,homeHistoryReads:initial.length,homeDraftReads:0,explicitReads:reads,writes:0,nameOnly:true,count:names.length,collapsed:true,
      introRechecked:true,bytesUnchanged:true,expiryUnchanged:true});
}
async function round(x){
 phase=x===team?'team':'voice';
 await swap('old');
 await openIntro(x);await press('start-test');await complete(x,false);await partial(x,'prior');
 await swap('candidate');
 await reviewHistory(x,'candidate-v'+x.old);
 await lookup(x,'from-v'+x.old);await resume(x,'from-v'+x.old);await complete(x,true);
 await partial(x,'upgraded');
 await swap('old');
 await reviewHistory(x,'old-v'+x.next,true);
 await openIntro(x);await resume(x,'old-v'+x.next);
 await swap('candidate');
 await reviewHistory(x,'return-v'+x.next);
 await lookup(x,'return-v'+x.next);await resume(x,'return-v'+x.next);
 await clearDraft(x);
 assert.deepEqual(errors,[]);
 log({round:'pass',historyCount:rows(history).length,remainingDrafts:drafts.size});
}
async function singleRemoval(teamHistory){
 phase='isolation';
 await partial(team,'team-pair');await partial(voice,'voice-pair');
 await lookup(voice,'pair');await resume(voice,'pair');
 await clearDraft(voice);assert.equal(drafts.size,1);
 await finder.press('Escape');
 const remove=section.locator('li').filter({has:page.locator('[data-record-id="'+voice.id+'"]')}).locator('[data-action=candidate-remove-one]');
 const cancel=section.locator('[data-action=candidate-remove-cancel]');
 const confirm=section.locator('[data-action=candidate-remove-confirm]');
 stage='delete single summary';
 await trace();
 for(const action of ['cancel','remove']){
   await remove.press('Enter');await cancel.waitFor();
   assert.ok((await section.locator('#mq-remove-question').innerText()).includes(voice.title));
   assert.ok(await cancel.evaluate(e=>document.activeElement===e));await intact();
   if(action==='cancel'){
     await cancel.press('Enter');await confirm.waitFor({state:'hidden'});await intact();
     assert.deepEqual((await trace()).filter(writes),[]);
   }else{
     await confirm.press('Enter');await entry(voice).waitFor({state:'hidden'});await entry(team).waitFor();
     assert.deepEqual((await trace()).filter(writes),[{method:'setItem',key:historyKey}]);
   }
 }
 history=teamHistory;await intact();
 assert.equal(await section.locator('[data-action=candidate-remove-one]').count(),0);
 await capture('team-retained');
 log({removedSummary:voice.id,retainedSummary:team.id,retainedSummaryHash:sha(teamHistory),retainedDraftHash:sha(drafts.get(draftKey(team))),
      exactOriginalSummary:true,cancelNoWrites:true,historyWrites:1});
 await reviewHistory(team,'only-team');await lookup(team,'only-team');await resume(team,'only-team');await clearDraft(team);
}
try{
 await round(team);
 const teamHistory=history;
 await round(voice);
 assert.deepEqual(rows(history).slice(1),rows(teamHistory));
 await singleRemoval(teamHistory);
 await intact();assert.deepEqual(errors,[]);
 for(const v of Object.values(known))clean(v);
 log({result:'pass',swaps:cut,sameOrigin:true,singlePage:true,ttlHours:24,remainingDrafts:drafts.size,
      retainedSummaryHash:sha(history),cleanSources:true,errors});
}catch(e){log({result:'failed',stage,type:e.name});throw e}
finally{await browser.close();if(site)await site.close()}
