import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';

const [dir,scope,engine]=process.argv.slice(2);
const root=resolve(dir,scope);
const c=scope==='c';
const digest=createHash('sha256').update(await readFile(resolve(root,c?'internal-manifest.json':'artifact-manifest.json'))).digest('hex');
assert.equal(digest,c?'88ac0e14998d1d29a159e2b56c147aeb89ecdf1e16237699353a2e8e5527a0b6':'13cabde7554b455e7a30d6aed5d06f78faee17b789962eb1895d803dc3dfdb72');
const mod=file=>import(pathToFileURL(resolve(dir,'source/scripts/'+file+'.mjs')));
const site=c?await (await mod('serve-internal-candidate')).startInternalCandidate(root,{profile:'v32'}):await (await mod('serve-candidate-artifact')).startCandidateArtifact({root});
const require=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const browser=await require('playwright')[engine].launch();
const emit=row=>console.log(JSON.stringify(row));
const detail=site.origin+'/candidate/tests/';
const animal=detail+'spirit-animal';
const target=detail+'happiness-source';
const draftKey='mindquiz.p02-r01.draft.happiness-source';
const historyKey='mindquiz.p02-r01.history';
let errors=0,external=0,downloads=0;
async function run(mode) {
  const ctx=await browser.newContext({viewport:{width:375,height:812},locale:'zh-CN',serviceWorkers:'block'});
  const page=await ctx.newPage();
  page.setDefaultTimeout(6000);
  await ctx.route('**/*',r=>{
    if(r.request().method()==='GET'&&new URL(r.request().url()).origin===site.origin)return r.continue();
    external++;return r.abort();
  });
  page.on('pageerror',()=>errors++);
  page.on('download',()=>downloads++);
  const modal=page.locator('#modal-content');
  const button=key=>modal.locator('[data-action="'+key+'"]').first();
  const activate=key=>button(key).press('Enter');
  const related=modal.locator('.mq-related [data-test-id=happiness-source]');
  const report=modal.locator('[data-result-key=fox]');
  const ret=modal.locator('[data-report-return]');
  const select=letter=>modal.locator('[data-option-id$="-'+letter+'"]').press('Enter');
  const bytes=key=>page.evaluate(k=>localStorage.getItem(k),key);
  const focused=locator=>locator.evaluate(n=>document.activeElement===n);
  const versions=modal.locator('.mq-versions');
  const expanded=()=>versions.evaluate(n=>n.open);
  async function cleanRoute(url){
    await page.waitForURL(url);
    assert.equal(page.url(),url);
    assert.deepEqual(await page.evaluate(()=>[history.state,sessionStorage.length]),[null,0]);
  }
  async function noReport(url) {
    await cleanRoute(url);
    await modal.locator('.mq-intro-main').waitFor();
    assert.equal(await modal.locator('[data-report-return], [data-result-key], .mq-report-heading, .mq-evidence-list').count(),0);
  }
  let draft;
  try {
    if(mode!=='save') {
      await page.goto(target+'/');
      await activate('start-test');
      await select('B');
      await activate('next-question');
      await select('A');
      await button('candidate-draft').check();
      await modal.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
      draft=await bytes(draftKey);
      assert.equal(JSON.parse(draft).questionId,'H-02');
      await activate('close-modal');
      await page.locator('[data-confirm=exit]').click();
      await modal.waitFor({state:'hidden'});
    }
    await page.goto(animal+'/');
    await activate('start-test');
    for (const letter of 'CDBADBBCAC') {
      await select(letter);await activate('next-question');
    }
    await report.waitFor();
    await cleanRoute(animal);
    const content=await report.textContent();
    assert.equal(await bytes(historyKey),null);
    const status={mode};
    if(mode==='save'){
      await versions.locator('summary').click();
      assert.ok(await expanded());
      assert.match(await versions.innerText(),/spirit-animal-p02-r02-report-v2/);
      await activate('candidate-save');
      await modal.locator('.mq-report-tools [role=status]').filter({hasText:'已保存结果摘要'}).waitFor();
      status.openAfterSave=await expanded();
      if(!status.openAfterSave)await versions.locator('summary').click();
    }
    const stored=await bytes(historyKey);
    await related.press('Enter');
    await ret.waitFor();
    await cleanRoute(target);
    if(mode==='save'){
      assert.ok(stored);
      await page.goBack();
      await report.waitFor();
      await cleanRoute(animal);
      assert.ok(await focused(related));
      assert.ok(await report.textContent()===content);
      assert.equal(await button('candidate-save').isDisabled(),true);
      status.openAfterBack=await expanded();
      await activate('candidate-share');
      const toggle=button('candidate-share-toggle');
      await modal.locator('canvas[data-card-variant=invite]').waitFor();
      assert.equal(await toggle.isChecked(),false);
      await toggle.check();
      await modal.locator('canvas[data-card-variant=role]').waitFor();
      await activate('candidate-share-back');
      assert.ok(await focused(button('candidate-share')));
      assert.ok(await report.textContent()===content);
      await activate('candidate-share');
      await modal.locator('canvas[data-card-variant=invite]').waitFor();
      assert.equal(await toggle.isChecked(),false);
      await activate('candidate-share-back');
      await activate('restart-test');
      assert.equal(await modal.locator('[data-quiz-current]').innerText(),'1');
      assert.equal(await modal.locator('[data-quiz-answered]').innerText(),'0');
      assert.ok(await bytes(historyKey)===stored);
      await activate('close-modal');
      await page.locator('[data-confirm=cancel]').click();
      assert.equal(await modal.locator('[data-quiz-current]').innerText(),'1');
      await activate('close-modal');
      await page.locator('[data-confirm=exit]').click();
      await modal.waitFor({state:'hidden'});
      await page.locator('[data-action=candidate-clear-history]').click();
      await page.waitForFunction(()=>localStorage.length===0);
      Object.assign(status,{savedSummaryKept:true,share:['invite','role','back','invite'],restartAt:1,cancelThenConfirm:true});
    }else{
      assert.match(await modal.locator('.mq-resume-count').textContent(),/已答 2 \/ 6 题.*第 2 题/);
      assert.ok(await bytes(draftKey)===draft);
      const resume=mode==='resume';
      await activate(resume?'resume-test':'restart-test');
      const q=modal.locator('[data-quiz-current]');
      await q.waitFor();
      assert.equal(await q.innerText(),resume?'2':'1');
      assert.equal(await modal.locator('[data-quiz-answered]').innerText(),resume?'2':'0');
      assert.equal(await button('candidate-draft').isChecked(),resume);
      assert.equal(await modal.locator('[aria-pressed=true][data-option-id="H-02-A"]').count(),Number(resume));
      assert.equal(await ret.count(),0);
      await activate('close-modal');
      await page.locator('[data-confirm=cancel]').click();
      assert.equal(await q.innerText(),resume?'2':'1');
      assert.ok(await bytes(draftKey)===(resume?draft:null));
      await page.goBack();
      await noReport(animal);
      await page.goForward();
      await noReport(target);
      assert.equal(await button('resume-test').count(),Number(resume));
      assert.ok(await bytes(draftKey)===(resume?draft:null));
      if(resume) {
        await activate('restart-test');
        await q.waitFor();
      }
      Object.assign(status,{question:resume?2:1,answered:resume?2:0,cancelKeepsQuestion:true,backToIntro:true,forwardToIntro:true,reportRevived:false,draftRetained:resume});
    }
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    emit({...status,cleared:true});
  }finally {await ctx.close();}
}
try {
  emit({scope,engine,version:browser.version(),digest});
  for(const mode of ['save','resume','restart']) await run(mode);
  assert.deepEqual([errors,external,downloads],[0,0,0]);
  emit({errors,external,downloads,passed:true});
} finally {await browser.close();await site.close();}
