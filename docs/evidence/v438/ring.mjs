import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const [root] = process.argv.slice(2);
const { startCandidateArtifact } = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const { chromium, webkit } = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const site = await startCandidateArtifact({ root });
console.log(JSON.stringify({manifest:createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex')}));
const output = process.argv[3];
const portrait = process.argv[4] === '--portrait';
const viewport = portrait ? {width:320,height:568} : {width:568,height:320};
const scale = portrait ? '150%' : '200%';
const log=o=>console.log(JSON.stringify(o));
try{
 for(const engine of [chromium,webkit]){
 const b=await engine.launch({executablePath:engine===chromium?process.env.MQ_CHROMIUM_EXECUTABLE:process.env.MQ_WEBKIT_EXECUTABLE});
 try{
 for(const [id,answer] of Object.entries({'spirit-animal':'3421422313','communication-style':'122431','happiness-source':'344134','ei-person':'1234123','meeting-role':'11111'})){
  if (!portrait && id !== 'spirit-animal') continue;
  const p=await b.newPage({viewport,reducedMotion:'reduce'});p.setDefaultTimeout(6000);
  const events=[];p.on('pageerror',e=>events.push(e.name));p.on('download',()=>events.push('download'));
  const m=p.locator('#modal-content'),act=k=>m.locator('[data-action="'+k+'"]'),press=k=>act(k).press('Enter');
  const opt=i=>m.locator('[data-option-index="'+(answer[i]-1)+'"]');
  let step='start';
  const measure=async(k,el)=>{
   step=k;
   const metrics=await el.evaluate(async node=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const box=node.getBoundingClientRect(),a=document.querySelector('#modal-content'),panel=a.getBoundingClientRect();
    const css=getComputedStyle(node); return {outline:[css.outlineStyle,css.outlineWidth,css.outlineOffset,css.scrollMarginBlock],focused:document.activeElement===node,top:Math.round(box.top),bottom:Math.round(box.bottom),height:Math.round(box.height),limit:[Math.round(panel.top),Math.round(panel.bottom)],overflow:a.scrollWidth-a.clientWidth,hit:node.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))};
   });
   log({engine:engine.name(),id,step,...metrics});
   if(k==='share'||k.startsWith('return-')||!metrics.hit||metrics.overflow>1||!metrics.focused||metrics.top<metrics.limit[0]||metrics.bottom>metrics.limit[1])await p.screenshot({path:resolve(output,engine.name()+'-'+id+'-'+k+'.png')});
  };
  try{
   await p.goto(site.origin+'/candidate/');await p.evaluate(size => document.documentElement.style.fontSize = size, scale);
   await p.locator('.mq-test[data-test-id="'+id+'"]').press('Enter');await press('start-test');
   await opt(0).press('Enter');await press('next-question');await opt(1).press('Enter');await act('candidate-draft').check();
   await m.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
   step='resume';await p.reload();await p.evaluate(size => document.documentElement.style.fontSize = size, scale);await press('resume-test');
   assert.equal(await opt(1).getAttribute('aria-pressed'),'true');await press('go-back');assert.equal(await opt(0).getAttribute('aria-pressed'),'true');await press('next-question');await press('next-question');
   for(let i=2;i<answer.length;i++){step='question-'+i;await opt(i).press('Enter');await press('next-question')}
   step='report';await act('candidate-share').waitFor();const text=await m.locator('[data-result-key]').allInnerTexts();assert.ok(text.length);
   await press('candidate-share');await m.locator('.mq-share-preview canvas').waitFor();assert.equal(await m.locator('input:checked').count(),0);
   await p.keyboard.press('Escape');await act('candidate-share').waitFor();await measure('share',act('candidate-share'));
   const ids=await m.locator('.mq-related [data-test-id]').evaluateAll(els=>els.map(e=>e.dataset.testId));assert.ok(ids.length);
   for(const target of ids){
    const card=m.locator('.mq-related [data-test-id="'+target+'"]');step='related-'+target;
    await card.press('Enter');const ret=m.locator('[data-report-return]');await ret.waitFor();
    if (!portrait) {
      await p.keyboard.press('Tab');await measure('return-'+target,ret);
      await p.keyboard.press('Tab');await measure('start-'+target,act('start-test'));
    }
    await ret.press('Enter');await card.waitFor();
    await measure('back-'+target,card);assert.deepEqual(await m.locator('[data-result-key]').allInnerTexts(),text);
   }
   assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);assert.deepEqual(events,[]);log({id,engine:engine.name(),done:true,ids});
  }catch(e){log({engine:engine.name(),id,step,error:e.message.split('\n')[0]});process.exitCode=1}
  finally{await p.close()}
 }
 }finally{await b.close()}
 }
}finally{await site.close()}
