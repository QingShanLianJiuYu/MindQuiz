// Real inputs, isolated fictional test data. Never dispatch DOM events or mutate storage.
import assert from 'node:assert/strict';
import {appendFile,mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const [folder,source,out,digest,engine='chromium',filter='.*',delay]=process.argv.slice(2);
assert(['chromium','webkit'].includes(engine) && /^[a-f0-9]{64}$/.test(digest),
  'node after.mjs FIVE SOURCE OUT MANIFEST_SHA256 chromium|webkit [case-regexp] [touch-start-gap-ms]');
const cases=['catalog-touch','lookup-touch'].filter(c=>new RegExp(filter).test(c));
assert(cases.length);
const root=resolve(folder);
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const sha=s=>createHash('sha256').update(s).digest('hex');
const stamp=s=>({bytes:s===null?0:Buffer.byteLength(s),sha256:s===null?null:sha(s)});
const {startCandidateArtifact}=await import(pathToFileURL(resolve(source,'scripts/serve-candidate-artifact.mjs')));
assert.equal(sha(await readFile(resolve(root,'artifact-manifest.json'))),digest);
await mkdir(out);
const site=await startCandidateArtifact({root});
const log=row=>appendFile(resolve(out,'events.jsonl'),JSON.stringify(row)+'\n');
let browser;
async function run(label){
  const lookup=label.startsWith('lookup'), touch=label.endsWith('touch');
  const opener=lookup?'candidate-draft-intro':'open-intro';
  const viewport={width:375,height:lookup?360:812};
  const context=await browser.newContext({viewport,locale:'zh-CN',reducedMotion:'reduce',hasTouch:touch,isMobile:touch});
  const id='communication-style',key='mindquiz.p02-r01.draft.'+id;
  const page=await context.newPage();page.setDefaultTimeout(20000);
  const shot=tag=>page.screenshot({path:resolve(out,label+'-'+tag+'.png')});
  const modal=page.locator('#modal-content');
  const action=a=>modal.locator('[data-action="'+a+'"]');
  const raw=()=>page.evaluate(k=>localStorage.getItem(k),key);
  const ready=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  const capture=()=>page.evaluate(()=>window.trace.map(({row,e})=>({...row,prevented:e.defaultPrevented})));
  const ms=rows=>rows.length<2?null:Math.round((rows[1].t-rows[0].t)*1000)/1000;
  const touchGap=touch ? Number(delay ?? 0) : null;
  const r={label,viewport,id,opener,touchGap,errors:[]};
  page.on('pageerror',e=>r.errors.push(e.message));
  try{
    await page.goto(site.url+'tests/'+id);
    await action('start-test').press('Enter');
    for(const n of [0,2]){
      await modal.locator('[data-option-index="'+n+'"]').press('Enter');
      await action('next-question').press('Enter');
    }
    await action('candidate-draft').press('Space');
    await modal.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
    const before=await raw();const fixture=JSON.parse(before);
    assert.deepEqual(fixture.choices,{'C-01':'C-01-A','C-02':'C-02-C'});
    assert.equal(fixture.questionId,'C-03');r.start=stamp(before);
    await page.goto(site.url+'tests/'+id);
    await action('restart-test').waitFor();await ready();
    const clear=r.clearBox=await action('restart-test').boundingBox();
    const yCenter=Math.round(clear.y+clear.height/2);
    await shot('intro');
    await page.goto(site.url);
    if(lookup){
      await page.locator('a[href="#history-section"]').press('Enter');
      await page.waitForURL(site.url+'#history-section');
      await page.locator('[data-action="candidate-find-drafts"]').press('Enter');
    }
    const card=page.locator(lookup?'#mq-draft-results [data-action="candidate-draft-intro"]':'.mq-test[data-test-id="'+id+'"]');
    await card.waitFor();await ready();
    assert.match(await card.innerText(),/你的沟通风格是什么/);
    r.scrollY=await card.evaluate((n,y)=>{
      const b=n.getBoundingClientRect();
      window.scrollBy({top:b.top+b.height/2-y,behavior:'instant'});
      return window.scrollY;
    },yCenter);
    await ready();
    const box=r.cardBox=await card.boundingBox();
    const mid=(coord,size)=>{
      const a=Math.max(box[coord],clear[coord]),b=Math.min(box[coord]+box[size],clear[coord]+clear[size]);
      assert(b-a>2,'No overlap');
      return Math.round((a+b)/2);
    };
    const x=r.x=mid('x','width'),y=r.y=mid('y','height');
    assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.dataset.action,[x,y]),opener);
    await shot('before');assert.equal(await raw(),before);
    await page.evaluate(()=>{
      window.trace=[];
      for(const type of ['pointerdown','pointerup','click','dblclick','keydown','keyup'])window.addEventListener(type,e=>{
        const n=e.target.closest('button');
        const row={type,t:e.timeStamp,pointerType:e.pointerType,pointerId:e.pointerId,x:e.clientX,y:e.clientY,detail:e.detail,trusted:e.isTrusted,
          target:n?.dataset.action??e.target.tagName,test:n?.dataset.testId,key:e.key};
        window.trace.push({row,e});
      },true);
    });
    if(touch){
      for(let tap=0;tap<2;tap++){
      const start=performance.now();
      await page.touchscreen.tap(x,y);
      const remaining=touchGap-(performance.now()-start);
      if(remaining>0)await page.waitForTimeout(remaining);
      }
      await page.touchscreen.tap(x,y);
    }
    else await page.mouse.dblclick(x,y);
    await page.waitForTimeout(650);
    const after=await raw();r.end=stamp(after);r.preserved=before===after;
    await shot('after');
    const trace=r.trace=await capture();
    const clicks=trace.filter(e=>e.type==='click'),downs=trace.filter(e=>e.type==='pointerdown');
    r.downDelta=ms(downs);r.clickDelta=ms(clicks);
    r.canResume=await action('resume-test').isVisible();
    r.question=await modal.locator('[data-quiz-current]').allTextContents();
    r.tripleHit=clicks.length===3 && downs.length===3 && [...clicks,...downs].every(e=>e.trusted)
      && downs.every(e=>Math.hypot(e.x-x,e.y-y)<=1) && clicks[0].target===opener && !clicks[0].prevented
      && clicks[2].target==='restart-test' && downs[2].target==='restart-test' && clicks[1].target==='restart-test' && downs[1].target==='restart-test';
    r.in350=r.tripleHit && r.clickDelta<=350;
    r.in500=r.tripleHit && r.clickDelta<=500 && ms(clicks.slice(1))<=500;
    r.systemDouble=r.tripleHit && clicks[1].detail>1;
    r.inScope=r.in500 && ms([clicks[0],clicks[2]])>500;
    r.blocked=r.inScope && clicks[1].prevented && clicks[2].prevented;
    if(r.preserved && r.canResume){
      const focus=()=>page.evaluate(()=>{
        const el=document.activeElement;
        return {id:el.id,tag:el.tagName,heading:el.matches('#modal-content .mq-intro-main [data-quiz-heading]')};
      });
      r.focus=await focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(120);
      const entered=await raw();
      const keys=(await capture()).slice(trace.length);
      r.enter={focus:await focus(),events:keys,end:stamp(entered),canResume:await action('resume-test').isVisible()};
      r.keyboardSafe=r.focus.heading && r.enter.focus.heading && r.enter.canResume && entered===before
        && keys.length===2 && keys[0].type==='keydown' && keys[1].type==='keyup'
        && keys.every(e=>e.trusted && e.key==='Enter' && e.target==='H2');
      await shot('enter');
      const here=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.dataset.action,[x,y]);
      if(here==='restart-test'){
        if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
        await page.waitForTimeout(300);
        const final=await raw();
        const followup=(await capture()).slice(trace.length).find(e=>e.type==='click');
        const delta=followup && clicks.length?ms([clicks.at(-1),followup]):null;
        const question=await modal.locator('[data-quiz-current]').allTextContents();
        r.deliberate={followup,delta,question,end:stamp(final)};
        await shot('deliberate');
        r.cleared=followup?.trusted && followup.target==='restart-test' && !followup.prevented
          && delta>500 && final===null && question.length===1 && question[0]==='1';
      }
    }
    r.result=r.errors.length?'error':!r.tripleHit?'miss':!r.inScope?'outside-window':!r.preserved?'draft-changed':
      !r.blocked || !r.canResume || r.question.length?'not-blocked':!r.keyboardSafe?'keyboard-failed':!r.cleared?'deliberate-failed':'protected';
  }catch(e){r.result='probe-failed';console.error(label,e);}
  finally{await context.close();}
  await log(r);
  console.log(label,r.result,r.x,r.y,r.downDelta,r.clickDelta,r.start?.bytes,r.end?.bytes,r.deliberate?.end.bytes);
  if(r.result!=='protected')process.exitCode=1;
}
try{
  browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
  await log({engine,version:browser.version(),digest,cases});
  for(const label of cases)await run(label);
}finally{await browser?.close();await site.close();}
