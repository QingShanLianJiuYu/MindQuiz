import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const [url,out]=process.argv.slice(2);
const {chromium}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
try {
for(const [id,ans,key] of [['spirit-animal','3421422313','fox'],['meeting-role','11111','team'],['happiness-source','214323','happy']]){
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 page.setDefaultTimeout(6000);
 await page.goto(url);
 const act=a=>page.locator('#modal-content [data-action="'+a+'"]').first();
 const snap=async name=>{await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.clientWidth&&i.src).map(i=>i.decode()));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});await page.screenshot({path:resolve(out,name+'.png'),animations:'disabled'})};
 await page.locator('[data-action="open-intro"][data-test-id="'+id+'"]').click();
 await act('start-test').click();
 for (const c of ans){await page.locator('[data-option-index="'+(+c-1)+'"]').click();await act('next-question').click()}
 await page.locator('.mq-report-heading').waitFor();
 const report=page.locator('#modal-content');
 await snap(key);
 const entries=await page.locator('[data-result-key]').count();
 const label=await act('candidate-share').innerText();
 const stats={id,ans,entries,label,score:await page.locator('.mq-score-note').allTextContents(),height:await report.evaluate(e=>e.scrollHeight)};
 if(key==='fox'){
  await page.locator('.mq-breakdown summary').first().click();
  stats.items=await page.locator('.mq-breakdown li b').allTextContents();
  assert.deepEqual(stats.items,['辅分 +2','辅分 +2','辅分 +1','辅分 +1','辅分 +1']);
  await page.locator('.mq-breakdown summary').first().focus();
  await snap('points');
 }
 await act('candidate-share').click();
 await page.locator('canvas').first().waitFor();
 stats.download=await act('candidate-download').innerText();
 await snap(key+'-share');
 console.log(JSON.stringify(stats));
 await page.close();
}
}finally{await browser.close()}
