import { createRequire } from "node:module";
import { resolve } from 'node:path';
import { startWorkbenchCandidate } from "../0a2c54196/source/scripts/build-workbench-candidate.mjs";
const {chromium}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))("playwright");
const browser=await chromium.launch();
const site=await startWorkbenchCandidate(resolve('../work/v34/0a2c54196/shop'));
try{
const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:540}});
const act=name=>page.locator('[data-action="'+name+'"]');
await page.goto(site.url); await act('start-test').tap();
for (const [i,key] of [..."ACBDADC"].entries()){
 await act("select-option").nth("ABCD".indexOf(key)).tap();
 if(i<6)await act('next-question').tap();
}
const back=act('go-back');
const sample=()=>back.evaluate(el=>{
 const {top,bottom,left,right}=el.getBoundingClientRect(),cx=(left+right)/2;
 return {top,bottom,screen:innerHeight,scroll:scrollY,hits:[top+2,(top+bottom)/2,bottom-2].map(y=>el.contains(document.elementFromPoint(cx,y)))};
});
for(const size of [16,16.01,16.02,16.03]){
 await page.evaluate(s=>{document.documentElement.style.fontSize=s+'px';scrollTo(0,0)},size);
 const start=await sample();
 await back.scrollIntoViewIfNeeded();
 const native=await sample();
 await back.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 const center=await sample();
 console.log(JSON.stringify({size,start,native,center}));
}
}finally{await browser.close();await site.close();}
