import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync,readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const [root,out,engine='chromium',mode='before']=process.argv.slice(2);
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const site=await startCandidateArtifact({root:resolve(root)});
const note=x=>console.log(JSON.stringify(x));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const viewport={width:320,height:568};
const route='/candidate/';
const action=(p,n)=>p.locator('[data-action="'+n+'"]').first();
const press=(p,n)=>action(p,n).press('Enter');
const wait=async p=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))});
const counts=p=>p.evaluate(()=>[localStorage.length,sessionStorage.length]);
const current=p=>p.locator('[data-quiz-current]').innerText();
const answered=p=>p.locator('[data-quiz-answered]').innerText();
const choice=p=>p.locator('[aria-pressed=true][data-option-index]');
const snap=(p,stage)=>p.screenshot({path:join(out,engine+'-'+stage+'.png'),animations:'disabled'});
mkdirSync(out,{recursive:true});
let browser;
async function run(id,answers,op){
 const ctx=await browser.newContext({viewport,locale:'zh-CN',reducedMotion:'reduce'});
 ctx.setDefaultTimeout(18000);
 const errors=[],dialogs=[];
 ctx.on('page',p=>{
   p.on('pageerror',error=>errors.push(error.message));
   p.on('dialog',async dialog=>{dialogs.push(dialog.type());await dialog.dismiss()});
 });
 await ctx.route('**/*',route=>new URL(route.request().url()).origin===site.origin?route.continue():route.abort());
 const saved=op==='saved'||op==='prompt-back';
 const key='mindquiz.p02-r01.draft.'+id;
 const read=p=>p.evaluate(k=>localStorage.getItem(k),key);
 const card='.mq-test[data-test-id="'+id+'"]';
 const create=async()=>{
   const p=await ctx.newPage();
   await p.addInitScript(()=>{
     window.routeTrace=[];
     window.addEventListener('popstate',ev=>routeTrace.push({type:'popstate',trusted:ev.isTrusted,path:location.pathname,hadPrompt:!!document.querySelector('.confirm-dialog')}));
     new MutationObserver(items=>{
       for(const item of items)for(const n of item.addedNodes)if(n.matches?.('.confirm-dialog'))routeTrace.push({type:'prompt'});
     }).observe(document,{childList:true,subtree:true});
   });
   await p.goto(site.url);await p.locator(card).waitFor();
   return p;
 };
 let p=await create();
 const log=(stage,details)=>note({id,op,stage,...details});
 const checkText=async step=>{
   await wait(p);
   const data=await p.evaluate(()=>{
     const panel=document.getElementById('modal-content');
     const text=n=>n?.innerText||'';
     const get=s=>panel.querySelector(s);
     const box=n=>{
       if(!n)return null;
       const {top,bottom}=n.getBoundingClientRect();
       return [Math.round(top),Math.round(bottom)];
     };
     const intro=get('.mq-intro-main .mq-save-hint'),hint=get('#candidate-question-hint'),label=get('.mq-draft label'),aux=get('.mq-draft p');
     return {intro:text(intro),hint:text(hint),label:text(label),aux:text(aux),
       previous:text(get('[data-action=go-back]')),browserBack:/浏览器.{0,6}后退|浏览器.{0,6}返回|系统返回/.test(panel.innerText),
       loss:/丢失|不保留|不保存|会清空|会消失|无法恢复/.test(panel.innerText),
       introY:box(intro),hintY:box(hint),draftY:box(aux),startY:box(get('[data-action=start-test]')),
       groupDescription:get('.mq-options')?.getAttribute('aria-describedby'),overflow:panel.scrollWidth-panel.clientWidth};
   });
   log(step,data);assert.equal(data.overflow,0);
   if(mode==='before'){
     assert.equal(data.browserBack,false);
     if(step!=='intro')assert.match(data.hint,/返回修改/);
   } else if(step==='intro'){
     assert.match(data.intro,/浏览器后退.*刷新.*未保存.*丢失/);
   } else {
     assert.equal(data.groupDescription,'candidate-question-hint');
     assert.match(data.hint,/上一题.*浏览器后退.*退出/);
     assert.match(data.aux,/保存成功.*介绍.*继续/);
     assert.match(data.aux,/取消.*清除/);
   }
 };
 const assertSame=async(index,count,n)=>{
   assert.equal(await current(p),String(index));
   assert.equal(await answered(p),String(count));
   if(n)assert.equal(await choice(p).getAttribute('data-option-index'),String(+n-1));
   else assert.equal(await choice(p).count(),0);
 };
 const closed=async()=>{
   await p.locator('#test-modal.hidden').waitFor({state:'attached'});
   await wait(p);
   const state=await p.locator(card).evaluate(n=>{
     const r=n.getBoundingClientRect();
     return {path:location.pathname,focus:n===document.activeElement,visible:r.top>=-1&&r.bottom<=innerHeight+1,
       oldPanel:document.querySelector('#modal-content').childElementCount,prompts:document.querySelectorAll('.confirm-dialog').length,
       locked:document.body.style.overflow==='hidden',trace:window.routeTrace};
   });
   log('closed',state);assert.equal(state.path,route);
   assert.ok(state.focus&&state.visible&&!state.oldPanel&&!state.prompts&&!state.locked);
   return state;
 };
 try{
   await p.locator(card).press('Enter');
   await action(p,'start-test').waitFor();await checkText('intro');
   if(op==='native')await snap(p,'intro');
   const historySize=await p.evaluate(()=>history.length);
   await press(p,'start-test');
   const ids=[];
   for(const [i,n] of [...answers].entries()){
     await p.locator('[data-quiz-current]').waitFor();
     assert.equal(await current(p),String(i+1));
     if(i===1||i===answers.length-1)await checkText('q'+(i+1));
     if(op==='native'&&i===1)await snap(p,'q2-hint');
     const target=p.locator('[data-option-index="'+(+n-1)+'"]');
     await target.press('Space');
     ids.push(await choice(p).getAttribute('data-option-id'));
     if(i+1<answers.length)await press(p,'next-question');
   }
   const total=answers.length;
   await assertSame(total,total,answers.at(-1));
   assert.deepEqual(await counts(p),[0,0]);
   assert.equal(await p.evaluate(()=>history.length),historySize);
   if(op==='native'||op==='app'){
     await press(p,'go-back');await assertSame(total-1,total,answers.at(-2));
     await press(p,'next-question');await assertSame(total,total,answers.at(-1));
     log('previous-kept-both',{count:total});
   }
   if(saved){
     await action(p,'candidate-draft').press('Space');
     await p.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
   }
   const previous=await read(p);
   assert.equal(!!previous,saved);
   if(previous) assert.deepEqual(Object.values(JSON.parse(previous).choices).sort(),ids.sort());
   if(op==='native'||op==='saved'){
     await p.locator('#modal-content').evaluate(el=>el.scrollTop=el.scrollHeight);await wait(p);
     await snap(p,op+'-before');
   }
   if(op==='app'||op==='prompt-back'){
     await press(p,'close-modal');
     const dialog=p.locator('.confirm-dialog');await dialog.waitFor();
     const message=await dialog.locator('p').innerText();
     assert.ok(await p.locator('[data-confirm=cancel]').evaluate(n=>n===document.activeElement));
     log('app-prompt',{message,focus:'cancel'});
     if(!saved && mode!=='before') assert.doesNotMatch(message,/。已有进度/);
     assert.match(message,saved?/未改变.*继续/:/未保存.*丢失/);
     if(op==='app'){
       await snap(p,'app-prompt');
       await p.keyboard.press('Enter');
       await dialog.waitFor({state:'detached'});
       await assertSame(total,total,answers.at(-1));
       await press(p,'close-modal');await dialog.waitFor();
       await p.keyboard.press('Tab');await p.keyboard.press('Enter');
     }
   }
   if(op==='tab-close'){
     if(engine==='webkit'){
       // runBeforeUnload in this WebKit build doesn't close even a blank control tab.
       // Exercise normal document leave first. Don't infer OS tab-close semantics.
       await p.goto('about:blank');
       assert.equal(p.url(),'about:blank');
       assert.deepEqual(dialogs,[]);
       await p.close();
       assert.ok(p.isClosed());
       log('left',{method:'about:blank then close',dialogs});
     }else{
       const done=p.waitForEvent('close');
       await p.close({runBeforeUnload:true});
       await done;
       assert.ok(p.isClosed());
       log('left',{method:'close with runBeforeUnload',dialogs});
     }
     p=await create();
     await p.locator(card).press('Enter');
   }else{
     if(op!=='app')await p.goBack();
     const state=await closed();
     const pop=state.trace.filter(x=>x.type==='popstate');
     assert.equal(pop.length,1);assert.ok(pop[0].trusted);
     assert.equal(pop[0].hadPrompt,op==='prompt-back');
     assert.equal(state.trace.filter(x=>x.type==='prompt').length,op==='app'?2:op==='prompt-back'?1:0);
     assert.ok((await read(p))===previous);assert.deepEqual(await counts(p),[saved?1:0,0]);
     if(op==='native')await snap(p,'native-back');
     await p.goForward();
   }
   const name=saved?'resume-test':'start-test';
   await action(p,name).waitFor();await wait(p);
   assert.equal(await p.locator('.confirm-dialog').count(),0);
   assert.equal(await action(p,saved?'start-test':'resume-test').count(),0);
   const trace=await p.evaluate(()=>window.routeTrace);
   if(op!=='tab-close')assert.equal(trace.filter(x=>x.type==='popstate'&&x.trusted).length,2);
   log('reopen',{trace,button:await action(p,name).innerText(),count:await counts(p),dialogs});
   await press(p,name);await p.locator('[data-quiz-current]').waitFor();
   if(saved){
      await assertSame(total,total,answers.at(-1));
      assert.ok((await read(p))===previous);
      await press(p,'go-back');await assertSame(total-1,total,answers.at(-2));
   }else await assertSame(1,0,null);
   if(op==='native')await snap(p,'fresh-after-forward');
   assert.deepEqual(dialogs,[]);assert.deepEqual(errors,[]);
   log('verified',{answeredBefore:total,restored:saved,errors});
 }finally{await ctx.close()}
}
try{
 browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
 note({engine,version:browser.version(),source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),viewport,
    manifest:createHash('sha256').update(readFileSync(join(root,'artifact-manifest.json'))).digest('hex')});
 if(engine==='webkit'){
   const control=await browser.newPage();
   let closed=false;
   control.once('close',()=>closed=true);
   await control.close({runBeforeUnload:true});
   await new Promise(done=>setTimeout(done,2000));
   note({control:'empty about:blank',runBeforeUnload:true,closed,afterMs:2000});
   if(!closed)await control.close();
 }
 for(const row of [
  ['spirit-animal','3421422313','native'],['meeting-role','1425','app'],['happiness-source','21432','saved'],
  ['communication-style','121','prompt-back'],['ei-person','111111','tab-close']])await run(...row);
}finally{await browser?.close();await site.close()}
