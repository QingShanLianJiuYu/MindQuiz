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
// Focus the original "exit" action before the writer opens. No action in A until
// the real storage event and an observation on return to the foreground.
async function check(op) {
  const ctx=await browser.newContext({viewport,locale:'zh-CN',reducedMotion:'reduce'});
  ctx.setDefaultTimeout(16000);
  const errors=[];
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort());
  const a=await ctx.newPage();
  const enter=()=>a.keyboard.press('Enter');
  const tab=()=>a.keyboard.press('Tab');
  async function observe(stage,ss=true){
    const row=await a.evaluate(()=>{
      const get=s=>document.querySelector(s);
      const message=get('#quiz-exit-message');
      const target=get('[data-confirm=exit]');
      const inside=el=>{
        const {left,top,right,bottom}=el.getBoundingClientRect();
        return top>=0&&bottom<=innerHeight&&left>=0&&right<=innerWidth&&
          [top+3,(top+bottom)/2,bottom-3].every(y=>el.contains(document.elementFromPoint((left+right)/2,y)));
      };
      return {
        dialog:!!get('.confirm-dialog'),focus:document.activeElement.dataset.confirm,
        warning:message?.textContent,exit:target?.textContent,
        checked:get('[data-action=candidate-draft]')?.checked,receipt:get('[data-candidate-draft-status]')?.textContent,
        retained:get('[data-option-index="0"]')?.getAttribute('aria-pressed')==='true',
        visible:!!message&&!!target&&inside(message)&&inside(target),
        scroll:get('#modal-content').scrollTop,
        state:document.visibilityState,hasFocus:document.hasFocus(),events:window.exitEvents.splice(0),
      };
    });
    log({op,stage,...row});
    if(ss)await a.screenshot({path:join(out,[engine,op,stage].join('-')+'.png'),animations:'disabled'});
    assert.ok(row.dialog&&row.retained);
    if(ss)assert.equal(row.visible,true);
    return row;
  }
  try {
    await intro(a);await action(a,'start-test').press('Enter');await select(a,0);await draft(a).press('Space');
    await status(a).filter({hasText:'本机已保存进度'}).waitFor();
    const old=await read(a);assert.ok(old);
    await a.keyboard.press('Escape');
    await a.locator('.confirm-dialog').waitFor();
    await tab();
    await a.evaluate(k=>{
      const list=[];window.exitEvents=list;
      for(const event of ['blur','focus']) window.addEventListener(event,e=>list.push({event,trusted:e.isTrusted}));
      document.addEventListener('visibilitychange',e=>list.push({event:document.visibilityState,trusted:e.isTrusted}));
      window.addEventListener('storage',e=>{
        if(e.key!==k)return;
        list.push({event:'storage',trusted:e.isTrusted,local:e.storageArea===localStorage,
          changed:e.oldValue!==e.newValue,agrees:e.newValue===localStorage.getItem(k),cleared:e.newValue===null,
          warning:document.getElementById('quiz-exit-message')?.textContent});
      });
    },key);
    const before=await observe('original');
    assert.equal(before.focus,'exit');assert.equal(before.exit,'确定退出');
    assert.match(before.warning,/可以在测试介绍页继续/);
    const b=await ctx.newPage();
    await intro(b);await b.bringToFront();await action(b,'resume-test').press('Enter');
    await draft(b).waitFor();assert.ok(await draft(b).isChecked());
    assert.equal(await b.locator('[data-option-index="0"]').getAttribute('aria-pressed'),'true');
    if(op==='clear'){
      await draft(b).press('Space');
      await status(b).filter({hasText:'已清除本机草稿'}).waitFor();
    }else{
      await select(b,1);
      await b.locator('[data-option-index="1"][aria-pressed=true]').waitFor();
      await b.locator('.mq-draft:not([aria-busy=true])').waitFor();
    }
    const after=await read(b);
    assert.equal(!!after,op==='edit');
    if(after)assert.notDeepEqual(JSON.parse(old).choices,JSON.parse(after).choices);
    const consistent=async()=>assert.ok((await read(a))===after&&(await read(b))===after,'Unexpected change to writer data');
    await a.waitForFunction(()=>window.exitEvents.some(e=>e.event==='storage'),null,{polling:50});
    const received=await observe('event',false);
    const event=received.events.find(e=>e.event==='storage');
    assert.ok(event.trusted&&event.local&&event.changed&&event.agrees);
    assert.equal(event.cleared,op==='clear');await consistent();
    await a.bringToFront();
    await a.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const visible=await observe('before-press');
    for(const row of [received,visible]){
      assert.equal(row.focus,'exit');assert.equal(row.scroll,before.scroll);assert.equal(row.checked,false);
      assert.doesNotMatch(row.warning,/可以在测试介绍页继续/);
      assert.match(row.warning,/丢失/);
      assert.match(row.receipt,/停止保存/);
    }
    assert.equal(visible.state,'visible');
    await enter();
    const first=await observe('first-press');
    assert.equal(first.exit,'放弃并退出');assert.equal(first.focus,'cancel');
    assert.match(first.warning,/丢失/);
    await consistent();
    await tab();assert.ok(await a.locator('[data-confirm=exit]').evaluate(el=>document.activeElement===el));
    await enter();await a.locator('#test-modal.hidden').waitFor({state:'attached'});
    await consistent();assert.deepEqual(errors,[]);
    log({op,stage:'second-press',closed:true,stored:!!after,preserved:true,errors});
  }finally{await ctx.close();}
}
try{
  browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
  log({engine,version:browser.version(),source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),viewport,
    manifest:createHash('sha256').update(readFileSync(join(root,'artifact-manifest.json'))).digest('hex')});
  await check('clear');await check('edit');
}finally{await browser?.close();await site.close()}
