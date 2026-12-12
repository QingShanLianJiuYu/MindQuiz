import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [variant,out,strategy='different',engine='chromium']=process.argv.slice(2);
const folder=resolve(variant,'source');
const {startCandidateArtifact}=await import(folder+'/scripts/serve-candidate-artifact.mjs');
const {startWorkbenchCandidate}=await import(folder+'/scripts/build-workbench-candidate.mjs');
const api=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const dir=resolve(variant);
const sites={a:await startCandidateArtifact({root:resolve(dir,'a')}),shop:await startWorkbenchCandidate(resolve(dir,'shop'))};
const browser=await api[engine].launch();
for(const scale of [200,150])for(const [width,height] of [[320,568],[375,667]])for(const scope of ['a','shop']){
 const portrait={width,height},landscape={width:height,height:width};
 const name=[scope,width+'x'+height,scale,strategy,engine].join('-');const file=resolve(out,name);
 await mkdir(file,{recursive:true});
 const page=await browser.newPage({viewport:portrait,hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce',locale:'zh-CN'});
 page.setDefaultTimeout(5000);
 const action=name=>page.locator('[data-action="'+name+'"]');
 const option=index=>page.locator('[data-option-index="'+index+'"]');
 const data={name,engine,version:browser.version(),scope,width,height,scale,strategy,manifest:createHash('sha256').update(await readFile(resolve(dir,scope,scope==='a'?'artifact-manifest.json':'internal-manifest.json'))).digest('hex'),stages:[],errors:[]};page.on('pageerror',e=>data.errors.push(e.message));
 const tabTo=async(loc)=>{
   let i=0;while(!await loc.evaluate(n=>n===document.activeElement)){
      assert.ok(++i<15,'Tab missed '+loc.toString());
      await page.keyboard.press('Tab');
   }
 };
 const record=async(step,reference)=>{
   const row=await page.evaluate(ref=>{
      const scroll=document.querySelector('#modal-content')||document.scrollingElement;
      const focused=document.activeElement;
      const r=focused.getBoundingClientRect();
      const focusHit=focused.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      const full=focusHit&&r.top>=-.5&&r.bottom<=innerHeight+.5&&r.left>=-.5&&r.right<=innerWidth+.5;
      const label=focused.querySelector('span:last-child')||focused;
      const range=document.createRange();range.selectNodeContents(label);
      const lines=[...range.getClientRects()].map(r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right,hit:focused.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));
      const textState=lines.every(l=>l.top>=-.5&&l.bottom<=innerHeight+.5&&l.left>=-.5&&l.right<=innerWidth+.5&&l.hit)?'full':lines.every(l=>l.top>=innerHeight||l.bottom<=0)?'outside':'partial';
      return {vw:innerWidth,vh:innerHeight,y:scroll.scrollTop,max:scroll.scrollHeight-scroll.clientHeight,xmax:scroll.scrollWidth-scroll.clientWidth,question:document.querySelector('[data-quiz-current]')?.textContent,answered:document.querySelector('[data-quiz-answered]')?.textContent,selected:document.querySelector('[data-option-index][aria-pressed=true]')?.dataset.optionIndex,focus:focused.dataset.action||focused.tagName,focusIndex:focused.dataset.optionIndex,sameControl:focused===ref,focusHit,full,top:r.top,bottom:r.bottom,lines,textState,text:label.textContent.trim(),font:getComputedStyle(label).fontSize};
   },reference);
   data.stages.push({step,...row});assert.equal(row.xmax,0,'horizontal overflow');return row;
 };
 const read=async()=>{
   const position=()=>page.evaluate(()=>{const n=document.querySelector('#modal-content')||document.scrollingElement;return {y:n.scrollTop,max:n.scrollHeight-n.clientHeight}});
   const b=await position();
   if(b.y>=b.max-1)return;
   await page.keyboard.press('PageDown');await page.waitForTimeout(260);
   await page.keyboard.press('End');await page.waitForTimeout(320);await page.waitForFunction(()=>{const n=document.querySelector('#modal-content')||document.scrollingElement;return n.scrollTop+n.clientHeight>=n.scrollHeight-1});
   await page.keyboard.press('Home');await page.waitForFunction(()=>{const n=document.querySelector('#modal-content')||document.scrollingElement;return n.scrollTop<=1});
 };
 try{
   if(engine==='chromium') { const cdp=await page.context().newCDPSession(page); await cdp.send('Page.setFontSizes',{fontSizes:{standard:scale*16/100}}); }
   await page.goto(scope==='a'?sites.a.url+'tests/spirit-animal':sites.shop.url);
   await action('start-test').waitFor();
   if(engine==='webkit') await page.evaluate(scale=>document.documentElement.style.setProperty('font-size',scale+'%','important'),scale);
   await page.evaluate(()=>document.fonts.ready);

   await tabTo(action('start-test'));await page.keyboard.press('Enter');
   for(let i=1;i<=2;i++){
     await page.locator('[data-quiz-current]').filter({hasText:new RegExp('^'+i+'$')}).waitFor();
     const chosen=strategy==='different'?2:3;
     await tabTo(option(chosen));await page.keyboard.press('Enter');
     await tabTo(option(3));
     const ref=await option(3).elementHandle();
     const before=await record('Q'+i+'-before',ref);await page.screenshot({path:resolve(file,'Q'+i+'-before.png')});
     assert.equal(before.selected,String(chosen));assert.equal(before.focusIndex,'3');
     await page.setViewportSize(i===1?landscape:portrait);
     await page.waitForTimeout(100);
     const early=await record('Q'+i+'-100ms',ref);
     await page.waitForTimeout(450);
     const rotated=await record('Q'+i+'-rotated',ref);
     await page.screenshot({path:resolve(file,'Q'+i+'-rotated.png')});
     for(const s of [early,rotated]){
      assert.equal(s.question,String(i));assert.equal(s.selected,String(chosen));
      assert.equal(s.focusIndex,'3');assert.ok(s.sameControl);assert.equal(s.text,before.text);
      assert.equal(s.answered,before.answered);
     }
     if(strategy!=='tab'){
       await page.keyboard.press('Space');await page.waitForTimeout(340);
       const space=await record('Q'+i+'-space',ref);
       await page.screenshot({path:resolve(file,'Q'+i+'-space.png')});
       assert.equal(space.question,String(i));assert.equal(space.selected,'3');assert.equal(space.answered,before.answered);
     }
     await page.keyboard.press('Tab');
     const next=await record('Q'+i+'-tab',ref);
     await page.screenshot({path:resolve(file,'Q'+i+'-tab.png')});
     assert.equal(next.question,String(i));assert.equal(next.selected,'3');
     assert.ok(next.focusHit,'focus off screen after tab');
     await tabTo(action('next-question'));await page.keyboard.press('Enter');
   }
   await page.locator('[data-quiz-current]').filter({hasText:/^3$/}).waitFor();
   assert.deepEqual(data.errors,[]);
   for(const s of data.stages.filter(s=>/-100ms|-rotated|-space/.test(s.step))) {
    assert.ok(s.full && s.textState==='full',s.step+' visibility '+s.textState+' top '+s.top+' bottom '+s.bottom);
   }
   data.exit=0;
 }catch(e){data.exit=1;data.failure=e.stack;process.exitCode=1;await page.screenshot({path:resolve(file,'failure.png')});}
 finally{
   await page.close();
   await writeFile(resolve(file,'results.json'),JSON.stringify(data,null,2));
   console.log(JSON.stringify({name,exit:data.exit,failure:data.failure,rotated:data.stages.filter(s=>s.step.endsWith('-rotated')).map(s=>[s.focusHit,s.textState,Math.round(s.top),Math.round(s.bottom)])}));
 }
}
await browser.close();await sites.a.close();await sites.shop.close();
