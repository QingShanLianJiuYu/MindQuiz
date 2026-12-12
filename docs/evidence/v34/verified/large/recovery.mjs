import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {startCandidateArtifact} from '/workspace/MindQuiz/scripts/serve-candidate-artifact.mjs';
import {startWorkbenchCandidate} from '/workspace/MindQuiz/scripts/build-workbench-candidate.mjs';
const [input,mode,engineName='chromium',portrait='all']=process.argv.slice(2);
const { [engineName]:engine }=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const dir=resolve('../recovery');
const sites={a:await startCandidateArtifact({root:resolve(dir,'a')}),shop:await startWorkbenchCandidate(resolve(dir,'shop'))};
const browser=await engine.launch({executablePath:engineName==='webkit'?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE});
const hash=async f=>createHash('sha256').update(await readFile(f)).digest('hex');
async function test(scope,width,height,scale){
 const animal=scope==='a';
 const name=[scope,width+'x'+height,scale,mode,input,engineName].join('-');
 const file=resolve('recovery',name);
 await mkdir(file,{recursive:true});
 const site=sites[scope];
 const page=await browser.newPage({viewport:{width,height},screen:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce',locale:'zh-CN'});
 page.setDefaultTimeout(4500);
 const cdp=input==='touch'||mode==='standard'?await page.context().newCDPSession(page):null;
 const action=name=>page.locator('[data-action="'+name+'"]');
 const heading=page.locator('[data-quiz-heading]');
 const vector=input==='touch'?(animal?'DDDDDDDDDD':'DDDDDDD'):(animal?'CDBADBBCAC':'ACBDADC');
 const result={name,engine:engineName,version:browser.version(),input,mode,scope,width,height,scale,vector,manifest:await hash(resolve(dir,scope,animal?'artifact-manifest.json':'internal-manifest.json')),steps:[],errors:[],swipes:[],keys:[],clips:[]};
 page.on('pageerror',e=>result.errors.push(e.message));
 const shot=n=>page.screenshot({path:resolve(file,n+'.png')});
 const stage=async(label)=>{
  const info=await page.evaluate(()=>{
    const area=document.querySelector('#modal-content')||document.querySelector('#player');
    const scroller=document.querySelector('#modal-content')||document.scrollingElement;
    const font=sel=>{const n=document.querySelector(sel);return n?getComputedStyle(n).fontSize:null};
    const outside=[];
    const iter=document.createTreeWalker(area,NodeFilter.SHOW_TEXT);
    for(let n=iter.nextNode();n;n=iter.nextNode()){
      if(!n.textContent.trim())continue;
      const range=document.createRange();range.selectNodeContents(n);
      const rects=[...range.getClientRects()];
      const over=rects.find(r=>r.left< -1 || r.right>innerWidth+1);
      if(over)outside.push({text:n.textContent.trim().slice(0,36),class:n.parentElement.className,left:Math.round(over.left),right:Math.round(over.right)});
    }
    return {width:innerWidth,height:innerHeight,visualWidth:visualViewport.width,visualScale:visualViewport.scale,docWidth:document.scrollingElement.scrollWidth,scrollWidth:scroller.scrollWidth,scrollY:scroller.scrollTop,
     scrollMax:scroller.scrollHeight-scroller.clientHeight,root:font('html'),body:font('body'),heading:font('[data-quiz-heading]'),option:font('[data-option-index] span:last-child'),button:font('[data-action="next-question"]'),outside};
  });
  result.steps.push({label,...info});
  return info;
 };
 const box=async loc=>loc.evaluate(n=>{
  const r=n.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;
  const hit=n.contains(document.elementFromPoint(x,y));
  const full=hit&&r.left>=-0.5&&r.top>=-0.5&&r.right<=innerWidth+0.5&&r.bottom<=innerHeight+0.5 &&
    [r.top+2,r.bottom-2].every(v=>n.contains(document.elementFromPoint(x,v)));
  return {x,y,top:r.top,bottom:r.bottom,left:r.left,right:r.right,full,hit,focused:document.activeElement===n};
 });
 const snap=async()=>page.evaluate(()=>{
  const el=document.querySelector('#modal-content')||document.scrollingElement;
  return {y:el.scrollTop,max:el.scrollHeight-el.clientHeight,q:document.querySelector('[data-quiz-current]')?.textContent,selected:document.querySelector('[aria-pressed=true][data-option-index]')?.dataset.optionIndex};
 });
 const swipe=async (step,dy)=>{
   const b=await snap();
   const direction=Math.sign(dy);
   const distance=Math.min(height*.64,Math.max(78,Math.abs(dy)+37));
   const y0=Math.round(height*(direction>0?.82:.16));
   const x=Math.round(width*.48);
   const hit=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[data-action]')?.dataset.action??'', [x,y0]);
   for(let i=0;i<=5;i++){
    await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y:Math.round(y0-distance*i*direction/5)}]});
    await page.waitForTimeout(18);
   }
   await page.waitForTimeout(110);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.waitForTimeout(40);
   const a=await snap();
   result.swipes.push({step,hit,b,a});
   assert.equal(a.q,b.q,'uncommanded advance');
   assert.equal(a.selected,b.selected,'uncommanded answer');
   assert.ok((a.y-b.y)*direction>0,'swipe did not move '+JSON.stringify({a,b,step,dy}));
 };
 const perform=async (loc,label)=>{
  if(input==='keyboard'){
   let i=0;
   while(!await loc.evaluate(n=>document.activeElement===n)){
    assert.ok(++i<18,'Tab missed '+label+' at '+await page.evaluate(()=>document.activeElement.outerHTML.slice(0,160)));
    await page.keyboard.press('Tab');
    const current=page.locator(':focus');
    if(await current.count()){
     const focus=await box(current);
     const type=await current.evaluate(node=>node.dataset.action||node.tagName);
     result.keys.push({label,type,...focus});
     if(!focus.full){result.clips.push({label,type,...focus});if(result.clips.length===1)await shot('first-clipped-focus');}
    }
   }
   await page.keyboard.press('Enter');
  }else {
   let geometry=await box(loc);
   for(let i=0;i<8&&!geometry.full;i++){
     if(geometry.top>=0 && geometry.bottom<=height)break;
     await swipe(label,geometry.bottom>height?geometry.bottom-height:geometry.top);
     geometry=await box(loc);
   }
   (result.taps??=[]).push({label,...geometry});
   if(!geometry.full)result.clips.push({label,...geometry});
   assert.ok(geometry.hit,label+' tap impossible '+JSON.stringify(geometry));
   if(label==='Q1 D' || label==='Q1 next' || label==='start')await shot(label.replace(' ','-'));
   await page.touchscreen.tap(geometry.x,geometry.y);
  }
 };
 try {
   if(mode==='standard')await cdp.send('Page.setFontSizes',{fontSizes:{standard:scale*16/100}});
   await page.goto(animal?site.url+'tests/spirit-animal':site.url);
   await action('start-test').waitFor();
   await page.evaluate(async({scale,mode})=>{
     if(mode==='root')document.documentElement.style.setProperty('font-size',scale+'%','important');
     if(mode==='body')document.body.style.setProperty('font-size','1rem','important');
     await document.fonts.ready;
   },{scale,mode});
   await stage('intro');
   await shot('intro');
   await perform(action('start-test'),'start');
   for(let i=0;i<vector.length;i++){
    const q='Q'+(i+1);
    await page.locator('[data-quiz-current]').filter({hasText:new RegExp('^'+(i+1)+'$')}).waitFor();
    const info=await stage(q);
    if(i===0)await shot(q);
    assert.equal(info.root,(16*scale/100)+'px');assert.equal(info.option,info.root,'options did not scale');
    const choice=page.locator('[data-option-index="'+('ABCD'.indexOf(vector[i]))+'"]');
    await perform(choice,q+' '+vector[i]);
    assert.equal(await choice.getAttribute('aria-pressed'),'true',q+' tap lost');
    assert.equal(await page.locator('[data-quiz-answered]').innerText(),String(i+1));
    await perform(action('next-question'),q+' next');
   }
   await page.locator('[data-result-key]').first().waitFor();
   const initial=await stage('report');
   result.title=await heading.innerText();
   result.winners=await page.locator('[data-result-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey));
   assert.deepEqual(result.winners,input==='touch'?(animal?['bear']:['r1','r2','r3']):(animal?['fox']:['r1']));
   await shot('report');
   if(input==='touch'){
     for(let i=0;i<55;i++){
      const b=await snap();
      if(b.max-b.y<=1)break;
      await swipe('report',b.max-b.y);
     }
     const end=await snap();
     assert.ok(end.max-end.y<=1,'report bottom unreachable');
     result.reportEnd=end;
   }else{
     const restart=action('restart-test');
     for(let i=0;i<22&&!await restart.evaluate(n=>n===document.activeElement);i++)await page.keyboard.press('Tab');
     const focused=await box(restart);
     result.reportEnd=focused;
     assert.ok(focused.focused && focused.hit,'keyboard unreachable report end');
   }
   await shot('report-end');
   assert.deepEqual(result.errors,[]);
   result.exit=0;
 }catch(e){
   result.exit=1;result.failure=e.message;await shot('failure').catch(()=>{});process.exitCode=1;
 }finally{
   await writeFile(resolve(file,'results.json'),JSON.stringify(result,null,2));
   console.log(JSON.stringify({name,exit:result.exit,title:result.title,steps:result.steps.length,errors:result.errors,clips:result.clips.length,swipes:result.swipes.length,overflow:result.steps.filter(s=>s.outside.length).length,failed:result.failure}));
   await page.close();
 }
}
try {
 for(const [width,height] of [[320,568],[375,667],[568,320],[667,375]]){
  if(portrait==='portrait' && width>height || portrait==='landscape'&&width<height)continue;
  if(Number(portrait)>0 && Number(portrait)!==width)continue;for(const scale of [200])for(const scope of ['a','shop'])await test(scope,width,height,scale);
 }
}finally{await browser.close();await sites.a.close();await sites.shop.close();}
