import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [root,output]=process.argv.slice(2);
const {chromium}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const load = f=>import(pathToFileURL(resolve(root,'source/scripts',f+'.mjs')));
const {startCandidateArtifact}=await load('serve-candidate-artifact');
const {startWorkbenchCandidate}=await load('build-workbench-candidate');
const {startContentInspector}=await load('serve-content-inspector');
const browser=await chromium.launch({executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
const A=await startCandidateArtifact({root:resolve(root,'a')});
const D=await startWorkbenchCandidate(resolve(root,'shop'));
const W=await startContentInspector({profile:'v32',directory:resolve(root,'c')});
await mkdir(output,{recursive:true});
const errors=[];
const path=name=>join(output,name+'.png');
async function image(page,name){
  await page.evaluate(async()=>{await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))});
  const data=await page.screenshot({path:path(name),animations:'disabled'});
  console.log(JSON.stringify({name,sha256:createHash('sha256').update(data).digest('hex'),...page.viewportSize()}));
}
try{
  for (const story of [true,false]) {
    const page=await browser.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(6000);
    const button=name=>page.locator('[data-action="'+name+'"]');
    await page.goto(story?D.url:A.url);
    if (!story) {
      await page.locator('[data-action=open-intro][data-test-id=spirit-animal]').waitFor();
      await image(page,'home');
      await page.locator('[data-action=open-intro][data-test-id=spirit-animal]').tap();
    }
    await button('start-test').waitFor();
    if(story)await image(page,'story');
    await button('start-test').tap();
    const answers=story?'DBCACBA':'CDBADBBCAC';
    for (const [i,l] of [...answers].entries()){
      assert.equal(await page.locator('[data-quiz-current]').innerText(),String(i+1));
      if(story && i===6)await image(page,'choice');
      const choice=page.locator('[data-option-index="'+ 'ABCD'.indexOf(l)+'"]');
      await choice.tap();
      assert.equal(await choice.getAttribute('aria-pressed'),'true');
      await button('next-question').tap();
    }
    const title=await page.locator('.mq-report-heading h2').innerText();
    assert.equal(title,story?'补星修伞铺':'狐狸');
    await image(page,story?'umbrella':'fox');
    if(!story){
      await button('candidate-share').tap();
      assert.equal(await button('candidate-share-toggle').isChecked(),false);
      await button('candidate-share-toggle').tap();
      await page.waitForFunction(()=>document.querySelector('.mq-share-preview canvas')?.width===960);
      const downloaded=page.waitForEvent('download');
      await button('candidate-download').tap();
      const file=await downloaded;
      const blob=await readFile(await file.path());
      console.log(JSON.stringify({file:file.suggestedFilename(),sha256:createHash('sha256').update(blob).digest('hex'),size:blob.length}));
      await image(page,'card');
    }
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    await page.close();
  }
  const page=await browser.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  await page.goto(W.origin+'/content-inspector/');
  await page.getByText('打开草稿工作台',{exact:true}).click();
  await page.waitForURL(W.origin+'/content-workbench/');
  await page.locator('#import-file').waitFor({state:'visible'});
  await page.locator('#import-file').setInputFiles(resolve(root,'source/scripts/content-workbench/examples/night-shop.json'));
  await page.waitForFunction(() => document.querySelector('#history').options.length === 1);
  await page.locator('#questions').click();
  await page.locator('[data-path*="questions"]').first().waitFor();
  await image(page,'editor');
  await page.locator('#preview').click();
  await page.locator('[data-action=start-test]').waitFor();
  console.log(JSON.stringify({preview:await page.locator('[data-quiz-heading]').first().innerText(),errors}));
  assert.deepEqual(errors,[]);
}finally{
  await browser.close(); await Promise.all([A.close(),D.close(),W.close()]);
}
