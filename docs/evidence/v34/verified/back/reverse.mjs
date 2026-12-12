import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const [variant,sizes] = process.argv.slice(2);
const {startCandidateArtifact}=await import(pathToFileURL(resolve(variant,'source/scripts/serve-candidate-artifact.mjs')));
const {startWorkbenchCandidate}=await import(pathToFileURL(resolve(variant,'source/scripts/build-workbench-candidate.mjs')));
const {webkit,chromium} = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium;
const browser=await engine.launch();
const site=await startCandidateArtifact({root:resolve(variant,'a')});
const shop=await startWorkbenchCandidate(resolve(variant,'shop'));
const journeys=[['fox',site.url+'tests/spirit-animal','CDBADBBCAC'],['shop',shop.url,'ACBDADC']];
const digest=async path=>createHash('sha256').update(await readFile(resolve(variant,path))).digest('hex');
const log=e=>console.log(JSON.stringify(e));
const targets=JSON.parse(sizes??'[[375,667],[320,568],[390,844]]');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
try {
 log({variant,engine:engine.name(),version:browser.version(),a:await digest('a/artifact-manifest.json'),shop:await digest('shop/internal-manifest.json')});
 for(const [width,height] of targets) for(const [quiz,url,letters] of journeys) {
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,locale:'zh-CN'});
  page.setDefaultTimeout(5500);
  const action=n=>page.locator('[data-action="'+n+'"]');
  const current=page.locator('[data-quiz-current]');
  const compact={quiz,width,height,letters};
  const original=[];
  const where=()=>page.evaluate(()=>({
    q:Number(document.querySelector('[data-quiz-current]')?.textContent),
    answered:Number(document.querySelector('[data-quiz-answered]')?.textContent),
    selected:document.querySelector('.mq-option[aria-pressed=true]')?.dataset.optionId??null,
    draft:document.querySelector('[data-action=candidate-draft]')?.checked??false,
    scroll:document.querySelector('#modal-content')?.scrollTop??scrollY
  }));
  await page.goto(url);
  await action('start-test').tap();
  await page.evaluate(()=>{
   window.tr=[];
   for(const name of ['pointerdown','click']) addEventListener(name,e=>{
     const hit=e.target.closest('button,[data-action],label');
     window.tr.push({name,t:e.timeStamp,id:e.pointerId,x:e.clientX,y:e.clientY,detail:e.detail,hit:hit?.dataset.action??hit?.tagName??'none',option:hit?.dataset.optionId,
       q:Number(document.querySelector('[data-quiz-current]')?.textContent),
       answer:document.querySelector('.mq-option[aria-pressed=true]')?.dataset.optionId??null});
   },{capture:true});
  });
  for(const [i,c] of [...letters].entries()) {
   assert.equal(await current.innerText(),String(i+1));
   const option=page.locator('[data-option-index="'+ 'ABCD'.indexOf(c)+'"]');
   original.push(await option.getAttribute('data-option-id'));
   await option.tap();
   assert.equal((await where()).selected,original[i]);
   if(i<letters.length-1) await action('next-question').tap();
  }
  log({...compact,event:'complete-unsubmitted',original,state:await where()});
  for(let from=letters.length;from>=2;from--){
   await pause(390);
   const before=await where();
   assert.equal(before.q,from);
   const back=action('go-back');
   await back.scrollIntoViewIfNeeded();
   const box=await back.boundingBox();
   const x=box.x+box.width/2,y=box.y+box.height/2;
   const hit=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.dataset.action,[x,y]);
   assert.equal(hit,'go-back');
   await page.evaluate(()=>{window.tr=[]});
   await page.touchscreen.tap(x,y);
   const first=await where();
   await page.touchscreen.tap(x,y);
   await pause(100);
   const second=await where();
   const trace=await page.evaluate(()=>window.tr);
   const expected=original[from-2];
   const overwritten=second.q===first.q && first.selected===expected && second.selected!==first.selected;
   const double=second.q===from-2;
   log({...compact,event:'pair',from,x,y,before,expected,first,second,trace,overwritten,double});
   assert.equal(first.q,from-1);
   assert.equal(first.selected,expected);
   assert.equal(first.answered,letters.length);
   assert.ok(second.q===from-1||double);
   if(double) {
    await pause(390);
    await action('next-question').tap();
    assert.equal((await where()).q,from-1);
   }
  }
  const retained=[];
  for(let n=1;n<=letters.length;n++) {
   const {q,selected}=await where();
   assert.equal(q,n);
   retained.push(selected);
   if(n<letters.length) await action('next-question').press('Enter');
  }
  log({...compact,event:'readback-unsubmitted',original,retained,changed:retained.filter((x,i)=>x!==original[i]),storage:await page.evaluate(()=>[localStorage.length,sessionStorage.length])});
  await page.close();
 }
} finally { await browser.close();await site.close();await shop.close(); }
