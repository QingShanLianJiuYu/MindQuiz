import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const [engine, build] = process.argv.slice(2);
const {startInternalCandidate} = await import(pathToFileURL(resolve(build,'source/scripts/serve-internal-candidate.mjs')));
const { [engine]:api }=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const site=await startInternalCandidate(resolve(build,'c'),{profile:'v32'});
const browser=await api.launch();
try{
 for(const [id,letters] of [['relationship-plans','ADABBCCD'],['twilight-station-story','ABABCCDD']]){
  const page=await browser.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[],requests=[],downloads=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(new URL(r.url()).origin!==site.origin || r.method()!=='GET')requests.push(r.method())});
  page.on('download',d=>downloads.push(d.suggestedFilename()));
  page.setDefaultTimeout(7000);
  const act=name=>page.locator('#modal-content [data-action="'+name+'"]');
  await page.goto(site.origin+'/candidate/tests/'+id);
  await act('start-test').tap();
  for(const [index,c] of [...letters].entries()){
    const prefix = id==='relationship-plans'?'RP':'TS';
    console.log(JSON.stringify({id,index,order:await act('select-option').evaluateAll(nodes=>nodes.map(n=>n.dataset.optionId)),pick:c}));
    const button=page.locator('[data-option-id="'+prefix+'-0'+(index+1)+'-'+c+'"]');
    await button.tap();
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    await act('next-question').tap();
  }
  await page.locator('[data-result-key]').first().waitFor();
  const results=await page.locator('[data-result-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey));
  assert.equal(results.length,4);
  assert.equal(await act('candidate-save').count(),0);
  const jump=act('candidate-report-actions');
  const caption=await jump.innerText();
  assert.equal(caption,'跳到分享预览');
  await jump.press('Enter');
  assert.ok(await act('candidate-share').evaluate(el=>el===document.activeElement));
  assert.equal(await act('candidate-download').count(),0);
  assert.equal(await page.locator('[data-result-key]').count(),4);
  await act('candidate-share').press('Enter');
  await page.locator('.mq-share-preview canvas').waitFor();
  assert.equal(await act('candidate-share-toggle').count(),0);
  await act('candidate-share-back').tap();
  const persisted=await page.evaluate(()=>[localStorage.length,sessionStorage.length]);
  assert.deepEqual(persisted,[0,0]);assert.deepEqual([downloads,requests,errors],[[],[],[]]);
  console.log(JSON.stringify({engine,version:browser.version(),id,letters,results,caption,downloads,requests,errors,persisted}));
  await page.close();
 }
}finally{await browser.close();await site.close();}
