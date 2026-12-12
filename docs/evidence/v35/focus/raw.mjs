import {strict as assert} from 'node:assert';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';

const [directory,engine,digest]=process.argv.slice(2);
const root=resolve(directory,'a');
assert.equal(createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex'),digest);
const {startCandidateArtifact}=await import(pathToFileURL(resolve(directory,'source/scripts/serve-candidate-artifact.mjs')));
const require=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const browser=await require('playwright')[engine].launch();
const site=await startCandidateArtifact({root});
const emit=row=>console.log(JSON.stringify(row));
const tests={'spirit-animal':['CDBADBBCAC','fox'],'communication-style':['AAAAAA','direct'],
  'happiness-source':['AAAAAA','relational'],'ei-person':['ACBDACD','solo'],'meeting-role':['AAAAA','framing']};
let errors=0,denied=0;
async function inspect(page) {
  return page.evaluate(()=>{
    const f=document.activeElement,r=f.getBoundingClientRect();
    const panel=document.querySelector('#modal-content');
    const view=panel.querySelector('.mq-report-heading')?'report':panel.querySelector('.mq-intro-main')?'intro':
      panel.querySelector('.mq-history-reader')?'summary':'directory';
    return {view,path:location.pathname,focus:f.dataset.testId||f.dataset.action||f.id||f.tagName,
      visible:r.top>=0&&r.bottom<=innerHeight&&r.width>0&&r.height>0,
      actions:[...new Set([...panel.querySelectorAll('[data-action]')].map(x=>x.dataset.action))],
      report:!!panel.querySelector('[data-result-key]'),evidence:!!panel.querySelector('.mq-evidence-list'),
      notice:!!panel.querySelector('[role="status"]'),storage:[localStorage.length,sessionStorage.length]};
  });
}
async function tabTo(page,selector) {
  for(let i=0;i<22;i++) {
    if(await page.evaluate(s=>document.activeElement.matches(s),selector)) return i;
    await page.keyboard.press('Tab');
  }
  throw Error('Cannot reach '+selector);
}
async function run(id,mode,save=false) {
  const context=await browser.newContext({viewport:{width:375,height:812},locale:'zh-CN',serviceWorkers:'block'});
  const page=await context.newPage();
  await context.route('**/*',route=>{
    const req=route.request();
    if(req.method()==='GET' && new URL(req.url()).origin===site.origin) return route.continue();
    denied++;
    return route.abort();
  });
  page.on('pageerror',()=>errors++);
  page.setDefaultTimeout(6000);
  const action=name=>page.locator('#modal-content [data-action="'+name+'"]');
  try {
    await page.goto(site.url);
    await page.locator('.mq-test[data-test-id="'+id+'"]').press('Enter');
    await action('start-test').press('Enter');
    const [letters,key]=tests[id];
    for(const letter of letters) {
      await page.locator('[data-option-id$="-'+letter+'"]').press('Enter');
      await action('next-question').press('Enter');
    }
    await page.locator('[data-result-key="'+key+'"]').waitFor();
    const links=await page.locator('.mq-related [data-action=open-recommend]').evaluateAll(nodes=>nodes.map(n=>n.dataset.testId));
    assert.deepEqual(links,Object.keys(tests).filter(v=>v!==id));
    if(save) {
      await action('candidate-save').press('Enter');
      await page.locator('.mq-report-tools [role=status]').filter({hasText:'已保存结果摘要'}).waitFor();
    }
    const tabs=await tabTo(page,'.mq-related [data-action=open-recommend]');
    const trigger=await inspect(page);
    assert.equal(trigger.focus,links[0]);
    await page.keyboard.press('Enter');
    await action('start-test').waitFor();
    const next=await inspect(page);
    assert.equal(next.path,'/candidate/tests/'+links[0]);
    let returnTabs,returnLabel;
    if(mode==='back'){
      await page.goBack();
      await page.waitForURL(site.url+'tests/'+id);
      await page.waitForFunction(marker=>document.querySelector("#modal-content .mq-intro-main h2")?.textContent===document.querySelector(".mq-test[data-test-id="+marker+"] strong")?.textContent||document.querySelector("#modal-content .mq-report-heading"),id);
    }else{
      returnTabs=await tabTo(page,'[data-action=close-modal]');
      returnLabel=await action('close-modal').first().innerText();
      await page.keyboard.press('Enter');
      await page.waitForURL(site.url);
      await page.locator('#test-modal').waitFor({state:'hidden'});
    }
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const returned=await inspect(page);
    if(!returned.visible) {
      const box=await page.locator('.mq-test[data-test-id=meeting-role]').boundingBox();
      const y=await page.evaluate(()=>scrollY);
      await page.screenshot({path:'raw-'+digest.slice(0,8)+'-miss.png'});
      await page.waitForTimeout(1100);
      const settled=await page.locator('.mq-test[data-test-id=meeting-role]').boundingBox();
      emit({box,y,settled});
    }
    let summary;
    if(save) {
      await page.locator('#history-container [data-action=candidate-history]').press('Enter');
      await page.locator('.mq-history-reader').waitFor();
      summary=await inspect(page);
      await action('close-modal').press('Enter');
      await page.locator('#test-modal').waitFor({state:'hidden'});
      await page.locator('[data-action=candidate-clear-history]').press('Enter');
      await page.waitForFunction(()=>!localStorage.length);
    }
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    emit({id,mode,save,links,tabs,trigger:trigger.focus,triggerVisible:trigger.visible,next,returnTabs,returnLabel,returned,summary});
  } finally { await context.close(); }
}
try {
  emit({engine,version:browser.version(),playwright:require('playwright/package.json').version,digest});
  for(let n=0;n<18;n++) await run('meeting-role','catalog');
  assert.deepEqual([errors,denied],[0,0]);
  emit({completed:18,errors,denied});
} finally { await browser.close();await site.close(); }
