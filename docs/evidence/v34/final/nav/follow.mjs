import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {writeFile} from 'node:fs/promises';
import {startCandidateArtifact} from '/workspace/MindQuiz/scripts/serve-candidate-artifact.mjs';
const engine=process.argv[2];
const browser=await createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')[engine].launch();
const site=await startCandidateArtifact({root:resolve('../../mobile/wenquanyi/a')});
const rows=[];
try{
for(const size of [24,32])for(const [width,height] of [[375,667],[320,568],[550,978]]){
 const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 p.setDefaultTimeout(2600);
 if(engine==='chromium'){
  const cdp=await p.context().newCDPSession(p);await cdp.send('Page.setFontSizes',{fontSizes:{standard:size}});
 }
 for(const target of ['#candidate-home','#tests-section','#history-section','#candidate-privacy']){
  const row={engine,width,height,size,target};rows.push(row);
  try{
    await p.goto(site.url,{waitUntil:'load'});
    await p.reload({waitUntil:'load'});
    if(engine==='webkit')await p.evaluate(size=>{document.documentElement.style.fontSize=size/16*100+'%'},size);
    await p.locator('.mq-site-nav a').first().waitFor();
    await p.evaluate(()=>document.fonts.ready);
    await p.keyboard.press('Home');
    for(let i=0;i<8&&!(await p.evaluate(target=>document.activeElement.hash===target && document.activeElement.closest('nav')!==null,target));i++)await p.keyboard.press('Tab');
    row.active=await p.evaluate(()=>document.activeElement.hash);
    if(row.active!==target)throw new Error('lost focus');
    await p.keyboard.press('Enter');
    await p.waitForFunction(target=>{
      const r=document.querySelector(target).getBoundingClientRect();
      return location.hash===target&&r.top<innerHeight&&r.bottom>0;
    },target);
    await p.waitForTimeout(100);
    row.result=await p.evaluate(target=>{const r=document.querySelector(target).getBoundingClientRect();return {hash:location.hash,top:r.top,bottom:r.bottom,inner:innerWidth,doc:document.documentElement.scrollWidth};},target);
    if(row.result.hash!==target||row.result.inner!==width||row.result.doc>width)throw new Error('navigation failed');
  }catch(e){row.error=e.message;console.error(JSON.stringify(row));process.exitCode=1;}
 }
 await p.close();
}
}finally{
 await writeFile('follow-'+engine+'.json',JSON.stringify(rows,null,2));
 console.log(engine,rows.length,rows.filter(r=>r.error).length);
 await browser.close();await site.close();
}
