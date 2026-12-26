import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const [source,root,out,engine='chromium']=process.argv.slice(2);
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const {startCandidateArtifact}=await import(pathToFileURL(resolve(source,'scripts/serve-candidate-artifact.mjs')));
const site=await startCandidateArtifact({root:resolve(root)});
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const note=x=>console.log(JSON.stringify(x));
const git=(...args)=>execFileSync('git',['-C',source,...args],{encoding:'utf8'}).trim();
const viewport={width:390,height:844};
mkdirSync(out,{recursive:true});
note({engine,version:browser.version(),source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),viewport,
 manifest:createHash('sha256').update(readFileSync(join(root,'artifact-manifest.json'))).digest('hex')});
const id='meeting-role',draft='mindquiz.p02-r01.draft.'+id,history='mindquiz.p02-r01.history';
const c=await browser.newContext({viewport,locale:'zh-CN',reducedMotion:'reduce'});
c.setDefaultTimeout(18000);const errors=[];
await c.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort());
const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
const read=(k=draft)=>p.evaluate(key=>localStorage.getItem(key),k);
const el=n=>p.locator('#modal-content [data-action="'+n+'"]').first();
const enter=n=>el(n).press('Enter');
const card=p.locator('.mq-test[data-test-id="'+id+'"]');
const status=p.locator('[data-candidate-draft-status]');
const chosen=n=>p.locator('[data-option-index="'+(n-1)+'"]');
const checkSelected=async n=>assert.equal(await chosen(n).getAttribute('aria-pressed'),'true');
const q=async n=>p.locator('[data-quiz-current]').filter({hasText:String(n)}).waitFor();
let saved;
async function observe(stage,ss=true){
 await p.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))});
 const r=await p.evaluate(([dk,hk,raw])=>{
  const m=document.getElementById('modal-content'),get=s=>m.querySelector(s),text=s=>get(s)?.innerText;
  const data=localStorage.getItem(dk),summary=localStorage.getItem(hk);
  const controls=Array.from(m.querySelectorAll('button,input,a[href]')).filter(n=>n.getClientRects().length&&!n.disabled)
   .map(n=>n.dataset.action||n.getAttribute('aria-label')||n.innerText);
  return {q:text('[data-quiz-current]'),answered:text('[data-quiz-answered]'),draftChecked:get('[data-action=candidate-draft]')?.checked,
    status:Array.from(m.querySelectorAll('[role=status]')).map(n=>n.innerText),hint:text('#candidate-draft-hint')||text('.mq-report-tools .mq-save-hint'),
    failure:/未允许|仍在|暂时无法|清除失败|未能清除|无法清除|没有清除|未清除/.test(m.innerText),
    resume:text('.mq-resume-count'),hasRetry:Array.from(m.querySelectorAll('button,a[href]')).some(n=>n.getClientRects().length&&/清除|重试|移除草稿/.test(n.innerText)),
    controls,screenTitle:text('.mq-report-heading h2'),writes:window.writes,removals:window.removals,rejected:window.rejected,
    sameDraft:data!==null&&data===raw,draftAnswers:data?Object.keys(JSON.parse(data).choices).length:0,
    summaryRows:summary?JSON.parse(summary).length:0,focus:document.activeElement?.dataset.action||document.activeElement.id||document.activeElement.tagName};
 },[draft,history,saved]);
 const file=engine+'-'+stage+'.png';
 note({stage,...r,file:ss?file:undefined});if(ss)await p.screenshot({path:join(out,file),animations:'disabled'});
 return r;
}
try{
 await p.goto(site.url);await card.waitFor();assert.equal(await read(),null);
 await p.evaluate(key=>{
   const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
   window.writes=window.removals=window.rejected=0;
   Storage.prototype.setItem=function(k,val){
     if(this===localStorage&&k===key)window.writes++;
     return set.call(this,k,val);
   };
   Storage.prototype.removeItem=function(k){
     if(this===localStorage&&k===key){
       window.removals++;
       if(window.blockNext){window.blockNext=false;window.rejected++;throw new DOMException('QA one-shot','SecurityError')}
     }
     return remove.call(this,k);
   };
 },draft);
 await card.press('Enter');await enter('start-test');
 const answers='14253';
 for(let i=0;i<5;i++){
   await q(i+1);const pick=Number(answers[i]);await chosen(pick).press('Enter');await checkSelected(pick);
   if(i===1){
     await el('candidate-draft').press('Space');await status.filter({hasText:'本机已保存进度'}).waitFor();
     saved=await read();assert.equal(Object.keys(JSON.parse(saved).choices).length,2);
     const on=await observe('saved',false);assert.equal(on.writes,1);assert.ok(on.draftChecked);
     await p.evaluate(()=>window.blockNext=true);await p.keyboard.press('Space');
     await status.filter({hasText:'未允许清除'}).waitFor();const off=await observe('refused');
     assert.ok(!off.draftChecked&&off.failure&&off.sameDraft&&!off.hasRetry);
     assert.deepEqual([off.rejected,off.removals,off.writes],[1,1,1]);
   }
   if(i>=2){
     const pending=await observe('question-'+(i+1),false);
     assert.ok(pending.sameDraft&&!pending.hasRetry&&pending.failure&&!pending.draftChecked);
   }
   await enter('next-question');
 }
 await el('candidate-save').waitFor();await el('candidate-save').focus();
 const r=await observe('report');assert.ok(r.sameDraft&&!r.failure&&!r.hasRetry);assert.equal(r.summaryRows,0);
 await enter('candidate-save');await p.locator('.mq-report-tools [role=status]').filter({hasText:'已保存结果摘要'}).waitFor();
 const summary=await read(history);assert.equal(JSON.parse(summary)[0].testId,id);
 const h=await observe('summary');assert.equal(h.summaryRows,1);assert.ok(!h.failure&&h.sameDraft&&!h.hasRetry);
 await enter('close-modal');await p.locator('#test-modal.hidden').waitFor({state:'attached'});
 await card.press('Enter');await el('resume-test').waitFor();const intro=await observe('intro');
 assert.ok(intro.sameDraft&&intro.hasRetry&&!intro.failure);assert.match(intro.resume,/已答\s*2\s*\/\s*5/);
 await enter('resume-test');await q(2);await checkSelected(4);
 const again=await observe('old-return');assert.equal(again.answered,'2');assert.ok(again.sameDraft&&again.draftChecked&&!again.failure);
 assert.deepEqual([again.writes,again.removals,again.rejected],[1,1,1]);
 await p.goBack();await p.locator('#test-modal.hidden').waitFor({state:'attached'});await p.goForward();
 await enter('restart-test');await q(1);
 const clean=await observe('intro-clear',false);assert.equal(await read(),null);assert.equal(await read(history),summary);assert.equal(clean.answered,'0');
 assert.deepEqual([clean.writes,clean.removals,clean.rejected],[1,2,1]);assert.deepEqual(errors,[]);
 note({verified:true,errors,oldDraftReopened:true,explicitIntroClearNoRewrite:true,summaryUnchanged:true});
}finally{await c.close();await browser.close();await site.close()}
