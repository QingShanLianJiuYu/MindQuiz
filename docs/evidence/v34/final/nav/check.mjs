import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdir,readFile,writeFile,appendFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {startCandidateArtifact} from '/workspace/MindQuiz/scripts/serve-candidate-artifact.mjs';
import {startWorkbenchCandidate} from '/workspace/MindQuiz/scripts/build-workbench-candidate.mjs';
const [engine='chromium',standard='32',spec='all']=process.argv.slice(2);
const size=Number(standard),name=[engine,size,spec].join('-'),dest=resolve(name);
await mkdir(dest,{recursive:true});
const dir=resolve('../../mobile/wenquanyi');
const api=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const sites={a:await startCandidateArtifact({root:resolve(dir,'a')}),shop:await startWorkbenchCandidate(resolve(dir,'shop'))};
const browser=await api[engine].launch();
const hash=async(path)=>createHash('sha256').update(await readFile(path)).digest('hex');
const widths=[375,320,344,350,351,360,365,366,374,376,380,390,393,400,412,414,425,428,430,440,441,480,500,540,550];
const viewport=width=>({width,height:({320:568,360:740,375:667,390:844,393:852,412:915,414:896,428:926,430:932})[width]||Math.ceil(width*1.777)});
const rows=[],issues=[];
const save=async(row,page)=>{
 rows.push(row);await appendFile(resolve(dest,'cases.jsonl'),JSON.stringify(row)+'\n');
 if(row.failed.length){
   issues.push(row);console.error(JSON.stringify(row).slice(0,750));
   if(issues.length<9)await page.screenshot({path:resolve(dest,row.stage+'-'+row.width+'-issue.png')});
 }
};
const start=async url=>{
 const p=await browser.newPage({viewport:viewport(375),hasTouch:true,isMobile:true,locale:'zh-CN',reducedMotion:'reduce'});
 p.setDefaultTimeout(6000);
 p.on('pageerror',e=>issues.push({error:e.message}));
 let cdp;
 if(engine==='chromium'){
   cdp=await p.context().newCDPSession(p);
   await cdp.send('Page.setFontSizes',{fontSizes:{standard:size}});
 }
 await p.goto(url);
 if(engine==='webkit')await p.evaluate(px=>{document.documentElement.style.fontSize=(px/16*100)+'%';},size);
 await p.evaluate(()=>document.fonts.ready);
 return {page:p,cdp};
};
const metric=async (page,width,stage)=>{
 await page.setViewportSize(viewport(width));
 const row=await page.evaluate(async ({width,stage,size})=>{
   await new Promise(resolve=>requestAnimationFrame(resolve));
   const area=stage==='nav'?document.querySelector('body > nav'):document.querySelector('#modal-content')||document.querySelector('#player');
   const tree=document.createTreeWalker(area,NodeFilter.SHOW_TEXT),outside=[];
   for(let n=tree.nextNode();n;n=tree.nextNode()){
     if(!n.textContent.trim())continue;
     const range=document.createRange();range.selectNodeContents(n);
     for(const r of range.getClientRects())if(r.left<-.5||r.right>width+.5)outside.push({text:n.textContent.slice(0,30),left:r.left,right:r.right});
   }
   const root=parseFloat(getComputedStyle(document.documentElement).fontSize);
   const option=document.querySelector('[data-option-index] span:last-child');
   const actual=option?parseFloat(getComputedStyle(option).fontSize):null;
   const doc=document.documentElement.scrollWidth;
   const failed=[];
   if(innerWidth!==width || doc>width || area.scrollWidth>width)failed.push('overflow');
   if(outside.length)failed.push('text outside');
   if(root!==size||option&&actual!==size)failed.push('font size');
   return {stage,width,inner:innerWidth,doc,visual:visualViewport.width,area:area.scrollWidth,root,actual,outside,failed};
 },{width,stage,size});return row;
};
const headings=['#candidate-home','#tests-section','#history-section','#candidate-privacy'];
const focus=page=>page.evaluate(()=>{
 const n=document.activeElement,r=n.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 const hash=n.hash||'',target=hash?document.getElementById(hash.slice(1)):null;
 return {hash,text:n.textContent.trim(),target:!!target,hit:[r.top+2,y,r.bottom-2].every(h=>n.contains(document.elementFromPoint(x,h))),visible:n.matches(':focus-visible'),top:r.top,bottom:r.bottom,left:r.left,right:r.right,full:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth};
});
try{
 const meta={engine,version:browser.version(),size,config:process.env.FONTCONFIG_FILE,configSHA256:await hash(process.env.FONTCONFIG_FILE),a:await hash(resolve(dir,'a/artifact-manifest.json')),shop:await hash(resolve(dir,'shop/internal-manifest.json'))};
 const {page,cdp}=await start(sites.a.url);
 await page.locator('.mq-site-nav a').first().waitFor();
 if(cdp){
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  const {root}=await cdp.send('DOM.getDocument');
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'.mq-site-nav a'});
  meta.fonts=(await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;
 }
 await writeFile(resolve(dest,'meta.json'),JSON.stringify(meta,null,2));
 console.log(JSON.stringify(meta));
 for(const [index,width] of widths.entries()){
   const row=await metric(page,width,'nav');
   row.links=[];
   if(!index){
     for(let i=0;i<7&&await page.evaluate(()=>document.activeElement.hash!=='#candidate-home');i++)await page.keyboard.press('Tab');
   }else{
     for(let i=0;i<3;i++)await page.keyboard.press('Shift+Tab');
   }
   for(const [i,hash] of headings.entries()){
     if(i)await page.keyboard.press('Tab');
     const n=await focus(page);row.links.push(n);
     if(n.hash!==hash||!n.target||!n.hit||!n.full||!n.visible)row.failed.push('focus '+hash);
   }
   if([320,375,550].includes(width))await page.screenshot({path:resolve(dest,'nav-'+width+'.png')});
   await save(row,page);
 }
 console.log('nav',widths.length,'issues',issues.length);
 await page.close();
 for(const scope of ['a','shop']){
   const {page}=await start(scope==='a'?sites.a.url+'tests/spirit-animal':sites.shop.url);
   const action=key=>page.locator('[data-action="'+key+'"]');
   await action('start-test').waitFor();
   const count=scope==='a'?10:7;
   for(let i=0;i<=count+1;i++){
     const label=i===0?'intro':i>count?'report':'Q'+i;
     if(i>0&&i<=count)await page.locator('[data-quiz-current]').filter({hasText:new RegExp('^'+i+'$')}).waitFor();
     if(i>count)await page.locator('[data-result-key]').first().waitFor();
     for(const w of widths){
       const row=await metric(page,w,scope+'-'+label);
       if(i===1&&[320,375].includes(w))await page.screenshot({path:resolve(dest,scope+'-Q1-'+w+'.png')});
       await save(row,page);
     }
     if(i===0)await action('start-test').press('Enter');
     else if(i<=count){await page.locator('[data-option-index="3"]').press('Enter');await action('next-question').press('Enter');}
   }
   console.log(scope,'done',rows.length,'issues',issues.length);
   await page.close();
 }
} catch(e){console.error(e);issues.push({error:e.stack});}
finally{
 await writeFile(resolve(dest,'summary.json'),JSON.stringify({name,total:rows.length,issues},null,2));
 if(issues.length)process.exitCode=1;
 await browser.close();await sites.a.close();await sites.shop.close();
}
