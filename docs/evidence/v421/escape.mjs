import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root, out, engine = 'chromium'] = process.argv.slice(2);
const {startCandidateArtifact} = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const site = await startCandidateArtifact({root});
const PW = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser = await PW[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const digest = createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex');
await mkdir(out);
try {
  console.log(JSON.stringify({engine, version:browser.version(), digest}));
  const outcomes=[];
  for(const screen of ['explore','share']){
    const page=await browser.newPage({viewport:{width:375,height:812},locale:'zh-CN',reducedMotion:'reduce'});
    page.setDefaultTimeout(60000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const modal=page.locator('#modal-content');
    const action=name=>modal.locator('[data-action="'+name+'"]');
    const press=name=>action(name).press('Enter');
    const heading=modal.locator('[data-result-key=direct]');
    const chooser=heading.locator('select');
    const expanded=modal.locator('.mq-breakdown');
    const original=screen==='share'?action('candidate-share'):modal.locator('.mq-related [data-test-id=happiness-source]');
    const previous=screen==='share'?action('candidate-share-back'):modal.locator('[data-report-return]');
    await page.goto(site.url);
    await page.locator('.mq-test[data-test-id=communication-style]').press('Enter');
    await press('start-test');
    for (const d of '444314'){
      await modal.locator('[data-option-index="'+(Number(d)-1)+'"]').press('Enter');
      await press('next-question');
    }
    await chooser.selectOption('C-06-D');
    await expanded.locator('summary').press('Enter');
    const opening=await heading.locator('.mq-action-note p').innerText();
    async function verifyReturn(){
      await heading.waitFor();
      assert.equal(await chooser.inputValue(),'C-06-D');
      assert.equal(await heading.locator('.mq-action-note p').innerText(),opening);
      assert.ok(await expanded.evaluate(el=>el.open));
      assert.ok(await original.evaluate(el=>el===document.activeElement));
    }
    await original.press('Enter');
    await previous.press('Enter');
    await verifyReturn();
    await original.press('Enter');
    await previous.waitFor();
    if(screen==='share')await modal.locator('canvas').waitFor();
    await page.screenshot({path:resolve(out,screen+'-preview.png')});
    await page.keyboard.down('Escape');
    await page.waitForFunction(()=>document.querySelector('[data-result-key=direct]')||document.querySelector('#test-modal.hidden'));
    const returned=await heading.isVisible();
    if(returned) {
      await page.keyboard.down('Escape');
      await verifyReturn();
    }
    await page.keyboard.up('Escape');
    await page.screenshot({path:resolve(out,screen+'-escaped.png')});
    const state=await page.evaluate(()=>[history.state,localStorage.length,sessionStorage.length]);
    assert.deepEqual(state.slice(1),[0,0]);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({screen,explicitReturned:true,returned,state,errors}));
    outcomes.push(returned);
    if(returned){
      await page.keyboard.press('Escape');
      await modal.waitFor({state:'hidden'});
    }
    await page.close();
  }
  assert.deepEqual(outcomes,[true,true]);
}finally{
  await browser.close();
  await site.close();
}
