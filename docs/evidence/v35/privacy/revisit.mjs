import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [dir, name, profile] = process.argv.slice(2);
const require = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'));
const root = resolve(dir,profile);
const load = file=>import(pathToFileURL(resolve(dir,'source/scripts/'+file+'.mjs')));
const site = profile === 'a' ? await (await load('serve-candidate-artifact')).startCandidateArtifact({root})
  : await (await load('serve-internal-candidate')).startInternalCandidate(root,{profile:'v32'});
const browser=await require('playwright')[name].launch();
const context=await browser.newContext({viewport:{width:375,height:667},reducedMotion:'reduce'});
const page=await context.newPage();
const errors=[];
page.setDefaultTimeout(7500);
const origin=site.origin+'/candidate/';
const action=id=>page.locator('#modal-content [data-action="'+id+'"]');
const intro=id=>origin+'tests/'+id;
const log={name,version:browser.version(),profile,
  digest:createHash('sha256').update(await readFile(resolve(root,profile==='a'?'artifact-manifest.json':'internal-manifest.json'))).digest('hex')};
try{
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',r=>{if(new URL(r.url()).origin!==site.origin||r.method()!=='GET')errors.push('unexpected request');});
  await page.addInitScript(()=>{
    window.shown=[];
    addEventListener('pageshow',e=>window.shown.push(e.persisted));
  });
  await page.goto(intro('spirit-animal')+'/');
  await action('start-test').click();
  for(const [i,number] of Array.from('3421422313').entries()){
    assert.equal(await page.locator('[data-quiz-current]').innerText(),String(i+1));
    await action('select-option').nth(Number(number)-1).click();
    await action('next-question').click();
  }
  await page.locator('[data-result-key=fox]').waitFor();
  await page.locator('.mq-related [data-test-id=happiness-source]').click();
  await page.locator('[data-report-return]').waitFor();
  assert.equal(page.url(),intro('happiness-source'));
  const peer=await page.context().newPage();
  await peer.goto(origin);
  await peer.locator('.mq-test').first().waitFor();
  await page.bringToFront();
  log.returnAfterTabSwitch=await page.locator('[data-report-return]').isVisible();
  assert.ok(log.returnAfterTabSwitch);
  await peer.close();
  // Same origin, different document, using only the verified candidate server.
  await page.goto(origin);
  await page.locator('.mq-test').first().waitFor();
  for(const id of ['happiness-source','spirit-animal']){
    await page.goBack();
    await page.waitForURL(intro(id));
    await action('start-test').waitFor();
    assert.equal(await page.locator('[data-report-return], .mq-report-heading, [data-result-key]').count(),0);
    const state=await page.evaluate(()=>({shown:window.shown,writes:localStorage.length+sessionStorage.length,
      title:document.querySelector('[data-quiz-heading]')?.innerText,history:history.state}));
    assert.equal(state.writes,0);
    assert.equal(state.history,null);
    log[id]=state;
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({...log,errors}));
}finally{await browser.close(); await site.close();}
