import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [root,out,engine='chromium',mode='red']=process.argv.slice(2);
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const site=await startCandidateArtifact({root:resolve(root)});
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const log=row=>console.log(JSON.stringify(row));
const key='mindquiz.p02-r01.draft.meeting-role';
const viewport={width:390,height:844};
const action=(p,name)=>p.locator('[data-action="'+name+'"]').first();
const draft=p=>action(p,'candidate-draft');
const select=(p,n)=>p.locator('[data-option-index="'+n+'"]').press('Enter');
const read=p=>p.evaluate(k=>localStorage.getItem(k),key);
const intro=p=>p.goto(site.url+'tests/meeting-role');
const status=p=>p.locator('[data-candidate-draft-status]');
mkdirSync(out,{recursive:true});
let browser;
async function check(op) {
 const ctx=await browser.newContext({viewport,locale:'zh-CN',reducedMotion:'reduce'});
 ctx.setDefaultTimeout(15000);
 const errors=[];
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 await ctx.route('**/*',route=>new URL(route.request().url()).origin===site.origin?route.continue():route.abort());
 const a=await ctx.newPage();
 const shot=async(p,name)=>p.screenshot({path:join(out,[engine,op,name].join('-')+'.png'),animations:'disabled'});
 try{
  await intro(a);await action(a,'start-test').press('Enter');await select(a,0);await draft(a).press('Space');
  await status(a).filter({hasText:'本机已保存进度'}).waitFor();
  const before=await read(a);assert.ok(before);
  // Position the initial receipt for inspection; no further scrolling or targeting until the keyboard-only test.
  await draft(a).evaluate(node=>node.closest('div').scrollIntoView({block:'end',behavior:'instant'}));
  await a.evaluate(k=>{
    const changes=[];
    const ui=()=>({checked:document.querySelector('[data-action=candidate-draft]')?.checked,
     text:document.querySelector('[data-candidate-draft-status]')?.textContent,
     focused:document.hasFocus(),visibility:document.visibilityState});
    window.review=changes;
    window.addEventListener('storage',evt=>{
      if(evt.key!==k)return;
      changes.push({event:'storage',trusted:evt.isTrusted,local:evt.storageArea===localStorage,
       cleared:evt.newValue===null,previousPresent:!!evt.oldValue,agrees:evt.newValue===localStorage.getItem(k),
       ...ui()});
    });
    for(const event of ['focus','blur'])window.addEventListener(event,evt=>changes.push({event,trusted:evt.isTrusted,...ui()}));
    document.addEventListener('visibilitychange',evt=>changes.push({event:'visibilitychange',trusted:evt.isTrusted,...ui()}));
  },key);
  const snap=async(stage,raw)=>{
    const row=await a.evaluate(k=>{
      const selector=s=>document.querySelector(s);
      const el=selector('[data-action=candidate-draft]');
      const label=selector('[data-candidate-draft-status]');
      const dialog=selector('.confirm-dialog');
      const active=document.activeElement;
      const bounds=node=>{
        if(!node)return null;
        const {left,top,right,bottom}=node.getBoundingClientRect();
        return {y:[Math.round(top),Math.round(bottom)],visible:top>=-1&&bottom<=innerHeight+1&&
           [top+2,(top+bottom)/2,bottom-2].every(y=>node.contains(document.elementFromPoint((left+right)/2,y)))};
      };
      return {stored:localStorage.getItem(k)!==null,receipt:label?.textContent,
        checked:el.checked,notice:bounds(label),box:bounds(el),active:active.dataset.action||active.dataset.confirm||active.tagName,
        current:selector('[data-quiz-current]')?.textContent,answered:selector('[data-quiz-answered]')?.textContent,
        initialChoice:selector('[data-option-index="0"]').getAttribute('aria-pressed')==='true',
        scroll:selector('#modal-content').scrollTop,focus:document.hasFocus(),visible:document.visibilityState,
        ...(dialog?{warning:selector('#quiz-exit-message').textContent,exit:selector('[data-confirm="exit"]').textContent}:{}),
        events:window.review.splice(0)};
    },key);
    assert.ok((await read(a))===raw,'A storage differs from expected');
    assert.equal(row.current,'1');assert.equal(row.answered,'1');assert.ok(row.initialChoice);
    log({op,stage,...row});
    return row;
  };
  const start=await snap('initial',before);
  assert.equal(start.checked,true);assert.ok(start.box.visible&&start.notice.visible);
  if(op==='clear')await shot(a,'initial');
  const b=await ctx.newPage();await intro(b);await b.bringToFront();
  await action(b,'resume-test').press('Enter');await draft(b).waitFor();
  assert.ok(await draft(b).isChecked());
  assert.equal(await b.locator('[data-option-index="0"]').getAttribute('aria-pressed'),'true');
  assert.ok((await read(b))===before);
  if(op==='clear'){
    await draft(b).press('Space');
    await status(b).filter({hasText:'已清除本机草稿'}).waitFor();
  }else{
    await select(b,1);
    await b.locator('[data-option-index="1"][aria-pressed=true]').waitFor();
    await b.locator('.mq-draft:not([aria-busy=true])').waitFor();
  }
  const after=await read(b);
  assert.ok(before!==after);
  assert.equal(Boolean(after),op!=='clear');
  if(after)assert.notDeepEqual(JSON.parse(after).choices,JSON.parse(before).choices);
  log({op,stage:'writer',stored:Boolean(after),changed:true,checked:await draft(b).isChecked(),receipt:await status(b).allTextContents()});
  await shot(b,'writer');
  await a.waitForFunction(()=>window.review.some(e=>e.event==='storage'),null,{polling:50});
  const observed=await snap('event-delivered',after);
  const event=observed.events.find(e=>e.event==='storage');
  assert.ok(event.trusted&&event.local&&event.previousPresent&&event.agrees);
  assert.equal(event.cleared,op==='clear');
  await a.bringToFront();
  // Sample a passive page after a fixed observation interval. No expiry or usage estimates.
  await a.waitForTimeout(2500);
  const idle=await snap('after-front-idle-2500ms',after);
  await shot(a,'idle');
  assert.equal(idle.active,start.active);
  assert.equal(idle.scroll,start.scroll);
  await a.keyboard.press('Shift+Tab');
  const next=await snap('focus-next',after);assert.equal(next.active,'next-question');
  await a.keyboard.press('Tab');
  const back=await snap('focus-checkbox',after);assert.equal(back.active,'candidate-draft');
  if(mode==='red'){
    for(const row of [idle,next,back]){
      assert.equal(row.checked,true);
      assert.equal(row.receipt,start.receipt);
    }
  }else{
    for(const row of [idle,next,back]){
      assert.equal(row.checked,false);
      assert.doesNotMatch(row.receipt,/本机已保存进度/);
      assert.match(row.receipt,/停止|无法|变更|更改|其他页面/);
    }
  }
  await a.keyboard.press('Escape');await a.locator('.confirm-dialog').waitFor();
  const exit=await snap('open-exit',after);await shot(a,'exit');
  assert.equal(exit.checked,false);assert.equal(exit.active,'cancel');
  assert.doesNotMatch(exit.warning,/可以在测试介绍页继续/);assert.match(exit.warning,/丢失/);
  assert.doesNotMatch(exit.receipt,/本机已保存进度/);
  await a.keyboard.press('Enter');await a.locator('.confirm-dialog').waitFor({state:'detached'});
  const end=await snap('cancel-exit',after);await shot(a,'cancel');
  assert.equal(end.checked,false);assert.equal(end.active,'candidate-draft');
  assert.ok((await read(b))===after);assert.deepEqual(errors,[]);
  log({op,pass:true,preserved:true,errors});
 } finally {await ctx.close();}
}
try{
 browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
 log({engine,version:browser.version(),source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),viewport,
  manifest:createHash('sha256').update(readFileSync(join(root,'artifact-manifest.json'))).digest('hex')});
 await check('clear');await check('edit');
}finally{await browser?.close();await site.close()}
