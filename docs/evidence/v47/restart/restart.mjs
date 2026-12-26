import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root=resolve(process.argv[2]);
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const site=await startCandidateArtifact({root});
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?'webkit':'chromium';
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const key='mindquiz.p02-r01.draft.meeting-role';
const issues=[];
console.log(JSON.stringify({engine,version:browser.version(),manifest:createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex')}));
try {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const action=name=>page.locator('[data-action="'+name+'"]').first();
  for(const mode of ['single','double','pair','keys','mixed']){
    await page.goto(site.url+'tests/meeting-role');
    await action('start-test').press('Enter');
    await page.keyboard.press('1');
    await action('candidate-draft').press('Space');
    await page.locator('.mq-draft:not([aria-busy=true])').waitFor();
    await page.reload();
    const restart=action('restart-test');
    await restart.waitFor();
    const stored=await page.evaluate(k=>localStorage.getItem(k),key);
    assert.equal(JSON.parse(stored).choices['T-01'],'T-01-A');
    await page.evaluate(()=>{
      window.commands=[];
      document.addEventListener('click',event=>{
        window.commands.push([event.target.closest('button')?.dataset.action,event.timeStamp,event.detail,event.isTrusted]);
      },true);
    });
    if(mode==='double')await restart.dblclick();
    else if(mode==='single')await restart.click();
    else if(mode==='keys'){
      await restart.focus();
      await Promise.all([page.keyboard.down('Enter'),page.keyboard.up('Enter'),page.keyboard.down('Enter'),page.keyboard.up('Enter')]);
    } else if(mode==='mixed'){
      await restart.focus();
      await page.keyboard.down('Space');
      await Promise.all([page.keyboard.down('Enter'),page.keyboard.up('Space'),page.keyboard.up('Enter')]);
    } else await restart.evaluate(button=>{button.click();button.click()});
    await page.evaluate(k=>navigator.locks.request(k,()=>{}),key);
    await page.locator('[data-action=start-test],[data-quiz-current]').first().waitFor();
    const outcome=await page.evaluate(k=>({commands:window.commands,cleared:localStorage.getItem(k)===null,
      question:document.querySelector('[data-quiz-current]')?.innerText||null,
      notice:document.querySelector('#modal-content [role=status]')?.innerText||null,
      selected:document.querySelectorAll('[data-option-index][aria-pressed=true]').length}),key);
    console.log(JSON.stringify({mode,...outcome}));
    if(!outcome.cleared||outcome.question!=='1'||outcome.selected)issues.push(mode);
  }
  assert.deepEqual(issues,[]);
}finally{await browser.close();await site.close()}
