import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const [source,out]=process.argv.slice(2);
const {startContentPractice}=await import(pathToFileURL(resolve(source,'scripts/serve-content-practice.mjs')));
const site=await startContentPractice({profile:'pair-turn'});
const b=await chromium.launch();
try{
await mkdir(out,{recursive:true});
for(const [width,height] of [[375,740],[1360,900],[320,568]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 p.setDefaultTimeout(4000);p.on('pageerror',e=>console.log(e));
 await p.goto(site.url);
 for(const [phase,steps] of Object.entries({choose:[],answer:['[data-card="0"]'],pass:['[data-option="2"]','[data-action="confirm"]'],guess:['[data-action="take"]'],ready:['[data-option="0"]','[data-action="confirm"]'],reveal:['[data-action="reveal"]']})){
  for(const step of steps)await p.locator(step).tap();
  await p.locator('main[data-phase="'+phase+'"]').waitFor();
  const metrics=await p.evaluate(async()=>{await document.fonts.ready;const images=[...document.images];await Promise.all(images.map(el=>el.decode())); return [innerWidth,document.documentElement.scrollWidth,document.documentElement.scrollHeight,images.length,localStorage.length,sessionStorage.length];});
  assert.equal(metrics[0],metrics[1]);console.log(phase,metrics);
  await p.screenshot({path:resolve(out,width+'-'+phase+'.png'),fullPage:true});
 }
 await p.close();
}
}finally{await b.close();await site.close();}
