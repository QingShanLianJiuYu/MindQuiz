import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';

const root='/workspace/work/mq-v32/audit';
const { startInternalCandidate }=await import(root+'/source/scripts/serve-internal-candidate.mjs');
const { chromium }=createRequire('/workspace/scratch/mindquiz-dev/tools/package.json')('playwright');
const site=await startInternalCandidate(root+'/v31',{profile:'v31'});
const browser=await chromium.launch({headless:true, executablePath:'/usr/bin/chromium'});
const cases={
  'spirit-animal':10,'communication-style':6,'happiness-source':6,'ei-person':7,
  'meeting-role':5,'relationship-plans':8,'twilight-station-story':8,
  'logic-challenge':16,'sequence-memory':5,'study-recall-practice':2,'daily-reset-reflection':7,
};
const privateReflections=new Set(['relationship-plans','twilight-station-story']);
const ability=new Set(['logic-challenge','sequence-memory','study-recall-practice']);
const control=(page,verb)=>page.locator(`#modal-content [data-action="${verb}"]`).first();
const title=page=>page.locator('#modal-content [data-quiz-heading]');
const at=end=>site.origin+end;
const emit=row=>console.log(JSON.stringify(row));
const picture=(page,name,step)=>page.screenshot({path:`${root}/screens/${name}-${step}.png`,animations:'disabled'});
const widths=page=>page.evaluate(()=>{
  const modal=document.getElementById('modal-content');
  return { document:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth,
    modal:modal?.getClientRects().length ? modal.scrollWidth-modal.clientWidth : 0 };
});
async function checkWidth(page){
  const dims=await widths(page);
  assert.equal(dims.document,dims.viewport);
  assert.ok(dims.modal<=1,JSON.stringify(dims));
  return dims;
}
async function focus(page,target){
  await page.waitForFunction(selector=>document.querySelector(selector)===document.activeElement,target);
}
async function withinViewport(item){
  return item.evaluate(e=>{const r=e.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),
    visible:r.top>=0&&r.bottom<=innerHeight};});
}
async function quiz(page,id,length,press){
  const start=control(page,'start-test');
  await start.waitFor();
  const intro=await title(page).innerText();
  const startGeometry=await withinViewport(start);
  const introFacts=await page.locator('#modal-content .mq-facts').allTextContents();
  const saveLabel=await page.locator('#modal-content .mq-intro-main .mq-save-hint').allTextContents();
  await checkWidth(page);
  await picture(page,id,'01-intro');
  await press(start);
  const next=control(page,'next-question');
  await next.waitFor();
  await checkWidth(page);
  await picture(page,id,'02-question');
  const selected=[];
  for(let n=1;n<=length;n++){
    assert.equal(await page.locator('[data-quiz-current]').innerText(),String(n));
    const option=control(page,'select-option');
    selected.push(await option.getAttribute('data-option-id'));
    await press(option);
    await press(next);
  }
  if(id==='logic-challenge'){
    await page.locator('[data-logic-correct-count]').waitFor();
    assert.equal(await page.locator('[data-logic-correct-count]').innerText(),'4');
    assert.equal(await page.locator('[data-logic-total]').innerText(),'16');
    assert.equal(await page.locator('[data-logic-question]').count(),16);
  } else {
    await page.locator('[data-result-key]').first().waitFor();
    assert.ok(await page.locator('[data-report-block="action"]').first().count());
  }
  const report=await title(page).innerText();
  const reportWidth=await checkWidth(page);
  await picture(page,id,'03-report');
  const links=await page.locator('#modal-content [data-action="open-recommend"]').evaluateAll(nodes=>nodes.map(n=>n.dataset.testId));
  const saves=await control(page,'candidate-save').count();
  const privateScope=privateReflections.has(id)||ability.has(id);
  assert.equal(saves,privateScope?0:1);
  assert.equal(await control(page,'candidate-draft').count(),0);
  let png;
  if(['spirit-animal','relationship-plans','twilight-station-story'].includes(id)){
    await press(control(page,'candidate-share'));
    const canvas=page.locator('.mq-share-preview canvas');
    await canvas.waitFor();
    assert.equal(await canvas.getAttribute('data-card-variant'),'invite');
    assert.equal(await control(page,'candidate-copy-link').count(),0);
    if(privateScope)assert.equal(await control(page,'candidate-share-toggle').count(),0);
    await picture(page,id,'04-invitation');
    const download=page.waitForEvent('download');
    await press(control(page,'candidate-download'));
    const data=await readFile(await (await download).path());
    assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    png=[data.readUInt32BE(16),data.readUInt32BE(20),data.length];
    await press(control(page,'candidate-share-back'));
    assert.equal(await title(page).innerText(),report);
  }
  if(id==='spirit-animal'){
    assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),[]);
    await press(control(page,'candidate-save'));
    assert.match(await control(page,'candidate-save').innerText(),/已保存/);
  }
  let history;
  if(id==='logic-challenge'){
    await press(control(page,'close-modal'));
    await page.waitForURL(at('/candidate/#mq-practice-logic-challenge'));
    await focus(page,'#mq-practice-logic-challenge');
  } else {
    await page.goBack();
    await page.locator('#test-modal').waitFor({state:'hidden'});
    await focus(page,`#test-cards-grid [data-test-id="${id}"]`);
    if(id==='spirit-animal'){
      const row=page.locator('[data-action="candidate-history"][data-record-id="spirit-animal"]');
      await row.waitFor();
      await picture(page,id,'05-history');
      await press(row);
      await page.getByText('本机结果摘要',{exact:true}).waitFor();
      assert.equal(await control(page,'candidate-share').count(),0);
      await press(control(page,'close-modal'));
      await page.locator('#test-modal').waitFor({state:'hidden'});
      const clear=page.locator('[data-action="candidate-clear-history"]');
      await press(clear);
      const confirm=page.getByRole('button',{name:'确定清除',exact:true});
      if(await confirm.count()) await press(confirm);
      await row.waitFor({state:'hidden'});
      history='opt-in summary saved, reopened, cleared';
    }
  }
  return {intro,introFacts,saveLabel,startGeometry,length,selected,report,reportWidth,links,png,history,returnFocus:true};
}
async function memory(page,id,press){
  const instance=name=>page.locator(`main[data-memory-stage="${name}"]`);
  await instance('intro').waitFor();
  const start=page.locator('[data-action="memory-begin"]');
  const startGeometry=await withinViewport(start);
  await picture(page,id,'01-intro');
  assert.equal(await page.locator('[data-action="memory-new"]').count(),1);
  await press(start);
  const sequences=['649','397','5817','75213','86624'];
  for(const [index,digits] of sequences.entries()){
    await instance('study').waitFor();
    assert.equal((await page.locator('[data-memory-stimulus] [data-memory-value]').allTextContents()).join(''),digits);
    await press(page.locator('[data-action="memory-cover"]'));
    await instance('recall').waitFor();
    assert.equal(await page.locator('[data-memory-stimulus]').count(),0);
    if(index===0) await picture(page,id,'02-recall');
    for(const digit of digits) await press(page.locator(`[data-digit="${digit}"]`));
    await press(page.locator('[data-action="memory-submit"]'));
    await instance('feedback').waitFor();
    await press(page.locator('[data-action="memory-next"]'));
  }
  await instance('summary').waitFor();
  assert.equal(await page.locator('[data-memory-exact-rounds]').innerText(),'5');
  assert.equal(await page.locator('[data-memory-correct-positions]').innerText(),'20');
  await checkWidth(page);
  await picture(page,id,'03-report');
  const study=page.getByRole('link',{name:'试试用自己的话复述'});
  await study.waitFor();
  assert.equal(await study.getAttribute('href'),'/candidate/research/study-recall-practice/');
  await press(page.locator('[data-action="memory-exit"]').first());
  await page.waitForURL(at('/candidate/#mq-practice-sequence-memory'));
  await focus(page,'#mq-practice-sequence-memory');
  return {startGeometry,rounds:5,positions:20,deliberateRepeatedDigit:6,recommendation:'study-recall-practice',returnFocus:true};
}
async function study(page,id,press){
  const state=value=>page.locator(`main[data-study-phase="${value}"]`);
  const action=id=>page.locator(`[data-study-action="${id}"]`);
  await state('study').waitFor();
  const startGeometry=await withinViewport(action('cover'));
  await picture(page,id,'01-intro');
  await press(action('cover'));
  await state('recall').waitFor();
  assert.equal(await page.locator('[data-study-lesson]').count(),0);
  await picture(page,id,'02-recall');
  await press(action('review'));
  await state('review').waitFor();
  await press(action('check'));
  await press(page.locator('label').filter({hasText:'向灯移动'}));
  await press(page.locator('label').filter({hasText:'保持灯和墙不动，纸片始终与墙平行'}));
  await press(page.getByRole('button',{name:'查看核对'}));
  await state('results').waitFor();
  assert.match(await page.locator('[data-study-heading]').innerText(),/1\/2/);
  assert.equal(await page.locator('[data-study-selected-reason]').count(),1);
  await checkWidth(page);
  await picture(page,id,'03-report');
  await press(page.getByRole('link',{name:'返回测试目录'}));
  await page.waitForURL(at('/candidate/#mq-practice-study-recall-practice'));
  await focus(page,'#mq-practice-study-recall-practice');
  await page.goBack();
  await state('study').waitFor();
  assert.equal(await page.locator('[data-study-result]').count(),0);
  return {startGeometry,results:'1/2',backCleared:true,returnFocus:true};
}
async function daily(page,id,press){
  await control(page,'start-test').waitFor();
  await press(control(page,'start-test'));
  for(let index=1;index<=7;index++){
    const letter='ACBDACD'[index-1];
    await press(page.locator(`[data-option-id="SR-0${index}-${letter}"]`));
    await press(control(page,'next-question'));
  }
  await page.locator('[data-result-key]').first().waitFor();
  const link=page.locator('a[data-related-practice="daily-reset-reflection"]');
  await link.scrollIntoViewIfNeeded();
  await picture(page,id,'01-report-entry');
  const report=await title(page).innerText();
  await press(link);
  const scene=page.locator('main[data-daily-reset-phase="intro"]');
  await scene.waitFor();
  await checkWidth(page);
  await picture(page,id,'02-intro');
  await press(page.getByRole('button',{name:'一起看两种做法'}));
  await page.locator('main[data-daily-reset-phase="compare"]').waitFor();
  const headings=await page.locator('[data-reset-plan] h2').allTextContents();
  const stopping=await page.locator('[data-reset-detail="stop"]').allTextContents();
  assert.equal(headings.length,2);
  assert.equal(stopping.length,2);
  assert.match(stopping[1],/不愿意/);
  await checkWidth(page);
  await picture(page,id,'03-compare');
  assert.equal(await page.locator('[data-action*="save"],[data-action*="share"],input,canvas').count(),0);
  await press(page.getByRole('button',{name:'回到情境'}));
  await scene.waitFor();
  assert.equal(await page.locator('[data-reset-plan]').count(),0);
  await press(page.getByRole('link',{name:'返回测试目录'}));
  await page.waitForURL(at('/candidate/'));
  return {parentReport:report,twoWays:headings,stopping,clearedOnReturn:true,returnFocus:null,reportOnly:true};
}

let failed=0;
for(const [id,count] of Object.entries(cases)){
  const context=await browser.newContext({viewport:{width:320,height:600},hasTouch:true,isMobile:true,
    reducedMotion:'reduce',acceptDownloads:true});
  const page=await context.newPage();
  page.setDefaultTimeout(6000);
  const requests=[];
  const errors=[];
  const failures=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',response=>{if(response.status()>=400)failures.push([response.url(),response.status()]);});
  page.on('request',request=>requests.push([request.method(),request.url()]));
  const press=locator=>locator.tap();
  try{
    await page.goto(at('/candidate/'));
    const directory=page.getByRole('navigation',{name:'按主题浏览'});
    await directory.waitFor();
    assert.equal(await page.locator('#test-cards-grid .mq-test').count(),12);
    if(id==='spirit-animal'){
      await picture(page,'catalog','00-first-screen');
      const home=await page.evaluate(()=>({
        hero:document.querySelector('.mq-hero').innerText,
        promise:document.querySelector('#tests-section .mq-section-head').innerText,
        privacy:document.querySelector('#candidate-privacy').innerText,
        cards:[...document.querySelectorAll('#test-cards-grid .mq-test')].map(card=>({
          id:card.dataset.testId??card.dataset.internalPractice,
          type:card.querySelector('.mq-category')?.textContent??null,
          title:card.querySelector('.mq-test-text strong')?.textContent??null,
          link:card.getAttribute('href'),
        })),
      }));
      emit({check:'rendered-directory-copy',...home});
    }
    const entry=id==='daily-reset-reflection'?'ei-person':id;
    const selector=`#test-cards-grid :is([data-test-id="${entry}"],[data-internal-practice="${entry}"])`;
    await press(page.locator(selector));
    const result=id==='sequence-memory'?await memory(page,id,press):id==='study-recall-practice'?await study(page,id,press):
      id==='daily-reset-reflection'?await daily(page,id,press):await quiz(page,id,count,press);
    assert.deepEqual(errors,[]);
    assert.deepEqual(failures,[]);
    assert.ok(requests.every(([method,url])=>method==='GET'&&new URL(url).origin===site.origin&&!new URL(url).pathname.startsWith('/api/')));
    const storage=await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length}));
    if(id!=='spirit-animal')assert.deepEqual(storage,{local:0,session:0});
    emit({id,result:'pass',...result,storage,requests:requests.length});
  }catch(error){
    failed++;
    await picture(page,id,'xx-failure').catch(()=>{});
    emit({id,result:'fail',error:error.stack,errors,failures,url:page.url()});
  }finally{
    await context.close();
  }
}
await browser.close();
await site.close();
emit({summary:{passed:Object.keys(cases).length-failed,failed,browser:browser.version(),viewport:[320,600]}});
if(failed)process.exitCode=1;
