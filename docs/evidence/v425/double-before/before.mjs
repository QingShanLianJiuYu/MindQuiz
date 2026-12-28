// Isolated loopback with synthetic answers only. No script-generated UI events.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const [folder,out,source='.']=process.argv.slice(2);
const root=resolve(folder);
const {chromium}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const sha=buf=>createHash('sha256').update(buf).digest('hex');
const {startCandidateArtifact}=await import(pathToFileURL(resolve(source,'scripts/serve-candidate-artifact.mjs')));
await mkdir(out);
const site=await startCandidateArtifact({root});
const log=v=>console.log(JSON.stringify(v));
let browser;
async function run(mode){
 const viewport={width:375,height:812};
 const context=await browser.newContext({viewport,locale:'zh-CN',reducedMotion:'reduce',hasTouch:mode==='touch',isMobile:mode==='touch'});
 const id='communication-style',key='mindquiz.p02-r01.draft.'+id;
 const page=await context.newPage();page.setDefaultTimeout(30000);
 const shot=tag=>page.screenshot({path:resolve(out,mode+'-'+tag+'.png')});
 const modal=page.locator('#modal-content');
 const action=a=>modal.locator('[data-action="'+a+'"]');
 const raw=async()=>page.evaluate(k=>localStorage.getItem(k),key);
 const stamp=s=>({bytes:s==null?0:Buffer.byteLength(s),sha256:s==null?null:sha(s)});
 const events=[];
 page.on('pageerror',e=>events.push(e.message));
 try{
   const intro=site.url+'tests/'+id;
   await page.goto(intro);
   await action('start-test').press('Enter');
   for(const n of [0,2]){
      await modal.locator('[data-option-index="'+n+'"]').press('Enter');
      await action('next-question').press('Enter');
   }
   await action('candidate-draft').press('Space');
   await modal.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
   const before=await raw();const fixture=JSON.parse(before);
   assert.deepEqual(fixture.choices,{'C-01':'C-01-A','C-02':'C-02-C'});
   assert.equal(fixture.questionId,'C-03');
   await page.goto(intro);
   await action('restart-test').waitFor();
   await page.evaluate(()=>document.fonts.ready.then(()=>true));
   const clearBox=await action('restart-test').boundingBox();
   const x=Math.round(clearBox.x+clearBox.width/2),y=Math.round(clearBox.y+clearBox.height/2);
   await shot('intro');
   await page.goto(site.url);
   const card=page.locator('.mq-test[data-test-id="'+id+'"]');
   await card.waitFor();
   await page.evaluate(()=>document.fonts.ready.then(()=>true));
   const scrollY=await card.evaluate((n,y)=>{
     const r=n.getBoundingClientRect();
     window.scrollBy({top:r.top+r.height/2-y,behavior:'instant'});
     return window.scrollY;
   },y);
   const cardBox=await card.boundingBox();
   const hit=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.dataset.testId,[x,y]);
   assert.equal(hit,id);
   await shot('catalog');assert.equal(await raw(),before);
   await page.evaluate(()=>{
      window.trace=[];
      for(const type of ['pointerdown','pointerup','click','dblclick'])window.addEventListener(type,e=>{
        const n=e.target.closest('button');
        const row={type,t:e.timeStamp,kind:e.pointerType,x:e.clientX,y:e.clientY,detail:e.detail,trusted:e.isTrusted,
          target:n?.dataset.action??e.target.tagName,test:n?.dataset.testId};
        window.trace.push({row,e});
      },true);
   });
   if(mode==='mouse')await page.mouse.dblclick(x,y,{delay:0});
   else {await page.touchscreen.tap(x,y);await page.waitForTimeout(25);await page.touchscreen.tap(x,y);}
   await page.waitForTimeout(450);
   const after=await raw();
   await shot('after');
   const trace=await page.evaluate(()=>window.trace.map(({row,e})=>({...row,prevented:e.defaultPrevented})));
   const clicks=trace.filter(e=>e.type==='click');
   const downs=trace.filter(e=>e.type==='pointerdown');
   const ms=rows=>rows.length<2?null:Math.round((rows[1].t-rows[0].t)*1000)/1000;
   const first=await modal.locator('[data-quiz-current]').textContent({timeout:400}).catch(()=>null);
   const receipt={mode,viewport,id,scrollY,x,y,cardBox,clearBox,trace,downDelta:ms(downs),clickDelta:ms(clicks),
     start:stamp(before),end:stamp(after),preserved:before===after,first,canResume:await action('resume-test').isVisible(),errors:events};
   log(receipt);
   assert.deepEqual(events,[]);assert.equal(clicks.length,2);
   assert(clicks.every(e=>e.trusted));assert.equal(clicks[0].target,'open-intro');assert.equal(clicks[0].test,id);
   assert.equal(clicks[1].target,'restart-test');
 }finally{await context.close();}
}
try{
 browser=await chromium.launch({executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
 log({engine:'chromium',version:browser.version(),digest:sha(await readFile(resolve(root,'artifact-manifest.json')))});
 for(const mode of ['mouse','touch'])await run(mode);
}finally{await browser?.close();await site.close();}
