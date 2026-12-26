// Run at the shipping-source checkout. All answers are synthetic.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
const [five,radio,out]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const load=path=>import(pathToFileURL(resolve(path)));
const {startCandidateArtifact}=await load('scripts/serve-candidate-artifact.mjs');
const {startWorkbenchCandidate}=await load('scripts/build-workbench-candidate.mjs');
const {chromium,webkit}=createRequire(join(resolve(process.env.QA_BROWSER_DIR),'package.json'))('playwright');
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium;
const executablePath=engine===webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE;
const browser=await engine.launch({executablePath});
const log=row=>console.log(JSON.stringify({engine:engine.name(),version:browser.version(),...row}));
const focus=page=>page.evaluate(async()=>{
 await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 const e=document.activeElement,box=e.getBoundingClientRect();
 const desc=n=>({name:n.innerText.split('\n')[0].slice(0,32),action:n.dataset.action??n.tagName,winner:n.dataset.winnerKey});
 const root=document.querySelector('#modal-content')??document.querySelector('#player');
 const before=[...root.querySelectorAll('button:enabled,details > summary,input:enabled,a[href]')].filter(n=>(n.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)&&n.getClientRects().length);
 return {...desc(e),top:Math.round(box.top),bottom:Math.round(box.bottom),scroll:Math.round(document.querySelector('#modal-content')?.scrollTop??scrollY),prev:before.length?desc(before.at(-1)):null};
});
async function to(page,selector){
 for(let i=0;i<40;i++){
  if(await page.evaluate(s=>document.activeElement.matches(s),selector))return;
  await page.keyboard.press('Tab');
 }
 assert.fail('Tab did not reach '+selector);
}
async function exercise(site,scope){
 const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce',locale:'zh-CN'});
 page.setDefaultTimeout(12000);
 const errors=[];
 await page.route('**/*',route=>new URL(route.request().url()).origin===site.origin?route.continue():route.abort());
 page.on('pageerror',err=>errors.push(err.message));
 const key=k=>page.keyboard.press(k);
 const shot=label=>engine===chromium?page.screenshot({path:join(out,scope+'-'+label+'.png'),animations:'disabled'}):null;
 try{
  await page.goto(site.url);
  if(scope==='five')await page.locator('.mq-test[data-test-id="meeting-role"]').press('Enter');
  await page.locator('[data-action=start-test]').press('Enter');
  const answers=scope==='five'?'11111':'111111';
  for(const n of answers){await key(n);await page.locator('[data-action=next-question]').press('Enter');}
  const winners=await page.locator('[data-result-key]').evaluateAll(rows=>rows.map(row=>row.dataset.resultKey));
  assert.equal(winners.length,scope==='five'?5:3);
  const jump='[data-action=candidate-report-jump]';
  await to(page,jump);
  await key('Enter');
  await page.locator('[data-result-heading]:focus').waitFor();
  const destination=await focus(page);await shot('jump');
  await key('Shift+Tab');
  const previous=await focus(page);await shot('reverse');
  log({scope,answers,winners,destination,previous});
  if(scope==='five'){
   await to(page,'[data-action=candidate-report-actions]');
   await key('Enter');
   await to(page,'[data-action=candidate-save]');
   await key('Enter');await page.locator('.mq-report-tools [role=status]:focus').waitFor();
   const saved=await focus(page);await shot('save');
   await key('Shift+Tab');
   const reverseSave=await focus(page);
   log({scope,saved,reverseSave});
   await to(page,'[data-action=candidate-report-actions]');await key('Enter');
   await to(page,'[data-action=open-recommend]');
   const source=await focus(page);
   await key('Enter');
   await page.locator('[data-report-return]').waitFor();
   await page.goBack();
   await page.locator('[data-result-key]').first().waitFor();
   assert.equal(await page.locator('[data-result-key]').count(),5);
   const back=await focus(page);
   log({scope,source,back,errors});
  }else{
   await page.reload();
   await page.locator('[data-action=start-test]').waitFor();
   log({scope,reload:await focus(page),entries:await page.locator('[data-result-key]').count(),storage:await page.evaluate(()=>[localStorage.length,sessionStorage.length]),errors});
  }
 }finally{await page.close();}
}
try{
 for(const scope of ['five','radio']){
  const site=scope==='five'?await startCandidateArtifact({root:five}):await startWorkbenchCandidate(radio);
  try{await exercise(site,scope);}finally{await site.close();}
 }
}finally{await browser.close();}
