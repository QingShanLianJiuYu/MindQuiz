import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const [source,root,out,engine='chromium',filter='']=process.argv.slice(2);
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const internal=root.endsWith('v32');
const old=execFileSync('git',['-C',source,'rev-parse','HEAD'],{encoding:'utf8'}).trim().startsWith('e5d580d');
const scripts=pathToFileURL(resolve(source,'scripts')+'/');
const site=internal?await(await import(new URL('serve-internal-candidate.mjs',scripts))).startInternalCandidate(resolve(root),{profile:'v32'}):await(await import(new URL('serve-candidate-artifact.mjs',scripts))).startCandidateArtifact({root:resolve(root)});
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const note=x=>console.log(JSON.stringify(x));
const git=(...args)=>execFileSync('git',['-C',source,...args],{encoding:'utf8'}).trim();
mkdirSync(out,{recursive:true});
note({engine,version:browser.version(),internal,source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),
 manifest:createHash('sha256').update(readFileSync(join(root,internal?'internal-manifest.json':'artifact-manifest.json'))).digest('hex')});
const port={width:320,height:568},land={width:568,height:320};
const action=(p,n)=>p.locator('#modal-content [data-action="'+n+'"]').first();
const current=p=>p.locator('[data-quiz-current]').innerText();
const step=(p,k='Enter')=>p.keyboard.press(k);
const wait=p=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))});
const status=p=>p.locator('[data-candidate-draft-status]');
const tab=async(p,n)=>{const target=action(p,n);await target.waitFor();for(let i=0;i<14;i++){if(await target.evaluate(n=>n===document.activeElement))return;await step(p,'Tab')}throw new Error('Tab failed '+n)};
async function run(id,op,font,viewport){
 const ctx=await browser.newContext({viewport,locale:'zh-CN',reducedMotion:'reduce'});
 ctx.setDefaultTimeout(10000);const errors=[];
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort());
 const key='mindquiz.p02-r01.draft.'+id;
 const read=p=>p.evaluate(k=>localStorage.getItem(k),key);
 const row=(stage,props)=>note({id,op,stage,...props});
 const start=async()=>{
   const p=await ctx.newPage();await p.goto(site.origin+'/candidate/');
   const card=p.locator('.mq-test[data-test-id="'+id+'"]').first();await card.waitFor();
   await p.evaluate(font=>document.documentElement.style.fontSize=font+'%',font);
   await card.press('Enter');await p.locator('#modal-content .mq-save-hint').waitFor();
   return p;
 };
 const shot=async(p,stage,capture=false)=>{
   await wait(p);
   const r=await p.evaluate(()=>{
     const el=s=>document.querySelector(s),modal=el('#modal-content'),active=document.activeElement,box=el('.confirm-box');
     const check=node=>{
       if(!node)return null;
       const {left,top,right,bottom}=node.getBoundingClientRect();
       const parent=node.closest('.confirm-box')||modal;
       const wrap=parent.getBoundingClientRect();
       const y1=Math.max(top,wrap.top,0),y2=Math.min(bottom,wrap.bottom,innerHeight);
       return {y:[Math.round(top),Math.round(bottom)],shown:Math.max(0,Math.round(y2-y1)),height:Math.round(bottom-top),xFit:left>=-1&&right<=innerWidth+1,
         hit:y1<y2&&node.contains(document.elementFromPoint((left+right)/2,(y1+y2)/2))};
     };
     const get=s=>el(s)?.innerText;
     return {size:[innerWidth,innerHeight],font:getComputedStyle(document.documentElement).fontSize,
       x:[document.documentElement.scrollWidth-innerWidth,modal.scrollWidth-modal.clientWidth,box?box.scrollWidth-box.clientWidth:0],
       f:active.dataset.action||active.dataset.confirm||active.id||active.tagName,focus:check(active),scroll:[modal.scrollTop,box?.scrollTop],
       hint:get('.mq-save-hint')||get('#candidate-question-hint'),hintY:check(el('.mq-save-hint')||el('#candidate-question-hint')),
       group:el('.mq-options')?.getAttribute('aria-describedby'),draftHelp:get('#candidate-draft-hint'),checked:el('[data-action=candidate-draft]')?.checked,
       receipt:get('[data-candidate-draft-status]'),receiptY:check(el('[data-candidate-draft-status]')),
       warning:get('#quiz-exit-message'),warningY:check(el('#quiz-exit-message')),exit:get('[data-confirm=exit]'),
       selected:el('[data-option-index][aria-pressed=true]')?.dataset.optionIndex,
       answered:get('[data-quiz-answered]'),notice:get('.mq-intro-main .mq-notice')};
   });
   const file=[engine,internal?'v32':'five',op,stage].join('-')+'.png';
   row(stage,{...r,file:capture?file:undefined});
   if(capture)await p.screenshot({path:join(out,file),animations:'disabled'});
   assert.equal(r.font,font===200?'32px':'16px');
   return r;
 };
 const rotate=async(p,view)=>{await p.setViewportSize(view);await p.waitForFunction(v=>innerWidth===v.width&&innerHeight===v.height,view);await p.waitForTimeout(150)};
 try {
  const localOnly=['private','twilight'].includes(op);
  const a=await start();const first=await shot(a,'intro');
  assert.match(first.hint,localOnly?/只在当前页面/:old?/主动保存/:/浏览器后退.*丢失/);
  await tab(a,'start-test');await shot(a,'start',true);await step(a);await action(a,'next-question').waitFor();
  await shot(a,'q1');await step(a,'1');await tab(a,'next-question');await step(a);
  await a.locator('[data-quiz-current]').filter({hasText:'2'}).waitFor();const q=await shot(a,'q2',true);
  await step(a,'2');
  if(localOnly){
    assert.equal(await action(a,'candidate-draft').count(),0);
    await step(a,'Escape');await a.locator('.confirm-dialog').waitFor();
    const exit=await shot(a,'exit',true);
    assert.doesNotMatch(exit.warning,/已保存的进度|介绍页|续答/);
    assert.match(exit.warning,/退出.*丢失/);
    assert.match(q.hint,/上一题.*浏览器后退/);
    await step(a,'Escape');
    await a.goBack();await a.locator('#test-modal.hidden').waitFor({state:'attached'});await a.goForward();
    await action(a,'start-test').press('Enter');await a.locator('[data-quiz-current]').waitFor();
    assert.equal(await current(a),'1');assert.equal(await a.locator('[data-quiz-answered]').innerText(),'0');
    assert.equal(await a.evaluate(()=>localStorage.length),0);
    return row('verified',{backFresh:true,noDraft:true,errors});
  }
  await tab(a,'candidate-draft');const ready=await shot(a,'unchecked');
  assert.equal(ready.selected,'1');assert.equal(ready.checked,false);assert.equal(await read(a),null);
  if(op==='plain'){
    await a.goBack();await a.locator('#test-modal.hidden').waitFor({state:'attached'});await a.goForward();await action(a,'start-test').waitFor();
    await action(a,'start-test').press('Enter');await a.locator('[data-quiz-current]').waitFor();
    assert.equal(await current(a),'1');assert.equal(await a.locator('[data-quiz-answered]').innerText(),'0');
    return row('verified',{backFresh:true,errors});
  }
  await step(a,'Space');await status(a).filter({hasText:'本机已保存进度'}).waitFor();const saved=await read(a);assert.ok(saved);
  const ok=await shot(a,'saved',true);assert.equal(ok.checked,true);
  for(const point of [ok.focus,ok.receiptY])assert.ok(point.hit&&point.shown===point.height);
  if(op==='clear'){
    await rotate(a,land);await shot(a,'rotate-draft',true);
    await step(a,'Escape');await a.locator('.confirm-dialog').waitFor();const d=await shot(a,'opened',true);
    assert.equal(d.f,'cancel');assert.match(d.warning,/可以在测试介绍页继续/);
    await step(a,'Tab');await shot(a,'confirm',true);
    await a.evaluate(k=>{window.changed=false;window.addEventListener('storage',e=>{if(e.isTrusted&&e.key===k&&e.newValue===null&&e.storageArea===localStorage)window.changed=true})},key);
    const b=await start();await tab(b,'resume-test');await shot(b,'resume',true);await step(b);
    await action(b,'candidate-draft').waitFor();assert.equal(await current(b),'2');await tab(b,'candidate-draft');
    await step(b,'Space');await status(b).filter({hasText:'已清除本机草稿'}).waitFor();
    await a.waitForFunction(()=>window.changed);await a.bringToFront();
    const changed=await shot(a,'changed',true);assert.equal(changed.f,'exit');assert.equal(changed.checked,false);
    assert.match(changed.warning,/丢失/);assert.match(changed.receipt,/停止保存/);assert.equal(await read(a),null);
    await step(a);const reconsider=await shot(a,'second-decision',true);assert.equal(reconsider.f,'cancel');assert.equal(reconsider.exit,'放弃并退出');
    await step(a);const stay=await shot(a,'stay',true);assert.equal(stay.f,'candidate-draft');assert.equal(stay.selected,'1');
    await step(a,'Escape');await a.locator('.confirm-dialog').waitFor();await step(a,'Tab');await step(a);
  }else{
    await a.evaluate(k=>{
      const real=Storage.prototype.setItem;window.blocks=0;
      Storage.prototype.setItem=function(key,...args){if(this===localStorage&&k===key){window.blocks++;throw new DOMException('QA mock','QuotaExceededError')}return real.call(this,key,...args)};
    },key);
    await step(a,'1');await status(a).filter({hasText:'不能保存'}).waitFor();
    const failure=await shot(a,'failed',true);assert.equal(failure.checked,false);
    for(const point of [failure.focus,failure.receiptY])assert.ok(point.hit&&point.shown===point.height);assert.equal(failure.selected,'0');assert.ok(await a.evaluate(()=>window.blocks>0));
    assert.equal(await read(a),saved);
    await step(a,'Escape');await a.locator('.confirm-dialog').waitFor();
    const d=await shot(a,'exit',true);assert.match(d.warning,old?/未保存.*丢失/:/未保存.*丢失.*如有已保存/);assert.equal(d.f,'cancel');
    await step(a,'Tab');await shot(a,'confirm',true);
    await step(a,'Home');await a.waitForTimeout(400);await shot(a,'home',true);await step(a);
  }
  await a.locator('#test-modal.hidden').waitFor({state:'attached'});
  await a.goForward();const next=op==='clear'?'start-test':'resume-test';await action(a,next).waitFor();
  await tab(a,next);await shot(a,'reopen',true);await step(a);await action(a,'candidate-draft').waitFor();
  const back=await shot(a,'returned',true);assert.equal(await current(a),op==='clear'?'1':'2');
  assert.equal(back.selected,op==='clear'?undefined:'1');assert.equal(back.checked,op!=='clear');
  assert.equal(await read(a),op==='clear'?null:saved);assert.deepEqual(errors,[]);
  row('verified',{stored:op!=='clear',errors});
 }finally{await ctx.close()}
}
try {
 for(const [op,font,size,id] of [['clear',200,port,'meeting-role'],['failure',200,land,'spirit-animal'],['plain',100,land,'meeting-role'],...(internal?[['private',100,land,'relationship-plans'],['twilight',100,land,'twilight-station-story']]:[])])if(!filter||filter===op)await run(id,op,font,size);
}finally{await browser.close();await site.close()}
