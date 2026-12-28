import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile,appendFile,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [art,source,folder]=process.argv.slice(2);
assert(art&&source&&folder,'node before.mjs <five> <source> <new-folder>');
const root=resolve(art),out=resolve(folder);
await mkdir(out);
const sha=x=>createHash('sha256').update(x).digest('hex');
const manifest=sha(await readFile(join(root,'artifact-manifest.json')));
assert.equal(manifest,'b569ef62470c69a4257b054ac14c96a272795475b97da7d7317afb993e22315d');
const {getCandidateTest}=await import(pathToFileURL(join(root,'js/productContent.js')));
const {startCandidateArtifact}=await import(pathToFileURL(resolve(source,'scripts/serve-candidate-artifact.mjs')));
const requireBrowser=createRequire(process.env.QA_BROWSER_DIR?resolve(process.env.QA_BROWSER_DIR,'package.json'):import.meta.url);
const {chromium}=requireBrowser('playwright');
const site=await startCandidateArtifact({root});
const expected=site.manifest.testIds;
const tests=[{id:'ei-person',positions:[2]},{id:'meeting-role',positions:[1,4]}];
const record=async(stage,detail)=>appendFile(join(out,'steps.jsonl'),JSON.stringify({stage,...detail})+'\n');
const result={manifest,viewport:[390,844],scope:'Chromium, one empty context, one page, fictional answers, one local origin, no storage injection or clock changes',observations:{},screens:{},errors:[]};
const update=async()=>writeFile(join(out,'results.json'),JSON.stringify(result,null,2)+'\n');
let browser,where='launch';
try{
  browser=await chromium.launch({headless:true,timeout:20000,executablePath:process.env.MQ_CHROMIUM_EXECUTABLE,args:['--single-process','--no-zygote']});
  result.engine=browser.version();
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(9000);
  page.setDefaultNavigationTimeout(14000);
  page.on('pageerror',e=>result.errors.push(e.name));
  let external=0,documents=0;
  page.on('request',r=>{if(r.resourceType()==='document')documents++;if(!r.url().startsWith(site.origin+'/')&&!r.url().startsWith('data:'))external++});
  const cardSelector='#test-cards-grid [data-action="open-intro"]';
  const card=id=>page.locator(cardSelector+'[data-test-id="'+id+'"]');
  const control=a=>page.locator('#modal-content [data-action="'+a+'"]');
  const press=async a=>control(a).press('Enter');
  const focus=()=>page.evaluate(()=>{const n=document.activeElement;return {tag:n.tagName,id:n.id,action:n.dataset.action??null,test:n.dataset.testId??null,href:n.getAttribute('href'),label:n===document.body?'':(n.getAttribute('aria-label')??n.innerText).trim().slice(0,42)}});
  const ready=async()=>{
    await page.locator(cardSelector).nth(4).waitFor();
    await page.locator('#history-section h2').waitFor();
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled([...document.querySelectorAll('#tests-section img')].map(i=>i.decode()))});
  };
  const shot=async(name,fullPage=false)=>{
    const bytes=await page.screenshot({fullPage,animations:'disabled',timeout:11000});
    await writeFile(join(out,name+'.png'),bytes);
    result.screens[name]={width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),sha256:sha(bytes)};
  };
  const read=()=>page.evaluate(()=>({now:Date.now(),history:localStorage.getItem('mindquiz.p02-r01.history'),drafts:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('mindquiz.p02-r01.draft.')).map(k=>[k.split('.').at(-1),localStorage.getItem(k)]))}));
  const inspect=async(list)=>{
    const {drafts,now,history}=await read();
    assert.equal(history,null);
    assert.deepEqual(Object.keys(drafts).sort(),list.map(t=>t.id).sort());
    const rows={};
    for(const {id,positions} of list){
      const record=JSON.parse(drafts[id]),t=getCandidateTest(id);
      assert.equal(record.contentVersion,t.versions.content);
      assert.equal(record.scoringVersion,t.versions.scoring);
      assert.equal(record.questionId,t.questions[positions.length].id);
      assert.deepEqual(record.choices,Object.fromEntries(positions.map((pos,i)=>[t.questions[i].id,t.questions[i].options[pos-1].id])));
      assert(record.expiresAt>now&&record.expiresAt<=now+86400000);
      rows[id]={answered:positions.length,returnTo:positions.length+1,remainingSeconds:Math.floor((record.expiresAt-now)/1000),unexpired:true,contentAndScoringMatch:true,answersMatch:true,rawSha256:sha(drafts[id])};
    }
    return rows;
  };
  const snapshot=async(name)=>{
    where=name;
    await ready();
    assert.equal(page.url(),site.url);
    const initialFocus=await focus();
    const view=await page.evaluate(()=>{
      const home=document.querySelector('#tests-section'),history=document.querySelector('#history-section');
      const visible=n=>!!(n.offsetWidth||n.offsetHeight||n.getClientRects().length);
      const controls=[...document.querySelectorAll('button,a[href],input,summary,[role=button]')].filter(visible).map(n=>({tag:n.tagName,name:(n.getAttribute('aria-label')??n.innerText).trim().replace(/\s+/g,' '),action:n.dataset.action??null,target:n.dataset.testId??n.getAttribute('href')}));
      return {bodyText:document.body.innerText.trim(),cards:[...home.querySelectorAll('.mq-test')].map(n=>({id:n.dataset.testId,text:n.innerText.replace(/\s+/g,' '),ariaLabel:n.getAttribute('aria-label')})),historyText:history.innerText.trim(),controls,introVisible:[...document.querySelectorAll('.mq-intro-main')].some(visible),resumeVisible:[...document.querySelectorAll('[data-action="resume-test"]')].some(visible)};
    });
    assert.deepEqual(view.cards.map(c=>c.id),expected);
    const data={initialFocus,...view};
    result.observations[name]=data;
    await shot(name+'-home',true);
    const tabs=[];
    for(let i=0;i<10;i++){
      await page.keyboard.press('Tab');
      const f=await focus();tabs.push(f);
      if(f.test===expected.at(-1))break;
    }
    data.tabs=tabs;
    const hist=page.locator('a[href="#history-section"]');
    await hist.click();
    await page.waitForURL(site.url+'#history-section');
    await page.waitForTimeout(450);
    data.historyFocus=await focus();
    data.historyAfterNavigation=(await page.locator('#history-section').innerText()).trim();
    await shot(name+'-history');
    await record(name,{cards:view.cards.length,controls:view.controls.length,history:view.historyText,introVisible:view.introVisible,resumeVisible:view.resumeVisible});
    await update();
    await page.goto(site.url);await ready();
  };
  const enter=async id=>{
    await card(id).press('Enter');
    await page.locator('.mq-intro-main').waitFor();
    await page.locator('.mq-intro-main [data-action="resume-test"],.mq-intro-main [data-action="start-test"]').first().waitFor();
    return {id,title:await page.locator('#test-modal-title').innerText(),canResume:await control('resume-test').isVisible(),progress:(await page.locator('.mq-resume-count').allInnerTexts()).join(' ').replace(/\s+/g,' '),focus:await focus()};
  };
  const returned=async()=>{
    await page.waitForURL(site.url);
    await page.locator('#test-modal-title').waitFor({state:'hidden'});
    return focus();
  };
  const quit=async()=>{
    await press('close-modal');
    const dialog=page.locator('#quiz-exit-message');
    await dialog.filter({hasText:'已保存'}).waitFor();
    const text=await dialog.innerText();
    await page.locator('[data-confirm="exit"]').press('Enter');
    return {exit:text,afterExitFocus:await returned()};
  };
  where='empty';
  await page.goto(site.url);await ready();
  result.emptyStorage=await inspect([]);
  await snapshot('empty');
  result.saved=[];
  for(const [i,spec] of tests.entries()){
    const {id,positions}=spec;
    where='save-'+id;
    assert.equal((await enter(id)).canResume,false);
    await press('start-test');
    for(const [j,position] of positions.entries()){
      const answers=control('select-option');
      await answers.nth(position-1).press('Enter');
      await page.locator('[data-action="select-option"][aria-pressed="true"]').waitFor();
      await press('next-question');
      await page.locator('[data-quiz-current]').filter({hasText:String(j+2)}).waitFor();
    }
    const keep=control('candidate-draft');
    assert(!(await keep.isChecked()));
    await keep.press('Space');
    const status=page.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'});
    await status.waitFor();
    const receipt=await status.innerText();
    const help=await page.locator('#candidate-draft-hint').innerText();
    const storage=await inspect(tests.slice(0,i+1));
    const exit=await quit();
    const state={id,receipt,help,...exit,storage};
    result.saved.push(state);await record(where,state);await update();
  }
  where='reload';
  const before=(await read()).drafts;
  assert.equal(page.url(),site.url);
  await page.reload();await ready();
  assert.equal(page.url(),site.url);
  assert.deepEqual((await read()).drafts,before);
  result.afterReloadStorage=await inspect(tests);
  await snapshot('two');
  const {empty,two}=result.observations;
  result.equal=Object.fromEntries(Object.keys(empty).map(k=>[k,JSON.stringify(empty[k])===JSON.stringify(two[k])]));
  result.equal.homeImage=result.screens['empty-home'].sha256===result.screens['two-home'].sha256;
  result.equal.historyImage=result.screens['empty-history'].sha256===result.screens['two-history'].sha256;
  assert.deepEqual((await read()).drafts,before);
  result.unchangedThroughHistory=true;
  await record('compare',result.equal);await update();
  result.scan=[];
  let activation=0;
  for(const id of expected){
    where='scan-'+id;
    const step={...await enter(id),activation:++activation};
    assert.equal(step.canResume,Object.hasOwn(before,id));
    if(step.canResume)await shot('intro-'+id);
    await press('close-modal');
    step.afterReturn=await returned();activation++;
    result.scan.push(step);await record(where,step);
  }
  assert.deepEqual((await read()).drafts,before);
  result.unchangedThroughScan=true;
  await update();
  result.direct=[];
  for(const {id,positions} of tests){
    where='resume-'+id;
    const entry=await enter(id);assert(entry.canResume);
    await press('resume-test');
    await page.locator('[data-quiz-current]').waitFor();
    const current=Number(await page.locator('[data-quiz-current]').innerText());
    const answered=Number(await page.locator('[data-quiz-answered]').innerText());
    assert.equal(answered,positions.length);
    assert.equal(current,positions.length+1);
    const active=await focus();
    const enabled=await control('candidate-draft').isChecked();
    const exit=await quit();
    const row={id,activations:2,current,answered,active,enabled,...exit};
    result.direct.push(row);await record(where,row);
  }
  result.onePage=page.context().pages().length===1;
  result.documents=documents;result.externalRequests=external;
  result.storageAfterResume=await inspect(tests);
  result.rawUnchangedAfterResume=JSON.stringify((await read()).drafts)===JSON.stringify(before);
  result.complete=true;
  await update();
  await record('complete',{onePage:result.onePage,external,errors:result.errors});
  console.log(JSON.stringify({engine:result.engine,equal:result.equal,scan:result.scan.map(({id,progress,activation})=>({id,progress,activation})),direct:result.direct.map(({id,current,answered})=>({id,current,answered})),errors:result.errors}));
}catch(e){
  result.incomplete={where,type:e.name};
  await update();await record('incomplete',result.incomplete);
  console.error(where,e.name,String(e.message).replace(/https?:\/\/[^\s]+/g,'[local]').slice(0,400));process.exitCode=1;
}finally{await browser?.close();await site.close()}
