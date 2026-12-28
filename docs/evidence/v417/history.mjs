import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [root,out,engine='chromium']=process.argv.slice(2);
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const site=await startCandidateArtifact({root});
const PW=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await PW[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const digest=createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex');
await mkdir(out);
try{
 const page=await browser.newPage({viewport:{width:375,height:812},locale:'zh-CN',reducedMotion:'reduce'});
 page.setDefaultTimeout(60000);
 const modal=page.locator('#modal-content');
 const press=x=>modal.locator('[data-action="'+x+'"]').press('Enter');
 const capture=async(name,section)=>{ await section.scrollIntoViewIfNeeded(); await page.screenshot({path:resolve(out,name+'.png')}); };
 await page.goto(site.url+'tests/spirit-animal');
 await press('start-test');
 for(const letter of 'CDBADBBCAC'){
   await modal.locator('[data-option-id$="-'+letter+'"]').press('Enter');
   await press('next-question');
 }
 const action=modal.locator('[data-result-key=fox] [data-report-block=action]');
 const original=await action.locator('p').innerText();
 const controlCount=await action.locator('button').count();
 await capture('action',action);
 await press('candidate-save');
 const receipt=modal.locator('.mq-report-tools [role=status]');
 await receipt.filter({hasText:/已保存/}).waitFor();
 await capture('saved',receipt);
 const saved=await receipt.innerText();
 const raw=await page.evaluate(()=>localStorage.getItem('mindquiz.p02-r01.history'));
 assert.ok(raw&&!raw.includes(original));
 await page.goto(site.url+'#history-section');
 await page.locator('[data-action=candidate-history]').press('Enter');
 await modal.locator('button[data-history-practice]').press('Enter');
 const reader=modal.locator('.mq-history-reader');
 const old=await reader.innerText();await capture('reopened',reader);
 console.log(JSON.stringify({engine,digest,original,controlCount,saved,reopened:old,persisted:raw.includes(original)}));
 assert.equal(old.includes(original),false);
 assert.ok(controlCount>0,'The only screen containing this suggestion has no keyboard action to keep it');
}finally{await browser.close();await site.close()}
