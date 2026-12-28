/**
 * Local product check. Provide V4.20 source + five, V4.22 source + five and a new output directory.
 * QA_BROWSER_DIR points to an installed Playwright package tree. No repository or network setup.
 * One Chromium browser, one context and one page. Only the product writes its own storage.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [beforeSource,beforeFive,afterSource,afterFive,out]=process.argv.slice(2);
assert(out && process.env.QA_BROWSER_DIR);
const versions={
  420:{source:beforeSource,root:beforeFive,report:1,hash:'a71e86e6f711bc214beb68c8bc62cf6a674eec2dde25eab7e3e6beec0f345696'},
  422:{source:afterSource,root:afterFive,report:2,hash:'d764db7a52546485405ac1604a31462902c56c4082e266de6438bae6288023a5'}
};
const assets=['productSocialContent','productContent','productStorage','productHistory','productView','productReportPresentation','tests'].map(n=>'js/'+n+'.js');
const files=[...assets,'css/product-candidate.css','js/candidate-entry.js'];
const sha=b=>createHash('sha256').update(b).digest('hex');
const log=o=>console.log(JSON.stringify(o));
for(const profile of Object.values(versions)){
  const bytes=await readFile(resolve(profile.root,'artifact-manifest.json'));
  assert.equal(sha(bytes),profile.hash);
  const manifest=JSON.parse(bytes);
  assert.equal(manifest.testIds.length,5);
  assert.ok(manifest.testIds.includes('ei-person'));
  profile.checks=Object.fromEntries(manifest.files.map(({path,sha256})=>[path,sha256]));
  for(const f of assets)assert.equal(sha(await readFile(resolve(profile.source,f))),profile.checks[f],f);
}
await mkdir(out);
const qa=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const {chromium}=qa('playwright');
const timeout=90000;
const viewport={width:390,height:844};
const browser=await chromium.launch({timeout,executablePath:process.env.MQ_CHROMIUM_EXECUTABLE,
  args:['--single-process','--no-zygote','--disable-dev-shm-usage']});
let site,page,origin,version,step='start';
const errors={page:0,response:0,offOrigin:0};
const key='ei-person', sheet='4141143', expected=['SR-01-D','SR-02-A','SR-03-D','SR-04-A','SR-05-A','SR-06-D','SR-07-C'];
const savedFields=v=>({content:'ei-person-p03-r01-content-v1',scoring:'ei-person-p03-r01-scoring-v1',report:'ei-person-p03-r01-report-v'+v});
const generic='今天试一个两段式小休息。五分钟自己待着，另留五分钟给轻松的交流，两段顺序由你定。';
const personalized='回完消息后，先旁听一小段感兴趣的交流，退出后再给自己几分钟安静。';
const modal=()=>page.locator('#modal-content');
const act=key=>modal().locator('[data-action="'+key+'"]');
const press=key=>act(key).press('Enter');
const read=name=>page.evaluate(k=>localStorage.getItem('mindquiz.p02-r01.'+k),name);
const history=()=>read('history');
const draft=()=>read('draft.'+key);
const intro=()=>page.goto(site.url+'tests/'+key);
function track(name){step=name;process.stderr.write(name+'\n');}
function same(a,b,label){assert.ok(a===b,label+' changed');}
async function capture(label){
  const file=label+'.png';
  const bytes=await page.screenshot({path:resolve(out,file),animations:'disabled'});
  log({file,sha256:sha(bytes),width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)});
}
async function swap(v,label){
  track(label);
  const profile=versions[v];
  const {startCandidateArtifact}=await import(pathToFileURL(resolve(profile.source,'scripts/serve-candidate-artifact.mjs')));
  await page.goto('about:blank');
  if(site)await site.close();
  site=await startCandidateArtifact({root:profile.root,port:origin?Number(new URL(origin).port):0});
  const first=!origin;
  origin??=site.origin;
  same(site.origin,origin,'origin');
  version=v;
  const reads=files.map(async f=>{
    const res=await page.waitForResponse(origin+'/'+f);
    assert.equal(res.status(),200);assert.equal(res.headers()['cache-control'],'no-store');
    const observed=sha(await res.body());
    assert.equal(observed,profile.checks[f],f);
    return [f,observed];
  });
  const [received]=await Promise.all([Promise.all(reads),intro()]);
  same(new URL(page.url()).origin,origin,'page origin');
  await modal().locator('[data-action="start-test"],[data-action="resume-test"]').first().waitFor();
  log({label,version:v,manifest:profile.hash,initial:first,sameOrigin:!first,noStore:true,files:Object.fromEntries(received)});
}
async function pick(i){
  const item=modal().locator('[data-option-index="'+(+sheet[i]-1)+'"]');
  assert.equal(await item.getAttribute('data-option-id'),expected[i]);
  await item.press('Enter');
  assert.equal(await item.getAttribute('aria-pressed'),'true');
}
async function finish(start){
  const v=versions[version].report;
  track('finish-v'+v);
  for(let i=start;i<sheet.length;i++){await pick(i);await press('next-question');}
  const card=modal().locator('[data-result-key]');
  await card.first().waitFor();
  assert.equal(await card.count(),1);assert.equal(await card.getAttribute('data-result-key'),'mixed');
  assert.equal(await card.locator('.mq-score-note').innerText(),'7 题中选了 4 次，共 4 分。');
  assert.equal(await modal().locator('[data-near-key]').count(),0);
  assert.deepEqual(await card.locator('[data-option-id]').evaluateAll(ns=>ns.map(n=>n.dataset.optionId)),['SR-01-D','SR-04-A']);
  assert.equal(await card.locator('.mq-breakdown li').count(),4);
  assert((await modal().locator('.mq-versions').textContent()).includes(savedFields(v).report));
  const picker=card.locator('select'),line=card.locator('.mq-action-note p');
  if(v===1){
    assert.equal(await picker.count(),0);
    assert.equal(await line.innerText(),generic);
  }else{
    assert.deepEqual(await picker.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value)),['SR-01-D','SR-04-A','SR-06-D','SR-07-C']);
    assert.equal(await picker.inputValue(),'SR-01-D');
    assert.match(await line.innerText(),/先.*安静.*再.*聊/);
    await picker.selectOption('SR-06-D');
    assert.equal(await picker.inputValue(),'SR-06-D');
    assert.equal(await line.innerText(),personalized);
    const cue=card.locator('[data-practice-choice]');
    assert(await cue.isVisible());
    assert.equal(await cue.innerText(),'第 6 题你选了「先去旁听一小段感兴趣的交流，退出后安静待几分钟。」。');
    assert.equal(await card.locator('.mq-score-note').innerText(),'7 题中选了 4 次，共 4 分。');
  }
  await line.evaluate(n=>n.scrollIntoView({block:'center'}));
  await capture('report-v'+v);
  assert.equal(await draft(),null);
  log({version,report:v,winner:'mixed',score:4,selectable:v===2,selected:v===2?'SR-06-D':null,action:v===2?'scene':'general',draftAbsent:true});
}
async function confirmSave(decision){
  const answer=page.waitForEvent('dialog').then(async dialog=>{
    assert.equal(dialog.type(),'confirm');
    assert.match(dialog.message(),/替换上次摘要/);
    if(decision)await dialog.accept();else await dialog.dismiss();
  });
  await Promise.all([answer,press('candidate-save')]);
}
async function save(previous=null){
  const v=versions[version].report;
  track('save-v'+v);
  if(previous!==null){
    await confirmSave(false);same(await history(),previous,'declined history');
    assert.equal(await act('candidate-save').isEnabled(),true);
    await confirmSave(true);
  }else await press('candidate-save');
  await page.getByRole('button',{name:'已保存摘要'}).waitFor();
  const bytes=await history();
  const rows=JSON.parse(bytes);
  assert.equal(rows.length,1);
  const [row]=rows;
  assert.deepEqual(Object.keys(row).sort(),['completedAt','testId','testName','version','winners']);
  assert.equal(row.testId,key);
  assert.equal(row.testName,'什么样的社交方式让你恢复精力？');
  assert.ok(Number.isFinite(Date.parse(row.completedAt)));
  assert.deepEqual(row.winners,[{key:'mixed',name:'把恢复分成两段'}]);
  assert.deepEqual(row.version,savedFields(v));
  assert(!bytes.includes(generic)&&!bytes.includes(personalized)&&!bytes.includes('SR-0'));
  if(v===2){
    assert.equal(await modal().locator('[data-result-key] select').inputValue(),'SR-06-D');
    assert.equal(await modal().locator('.mq-action-note p').innerText(),personalized);
  }
  log({version,stored:v,summaryOnly:true,declinedThenConfirmed:!!previous,oneRecord:true,noAnswersScoresOrActions:true});
  return bytes;
}
async function summary(bytes,v,expectedActions,label){
  track(label);
  await page.goto(site.url);
  await page.locator('[data-action="candidate-history"][data-record-id="ei-person"]').press('Enter');
  const reader=modal().locator('.mq-history-reader');
  await reader.waitFor();
  assert.equal(await reader.locator('h2').innerText(),'把恢复分成两段');
  await reader.locator('.mq-versions summary').press('Enter');
  const shown=await reader.locator('.mq-versions').innerText();
  for(const str of Object.values(savedFields(v)))assert.ok(shown.includes(str));
  const buttons=reader.locator('[data-history-practice]');
  assert.equal(await buttons.count(),expectedActions);
  if(expectedActions){
    await buttons.first().press('Enter');
    assert.equal(await reader.locator('.mq-practice p').innerText(),generic);
  }else assert(!(await reader.textContent()).includes(generic));
  assert(!(await reader.textContent()).includes(personalized));
  assert.equal(await reader.locator('[data-result-key],.mq-breakdown,select,[data-practice-choice],[data-option-id]').count(),0);
  same(await history(),bytes,'read history');
  await capture(label);
  log({label,version,savedReport:v,displayedReport:v,generalActions:expectedActions,personalized:false,historyBytesPreserved:true});
}
async function partial(n){
  track('partial-v'+version);
  await intro();
  await press('start-test');
  assert.equal(await act('candidate-draft').isChecked(),false);
  for(let i=0;i<n;i++){if(i)await press('next-question');await pick(i);}
  await act('candidate-draft').check();
  await modal().locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
  const bytes=await draft();
  const row=JSON.parse(bytes);
  assert.deepEqual(Object.keys(row).sort(),['choices','contentVersion','expiresAt','questionId','scoringVersion']);
  assert.equal(row.contentVersion,savedFields(1).content);
  assert.equal(row.scoringVersion,savedFields(1).scoring);
  assert.equal(row.questionId,'SR-0'+n);
  assert.deepEqual(row.choices,Object.fromEntries(expected.slice(0,n).map(id=>[id.slice(0,5),id])));
  assert(row.expiresAt>Date.now());
  log({version,draftSaved:n,noReportOrSceneInDraft:true});
  return bytes;
}
async function resume(bytes,n,h,label){
  track(label);
  await intro();await act('resume-test').waitFor();
  same(await draft(),bytes,'draft before resume');
  await press('resume-test');
  assert.equal(await modal().locator('[data-quiz-current]').innerText(),String(n));
  assert.equal(await modal().locator('[data-quiz-answered]').innerText(),String(n));
  assert.equal(await modal().locator('[aria-pressed="true"][data-option-id]').getAttribute('data-option-id'),expected[n-1]);
  assert.equal(await act('candidate-draft').isChecked(),true);
  same(await draft(),bytes,'draft after resume');
  same(await history(),h,'history after resume');
  await capture(label);
  log({label,version,answered:n,current:n,selected:expected[n-1],draftBytesIdentical:true,expiryPreserved:true,historyBytesIdentical:true});
}
try{
  page=await browser.newPage({viewport,locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(timeout);page.setDefaultNavigationTimeout(timeout);
  page.on('pageerror',()=>errors.page++);
  page.on('response',r=>{if(!r.ok())errors.response++});
  page.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)errors.offOrigin++});
  log({engine:'chromium',browser:browser.version(),playwright:qa('playwright/package.json').version,timeout,viewport,sheet,productOnly:true});
  await swap(420,'initial');
  assert.equal(await draft(),null);assert.equal(await history(),null);
  await press('start-test');
  await finish(0);
  const old=await save();
  await summary(old,1,1,'420-v1-history');
  const earlier=await partial(2);
  await swap(422,'upgrade');
  await summary(old,1,1,'422-v1-history');
  await resume(earlier,2,old,'422-v1-draft');
  await press('next-question');await finish(2);
  same(await history(),old,'history before replacement');
  const fresh=await save(old);
  await summary(fresh,2,1,'422-v2-history');
  const later=await partial(6);
  await swap(420,'rollback');
  await summary(fresh,2,0,'420-v2-history');
  await resume(later,6,fresh,'420-v2-draft');
  await swap(422,'re-upgrade');
  await summary(fresh,2,1,'422-restored-history');
  await resume(later,6,fresh,'422-restored-draft');
  assert.equal(browser.contexts().length,1);
  assert.equal(page.context().pages().length,1);
  assert.deepEqual(errors,{page:0,response:0,offOrigin:0});
  log({result:'pass',originReused:true,oneContextAndPage:true,steps:[420,422,420,422],historyGeneralActions:[1,1,1,0,1],
    firstDraftResumedAndClearedOnCompletion:true,secondDraftResumedOnBothVersions:true,historyV2UnchangedAfterRollbackAndReturn:true,errors});
}catch(e){
  log({result:'failed',at:step,error:e.name,errors});
  throw e;
}finally{
  await browser.close();
  if(site)await site.close();
}
