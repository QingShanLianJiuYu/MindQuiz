import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [directory,engine,output]=process.argv.slice(2);
const {startCandidateArtifact}=await import(pathToFileURL(resolve(directory,'source/scripts/serve-candidate-artifact.mjs')));
const { [engine]:runner }=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const root=resolve(directory,'a');
const site=await startCandidateArtifact({root});
const digest=createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex');
const browser=await runner.launch();
const log=x=>console.log(JSON.stringify(x));
const failures=[];
log({engine,version:browser.version(),digest});
async function run(width,height,id,mode,shot=false) {
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(6500);
  try {
    await page.goto(site.url);
    const card=page.locator('[data-action="open-intro"][data-test-id="'+id+'"]');
    const start=page.locator('[data-action="start-test"]');
    await card.waitFor();
    if(shot&&mode==='single')await page.screenshot({path:resolve(output,engine+'-catalog.jpg'),quality:84});
    await card.tap();
    await start.waitFor();
    await start.scrollIntoViewIfNeeded();
    const point=await start.evaluate(node=>{
      const r=node.getBoundingClientRect();
      const x=Math.floor((r.left+r.right)/2),y=Math.floor((r.top+r.bottom)/2);
      if(!node.contains(document.elementFromPoint(x,y)))return null;
      window.actions=[];
      document.addEventListener('pointerdown',event=>{
        const element=event.target.closest('[data-action]');
        window.actions.push({x:event.clientX,y:event.clientY,at:Math.round(event.timeStamp),trusted:event.isTrusted,type:event.pointerType,action:element?.dataset.action,id:element?.dataset.optionId});
      },{capture:true,passive:true});
      return {x,y};
    });
    assert.ok(point);
    const capture=async name=>{if(shot)await page.screenshot({path:resolve(output,engine+'-'+width+'-'+name+'.jpg'),quality:84})};
    if(mode==='single')await capture('start');
    await page.touchscreen.tap(point.x,point.y);
    await page.waitForTimeout(mode==='late'?500:100);
    if(mode==='repeat'||mode==='late')await page.touchscreen.tap(point.x,point.y);
    if(mode==='elsewhere')await page.locator('[data-option-id="A-01-B"]').tap();
    await page.locator('[data-quiz-current]').waitFor();
    const data=await page.evaluate(()=>({
      actions:window.actions,
      question:document.querySelector('[data-quiz-current]').innerText,
      count:document.querySelector('[data-quiz-answered]').innerText,
      selected:document.querySelector('[data-option-id][aria-pressed=true]')?.dataset.optionId||null,
      error:document.querySelector('[role=alert]:not([hidden])')?.innerText||null,
    }));
    const delay=data.actions.length===2?data.actions[1].at-data.actions[0].at:null;
    const expect=mode==='elsewhere'?'A-01-B':mode==='late'?'A-01-D':null;
    const ok=data.count===(expect?'1':'0')&&data.selected===expect&&data.error===null;
    log({width,height,id,mode,delay,expect,ok,...data});
    if (!ok)failures.push([id,mode,data.selected,data.error]);
    await capture(mode);
    assert.equal(data.question,'1');
    if(mode==='repeat'||mode==='elsewhere')assert.ok(delay>0&&delay<350, 'Tap timing outside test range');
    if(mode==='late')assert.ok(delay>350);
    assert.equal(data.actions[0].action,'start-test');
    assert.ok(data.actions.every(p=>p.trusted && p.type==='touch'));
  } finally {await page.close();}
}
try {
  for(const mode of ['single','repeat','late','elsewhere']) await run(375,667,'spirit-animal',mode,mode==='single'||mode==='repeat');
  for(const id of site.manifest.testIds.filter(id=>id!=='spirit-animal'))await run(375,667,id,'repeat');
  assert.deepEqual(failures,[]);
} finally {await browser.close();await site.close();}
