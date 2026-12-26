import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root=resolve(process.argv[2]);
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const site=await startCandidateArtifact({root});
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?'webkit':'chromium';
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
console.log(JSON.stringify({engine,version:browser.version(),manifest:createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex')}));
const issues=[];
try {
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 page.setDefaultTimeout(12000);
 for (const [id,answers] of [['meeting-role','11111'],['ei-person','1114331']]){
  const action=name=>page.locator('#modal-content [data-action="'+name+'"]').first();
  await page.goto(site.url+'tests/'+id);
  await action('start-test').press('Enter');
  for (const digit of answers){await page.keyboard.press(digit);await action('next-question').press('Enter');}
  await page.locator('[data-result-key]').first().waitFor();
  const open=()=>page.locator('#modal-content details').evaluateAll(rows=>rows.map((e,i)=>e.open?i:null).filter(x=>x!==null));
  const selected=[0,1,id==='meeting-role'?6:3];
  for(const step of ['share','recommend','save']){
    for(const index of selected) if(!(await open()).includes(index))await page.locator('#modal-content details summary').nth(index).press('Enter');
    assert.deepEqual(await open(),selected);
    if(step==='share'){
      await action('candidate-share').press('Enter');
      await action('candidate-share-back').press('Enter');
    } else if (step==='recommend'){
      await action('open-recommend').press('Enter');
      await page.locator('[data-report-return]').press('Enter');
    } else {
      await action('candidate-save').press('Enter');
      await page.getByRole('button',{name:'已保存摘要'}).waitFor();
    }
    await page.locator('[data-result-key]').first().waitFor();
    const actual=await open();
    const pass=actual.join()===selected.join();
    console.log(JSON.stringify({id,step,selected,actual,pass}));
    if(!pass)issues.push([id,step]);
  }
 }
 assert.deepEqual(issues,[]);
} finally {await browser.close();await site.close();}
