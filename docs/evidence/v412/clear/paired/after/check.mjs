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

mkdirSync(out,{recursive:true});
note({engine,version:browser.version(),source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),
 manifest:createHash('sha256').update(readFileSync(join(root,'artifact-manifest.json'))).digest('hex')});
const id='meeting-role',draft='mindquiz.p02-r01.draft.'+id,history='mindquiz.p02-r01.history';
async function run(op) {
const touch=op==='touch-third',viewport={width:568,height:320};
const c=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,locale:'zh-CN',reducedMotion:'reduce'});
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
  const measure=n=>{
    if(!n)return null;
    const {top,bottom,left,right}=n.getBoundingClientRect();
    const x=Math.round((left+right)/2),y=Math.round((top+bottom)/2);
    return {y:[Math.round(top),Math.round(bottom)],center:[x,y],visible:left>=-1&&right<=innerWidth+1&&top>=-1&&bottom<=innerHeight+1&&n.contains(document.elementFromPoint(x,y))};
  };
  const geometry={box:measure(get('[data-action=candidate-draft]')),label:measure(get('.mq-draft label')),receipt:measure(get('[data-candidate-draft-status]')),retry:measure(get('[data-action=retry-draft-clear]')),warning:measure(get('[data-draft-clear-warning]')),scroll:m.scrollTop,x:m.scrollWidth-m.clientWidth};
  return {geometry,focusOnReceipt:document.activeElement===get('[data-candidate-draft-status]'),font:getComputedStyle(document.documentElement).fontSize,events:window.events.splice(0),q:text('[data-quiz-current]'),answered:text('[data-quiz-answered]'),draftChecked:get('[data-action=candidate-draft]')?.checked,
    status:Array.from(m.querySelectorAll('[role=status]')).map(n=>n.innerText),hint:text('#candidate-draft-hint')||text('.mq-report-tools .mq-save-hint'),
    failure:/未允许|仍在|暂时无法|清除失败|未能清除|无法清除|没有清除|未清除/.test(m.innerText),
    resume:text('.mq-resume-count'),hasRetry:Array.from(m.querySelectorAll('button,a[href]')).some(n=>n.getClientRects().length&&/清除|重试|移除草稿/.test(n.innerText)),
    controls,screenTitle:text('.mq-report-heading h2'),writes:window.writes,removals:window.removals,rejected:window.rejected,
    sameDraft:data!==null&&data===raw,draftAnswers:data?Object.keys(JSON.parse(data).choices).length:0,
    summaryRows:summary?JSON.parse(summary).length:0,focus:document.activeElement?.dataset.action||document.activeElement.id||document.activeElement.tagName};
 },[draft,history,saved]);
 const file=engine+'-'+op+'-'+stage+'.png';
 note({op,stage,...r,file:ss?file:undefined});if(ss)await p.screenshot({path:join(out,file),animations:'disabled'});
 return r;
}
try{
 await p.goto(site.url);await card.waitFor();assert.equal(await read(),null);
 await p.evaluate(key=>{
   window.events=[];
  for(const kind of ['pointerdown','change','keydown','click'])document.addEventListener(kind,e=>{
    if(!window.watch)return;
    window.events.push({kind,action:e.target.dataset.action||e.target.tagName,code:e.code,repeat:e.repeat,at:e.timeStamp,x:e.clientX,y:e.clientY,trusted:e.isTrusted,check:e.target.checked});
  },true);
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
 await p.evaluate(()=>document.documentElement.style.fontSize='200%');
 await card.press('Enter');await enter('start-test');
 const answers='14';
 for(let i=0;i<2;i++){
   await q(i+1);const pick=Number(answers[i]);await chosen(pick).press('Enter');await checkSelected(pick);
   if(i===1){
     await el('next-question').focus();await p.keyboard.press('Tab');
     assert.ok(await el('candidate-draft').evaluate(n=>document.activeElement===n));
     await p.keyboard.press('Space');await status.filter({hasText:'本机已保存进度'}).waitFor();
     saved=await read();assert.equal(Object.keys(JSON.parse(saved).choices).length,2);
     const on=await observe('saved',false);assert.equal(on.writes,1);assert.ok(on.draftChecked);
     await p.evaluate(()=>{window.blockNext=true;window.watch=true});
     if(touch){
       const target=on.geometry.box.center;
       await p.touchscreen.tap(...target);
     }else await p.keyboard.press('Space');
     await p.waitForTimeout(180);
     const off=await observe('refused');assert.equal(off.font,'32px');
     assert.ok(off.geometry.box.visible&&off.geometry.retry.visible&&off.geometry.receipt.visible);
     assert.ok(!off.draftChecked&&off.failure&&off.sameDraft&&off.hasRetry);
     assert.deepEqual([off.rejected,off.removals,off.writes],[1,1,1]);
     await p.evaluate(()=>window.watch=false);
     await enter('next-question');await q(3);await chosen(2).press('Enter');
     await el('next-question').focus();await p.keyboard.press('Tab');await p.keyboard.press('Tab');
     const at=await observe('third');
     assert.equal(at.focus,'retry-draft-clear');assert.equal(at.draftAnswers,2);assert.equal(at.answered,'3');
     assert.ok(at.geometry.retry.visible&&at.geometry.receipt.visible&&at.geometry.x===0);
     await p.evaluate(()=>window.watch=true);
     const pos=at.geometry.retry.center;
     const activate=()=>touch?p.touchscreen.tap(...pos):p.keyboard.press(op==='single-enter'?'Enter':'Space');
     await activate();await p.waitForTimeout(180);
     if(op!=='single-enter'){await activate();await p.waitForTimeout(180)}
     const after=await observe('result');assert.equal(after.q,'3');await checkSelected(2);
     const bytes=await read(),third=bytes?Object.keys(JSON.parse(bytes).choices).length===3:false;
     const trusted=after.events.filter(e=>e.trusted&&e.kind===(touch?'pointerdown':'keydown'));
     note({op,stage:'result-count',activeAtEnd:after.focus,storedThird:third,interval:trusted.length>1?trusted[1].at-trusted[0].at:null,errors});
     assert.ok(!third&&bytes===null&&!after.draftChecked&&after.writes===1&&after.removals===2&&after.rejected===1);
     assert.ok(!after.hasRetry&&after.geometry.receipt.visible&&after.geometry.x===0);
     assert.ok(trusted.every(e=>e.trusted&&!e.repeat));
     assert.equal(trusted.length,op==='single-enter'?1:2);
     if(!touch)assert.ok(after.focusOnReceipt,'receipt focus after retry');
     if(op==='single-enter'){
       await p.keyboard.press('Shift+Tab');const offAgain=await observe('reverse');
       assert.ok(!offAgain.draftChecked&&offAgain.focus==='candidate-draft'&&offAgain.geometry.box.visible);
       await p.keyboard.press('Space');await status.filter({hasText:'本机已保存进度'}).waitFor();
       const onAgain=await observe('explicit');
       assert.ok(onAgain.draftChecked&&onAgain.writes===2&&onAgain.draftAnswers===3&&onAgain.geometry.receipt.visible);
     }
     await p.goBack();await p.locator('#test-modal.hidden').waitFor({state:'attached'});await p.goForward();
     if(op==='single-enter'){
       await enter('resume-test');await q(3);await checkSelected(2);
       const kept=await observe('confirmed-third',false);assert.equal(kept.answered,'3');
     }else{
       await enter('start-test');await q(1);
       const clean=await observe('clean-return',false);
       assert.equal(clean.answered,'0');assert.equal(await read(),null);
     }
     assert.deepEqual(errors,[]);note({op,verified:true,explicitSave:op==='single-enter',errors});return;
   }
   await enter('next-question');
 }
}finally{await c.close()}
}
try{for(const op of ['space-third','single-enter','touch-third'])if(!process.argv[6]||process.argv[6]===op)await run(op)}
finally{await browser.close();await site.close()}
