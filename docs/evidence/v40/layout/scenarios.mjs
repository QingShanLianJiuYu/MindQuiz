// node scenarios.mjs <root with source/ and a/> <chromium|webkit> <output dir>
// All traffic stays on the candidate loopback listener. No product CSS fixes applied.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root,engine,out]=process.argv.slice(2);
const hold=Number(process.env.MQ_HOLD_MS ?? 10000);
assert(root && ['chromium','webkit'].includes(engine) && out && Number.isFinite(hold) && hold>=0);
await mkdir(out,{recursive:true});
const {startCandidateArtifact}=await import(pathToFileURL(resolve(root,'source/scripts/serve-candidate-artifact.mjs')));
const site=await startCandidateArtifact({root:resolve(root,'a')});
const browser=await createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')[engine].launch();
const emit=row=>console.log(JSON.stringify(row));
const testPath='tests/spirit-animal/';
const viewport={width:320,height:568};
const failures=[];

async function run(mode) {
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,javaScriptEnabled:mode!=='nojs',reducedMotion:'reduce'});
  page.setDefaultTimeout(8500);
  let entries=0, documents=0, blocked=true;
  const gate=Promise.withResolvers();
  page.on('request',req=>{if(req.resourceType()==='document') documents++;});
  await page.route('**/js/candidate-entry.js',async route=>{
    entries++;
    if(mode==='slow')await gate.promise;
    if(mode==='retry' && blocked)return route.abort('failed');
    await route.continue();
  });
  const shell=page.locator('#mq-candidate-boot');
  const link=shell.locator('a');
  const start=page.locator('[data-action="start-test"]');
  const measure=async(stage,save=true)=>{
    const isIntro=stage==='intro';
    if(isIntro)await start.waitFor();
    else if(mode==='retry')await shell.locator('#mq-boot-heading').filter({hasText:'未能加载'}).waitFor();
    else await shell.waitFor();
    if(mode==='nojs')await shell.locator('noscript p').waitFor();
    await page.evaluate(()=>document.documentElement.style.fontSize='200%');
    if(mode!=='nojs')await page.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    });
    const data=await page.evaluate(()=>{
      const root=document.documentElement, boot=document.getElementById('mq-candidate-boot');
      const n=v=>Math.round(v*100)/100;
      const row={root:getComputedStyle(root).fontSize,client:root.clientWidth,doc:root.scrollWidth,
        visual:visualViewport.width,offset:visualViewport.offsetLeft,boot:!!boot,
        intro:!!document.querySelector('[data-action="start-test"]')?.getClientRects().length};
      if(!boot)return row;
      const heading=boot.querySelector('h1'),link=boot.querySelector('a'),bounds=link.getBoundingClientRect();
      const textEdges=[];
      const walker=document.createTreeWalker(boot,NodeFilter.SHOW_TEXT);
      const range=document.createRange();
      while(walker.nextNode()){
        if(!walker.currentNode.data.trim())continue;
        range.selectNodeContents(walker.currentNode);
        const boxes=[...range.getClientRects()].filter(r=>r.width>0);
        if(!boxes.length)continue;
        const node=walker.currentNode.parentElement;
        const id=node.closest('noscript')?'noscript':node.id||node.tagName;
        textEdges.push([id,n(Math.min(...boxes.map(b=>b.left))),n(Math.max(...boxes.map(b=>b.right)))]);
      }
      return {...row,heading:heading.innerText,headingFont:getComputedStyle(heading).fontSize,
        status:boot.querySelector('#mq-boot-status').innerText,noJS:boot.querySelector('noscript p')?.innerText,
        textEdges,link:[link.innerText,n(bounds.left),n(bounds.right),n(bounds.height)],
        samePage:link.href===location.href,focused:document.activeElement.id};
    });
    const problems=[];
    if(data.root!=='32px'||data.client!==320||data.visual!==320)problems.push('viewport');
    if(data.doc>320||data.offset||data.textEdges?.some(([,left,right])=>left<-.5||right>320.5))problems.push('overflow');
    if(isIntro!==data.intro || data.boot===isIntro)problems.push('unexpected state');
    if(!isIntro && (!data.heading||!data.status||!data.samePage||!data.link[0]||data.link[1]<0||data.link[2]>320||data.link[3]<44))problems.push('shell or retry');
    if(mode==='nojs'&&(!data.noJS||entries))problems.push('noscript');
    if(mode!=='nojs'&&entries!==documents)problems.push('import not reached');
    if(problems.length)failures.push({mode,stage,problems});
    emit({mode,stage,documents,entries,...data,problems});
    if(save){
      const stem=engine+'-'+mode+'-'+stage;
      if(mode==='nojs')await page.screenshot({path:resolve(out,stem+'-viewport.png')});
      await page.screenshot({path:resolve(out,stem+'.png'),fullPage:!isIntro});
    }
  };
  async function checkHit(){
    await link.evaluate(a=>a.scrollIntoView({block:'center'}));
    const hit=await link.evaluate(a=>{
      const r=a.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      return {visible:r.top>=0&&r.bottom<=visualViewport.height&&r.left>=0&&r.right<=visualViewport.width,hit:a.contains(document.elementFromPoint(x,y)),top:r.top,bottom:r.bottom};
    });
    emit({mode,documents,hit});
    assert(hit.hit&&hit.visible,'Retry link must be fully visible after scroll and hit-testable');
  }
  async function retry(){
    const count=documents;
    await checkHit();
    await Promise.all([page.waitForEvent('framenavigated',f=>f===page.mainFrame()),link.tap()]);
    await page.waitForLoadState('domcontentloaded');
    assert.equal(documents,count+1,'tap must load a fresh document');
  }
  try{
    await page.goto(site.url+testPath,{waitUntil:'load'});
    if(mode==='slow'){
      await page.evaluate(()=>document.documentElement.style.fontSize='200%');
      const started=Date.now();
      await page.waitForTimeout(hold);
      emit({mode,waited:Date.now()-started,entries});
      await measure('held');
      await checkHit();
      gate.resolve();
      await measure('intro',false);
    }else if(mode==='retry'){
      await measure('failed');
      await retry();
      await measure('still-failed',false);
      blocked=false;
      await retry();
      await measure('intro');
    }else{
      await measure('disabled');
      await retry();
      await measure('still-disabled',false);
    }
  }finally{gate.resolve();await page.close();}
}
try{
  emit({engine,version:browser.version(),viewport,hold,root:'200%',font:process.env.FONTCONFIG_FILE||'default',
    digest:createHash('sha256').update(await readFile(resolve(root,'a/artifact-manifest.json'))).digest('hex')});
  for(const mode of ['retry','nojs','slow']){
    try{await run(mode);}
    catch(error){failures.push({mode,error:error.message});console.error(error);}
  }
  emit({failures});
  if(failures.length)process.exitCode=1;
}finally{await browser.close();await site.close();}
