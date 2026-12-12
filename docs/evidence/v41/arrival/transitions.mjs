import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [build, engine]=process.argv.slice(2);
assert.ok(build&&['chromium','webkit'].includes(engine),'node transitions.mjs <build containing a and source> chromium|webkit');
const {startCandidateArtifact}=await import(pathToFileURL(resolve(build,'source/scripts/serve-candidate-artifact.mjs')));
const playwright=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const root=resolve(build,'a');
const digest=createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex');
const site=await startCandidateArtifact({root});
const browser=await playwright[engine].launch();
const log=row=>console.log(JSON.stringify(row));
const failures=[];
log({engine,version:browser.version(),digest});
const raw=page=>page.evaluate(()=>localStorage.getItem('mindquiz.p02-r01.draft.spirit-animal'));

async function verify(mode) {
  const resume=mode.startsWith('resume');
  const restart=mode==='restart';
  const viewport=restart?{width:320,height:500}:resume?{width:320,height:568}:{width:375,height:667};
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true});
  page.setDefaultTimeout(8000);
  const action=name=>page.locator('[data-action="'+name+'"]');
  const option=letter=>page.locator('[data-option-id$="-'+letter+'"]');
  const idle=()=>page.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    await page.goto(site.url);
    await page.locator('[data-action="open-intro"][data-test-id="spirit-animal"]').tap();
    const answered=mode==='resume-selected';
    if(resume){
      await action('start-test').tap();
      await action('candidate-draft').tap();
      await idle();
      await option('C').tap();
      await action('next-question').tap();
      await idle();
      if(answered)await option('B').tap();
      await idle();
      const {questionId,choices}=JSON.parse(await raw(page));
      assert.equal(questionId,'A-02');
      assert.deepEqual(choices,{'A-01':'A-01-C',...(answered?{'A-02':'A-02-B'}:{})});
      await page.reload();
    }
    if(restart){
      await action('start-test').tap();
      for(const c of 'CDBADBBCAC'){
        await option(c).tap();
        await action('next-question').tap();
      }
      await page.locator('[data-result-key="fox"]').waitFor();
      await page.locator('#modal-content').evaluate(n=>n.scrollTop=n.scrollHeight);
    }

    const trigger=resume?'resume-test':restart?'restart-test':'start-test';
    const button=action(trigger);
    await button.scrollIntoViewIfNeeded();
    const before=await raw(page);
    const point=await button.evaluate((node,low)=>{
      const r=node.getBoundingClientRect();
      const x=Math.floor((r.left+r.right)/2),y=Math.floor(low?r.bottom-4:(r.top+r.bottom)/2);
      if(!node.contains(document.elementFromPoint(x,y)))return null;
      window.presses=[];
      document.addEventListener('pointerdown',e=>{
        const target=e.target.closest('[data-action]');
        window.presses.push({x:e.clientX,y:e.clientY,t:Math.round(e.timeStamp),trusted:e.isTrusted&&e.pointerType==='touch',
          action:target?.dataset.action,option:target?.dataset.optionId});
      },{capture:true,passive:true});
      return {x,y};
    },resume);
    assert.ok(point);
    await page.touchscreen.tap(point.x,point.y);
    await page.waitForTimeout(mode==='late'?500:100);
    if(mode==='elsewhere')await option('B').tap();
    else if(mode!=='single')await page.touchscreen.tap(point.x,point.y);
    await idle();
    const state=await page.evaluate(()=>({
      presses:window.presses,
      question:document.querySelector('[data-quiz-current]').textContent,
      count:document.querySelector('[data-quiz-answered]').textContent,
      selected:document.querySelector('[data-option-id][aria-pressed=true]')?.dataset.optionId??null,
      draft:document.querySelector('[data-action="candidate-draft"]').checked,
      error:document.querySelector('[role=alert]:not([hidden])')?.innerText||null,
    }));
    const after=await raw(page);
    const [one,two]=state.presses;
    const gap=two?two.t-one.t:null;
    const expected=answered?'A-02-B':mode==='elsewhere'?'A-01-B':mode==='late'?'A-01-D':null;
    const expectedCount=resume?(answered?'2':'1'):(expected?'1':'0');
    const issues=[];
    if(one?.action!==trigger||state.presses.some(p=>!p.trusted))issues.push('wrong trigger');
    if(mode!=='single'&&(!two||(mode==='late'?gap<=350:gap>=350)))issues.push('timing');
    if(mode!=='single'&&two?.option!==(mode==='elsewhere'?'A-01-B':resume?'A-02-A':'A-01-D'))issues.push('unexpected physical target');
    if(state.question!==(resume?'2':'1')||state.count!==expectedCount||state.selected!==expected)issues.push('answer');
    if(before!==after||state.draft!==resume)issues.push('draft');
    if(state.error||errors.length)issues.push('error');
    log({mode,viewport,gap,expected,...state,draftSame:before===after,
      ...(resume?{before:JSON.parse(before).choices,after:JSON.parse(after)?.choices}:{}),issues,errors});
    if(issues.length)failures.push({mode,issues});
  } finally {
    await page.close();
  }
}
try {
  for(const mode of ['single','repeat','elsewhere','late','resume-blank','resume-selected','restart'])await verify(mode);
  assert.deepEqual(failures,[]);
} finally {
  await browser.close();
  await site.close();
}
