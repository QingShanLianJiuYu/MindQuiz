// Run at the shipping-source checkout. Synthetic answers only.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
const [radio,out]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const {startWorkbenchCandidate}=await import(pathToFileURL(resolve('scripts/build-workbench-candidate.mjs')));
const {chromium,webkit}=createRequire(join(resolve(process.env.QA_BROWSER_DIR),'package.json'))('playwright');
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium;
const executablePath=engine===webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE;
const browser=await engine.launch({executablePath});
const site=await startWorkbenchCandidate(radio);
const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce',locale:'zh-CN'});
page.setDefaultTimeout(12000);
const errors=[];
page.on('pageerror',err=>errors.push(err.message));
await page.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort());
const key=k=>page.keyboard.press(k);
async function state(label){
 await page.waitForLoadState('networkidle');
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));});
 await page.waitForTimeout(400);
 const result=await page.evaluate(()=>{
  const describe=e=>{if(!e)return null;const {top,bottom}=e.getBoundingClientRect();return {text:e.innerText.slice(0,32),top:Math.round(top),bottom:Math.round(bottom)}};
  return {scroll:scrollY,scrollRestoration:history.scrollRestoration,active:describe(document.activeElement),start:describe(document.querySelector('[data-action=start-test]')),entries:document.querySelectorAll('[data-result-key]').length,storage:[localStorage.length,sessionStorage.length]};
 });
 console.log(JSON.stringify({engine:engine.name(),version:browser.version(),label,...result,errors}));
 if(label!=='tab')await page.screenshot({path:join(out,engine.name()+'-'+label+'.png'),animations:'disabled'});
}
try{
 await page.goto(site.url);
 await state('intro');
 await page.locator('[data-action=start-test]').press('Enter');
 for(const n of '111111'){await key(n);await page.locator('[data-action=next-question]').press('Enter');}
 assert.equal(await page.locator('[data-result-key]').count(),3);
 for(let i=0;i<8&&!(await page.locator('[data-action=candidate-report-actions]:focus').count());i++)await key('Tab');
 assert.equal(await page.locator('[data-action=candidate-report-actions]:focus').count(),1);
 await key('Enter');
 await page.locator('[data-action=restart-test]:focus').waitFor();
 await state('actions');
 await page.reload();
 await page.locator('[data-action=start-test]').waitFor();
 await state('reload');
 await key('Tab');
 await state('tab');
}finally{await browser.close();await site.close();}
