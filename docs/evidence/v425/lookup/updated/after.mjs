import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile,appendFile,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [art,source,folder,digest]=process.argv.slice(2);
assert(art&&source&&folder&&/^[a-f0-9]{64}$/.test(digest),'node after.mjs <five> <source> <new-folder> <manifest-sha256>');
const root=resolve(art),out=resolve(folder);
await mkdir(out);
const sha=x=>createHash('sha256').update(x).digest('hex');
const manifest=sha(await readFile(join(root,'artifact-manifest.json')));
assert.equal(manifest,digest);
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
  browser=await chromium.launch({headless:true,timeout:45000,executablePath:process.env.MQ_CHROMIUM_EXECUTABLE,args:['--single-process','--no-zygote']});
  result.engine=browser.version();
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(20000);
  page.setDefaultNavigationTimeout(35000);
  page.on('pageerror',e=>result.errors.push(e.name));
  let external=0,documents=0;
  page.on('request',r=>{if(r.resourceType()==='document')documents++;if(!r.url().startsWith(site.origin+'/')&&!r.url().startsWith('data:'))external++});
  const cardSelector='#test-cards-grid [data-action="open-intro"]';
  const card=id=>page.locator(cardSelector+'[data-test-id="'+id+'"]');
  const control=a=>page.locator('#modal-content [data-action="'+a+'"]');
  const press=async a=>control(a).press('Enter');
  const finder=page.locator('#history-container [data-action="candidate-find-drafts"]');
  const panel=page.locator('#mq-draft-results');
  const items=panel.locator('[data-action="candidate-draft-intro"]');
  const titles=tests.map(t=>getCandidateTest(t.id).name);
  const historyText=async()=>(await page.locator('#history-container').innerText()).trim();
  const currentFocus=n=>n.evaluate(el=>document.activeElement===el);
  const reachByTab=async target=>{
    const order=[];
    for(let i=0;i<8;i++){
      if(await currentFocus(target))return order;
      await page.keyboard.press('Tab');order.push(await focus());
    }
    assert.fail('Keyboard did not reach expected control.');
  };
  const focus=()=>page.evaluate(()=>{const n=document.activeElement;return {tag:n.tagName,id:n.id,action:n.dataset.action??null,test:n.dataset.testId??null,href:n.getAttribute('href'),label:n===document.body?'':(n.getAttribute('aria-label')??n.innerText).trim().slice(0,42)}});
  const ready=async()=>{
    await page.locator(cardSelector).nth(4).waitFor();
    await page.locator('#history-section h2').waitFor();
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled([...document.querySelectorAll('#tests-section img')].map(i=>i.decode()))});
  };
  const shot=async(name,fullPage=false)=>{
    const bytes=await page.screenshot({fullPage,animations:'disabled',timeout:25000});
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
  result.transitions=[];
  async function collapseState(stage,expectFocus=false){
    where=stage;
    await finder.waitFor();
    await page.locator('#history-container [data-action="candidate-find-drafts"][aria-expanded="false"]').waitFor();
    assert.equal((await finder.innerText()).trim(),'查找本机进度');
    assert.equal(await finder.getAttribute('aria-controls'),'mq-draft-results');
    assert(!(await panel.isVisible()));
    const text=await historyText();
    for(const title of titles)assert(!text.includes(title));
    const shown=await items.evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length).length);
    assert.equal(shown,0);
    if(expectFocus)await page.locator('[data-action="candidate-find-drafts"]:focus').waitFor();
    const row={stage,expanded:false,focus:await focus(),history:text,visibleRows:shown,retainedNodes:await items.count()};
    result.transitions.push(row);
    await record(stage,row);
    return row;
  }
  async function find(stage,method,populated,raw){
    where=stage;
    assert.equal(await finder.getAttribute('aria-expanded'),'false');
    if(method==='click')await finder.click();
    else{
      assert(await currentFocus(finder),'Opening with the keyboard must start at the trigger');
      await page.keyboard.press(method);
    }
    await panel.waitFor({state:'attached'});
    assert.equal(await panel.getAttribute('hidden'),null);
    assert.equal(await finder.getAttribute('aria-expanded'),'true');
    assert.equal((await finder.innerText()).trim(),'收起进度列表');
    assert.equal(await finder.getAttribute('aria-controls'),'mq-draft-results');
    if(populated)await items.nth(1).waitFor();
    const rows=(await items.allInnerTexts()).map(t=>t.trim());
    assert.deepEqual([...rows].sort(),populated?[...titles].sort():[]);
    const notice=(await page.locator('#mq-draft-message').innerText()).trim();
    assert.match(notice,populated?/选一项，先看介绍。/:/当前地址没有可续答的进度/);
    const text=(await panel.innerText()).trim();
    assert.equal(text.length>0,populated);
    assert(await currentFocus(finder));
    assert.equal(await items.count(),populated?2:0);
    for(const {id,positions} of tests){
      const quiz=getCandidateTest(id);
      assert.equal(text.includes(quiz.name),populated);
      for(const [i,n] of positions.entries()){
        const question=quiz.questions[i],option=question.options[n-1];
        assert(!text.includes(option.text)&&!text.includes(option.id)&&!text.includes(question.question));
      }
    }
    assert(!(await page.locator('.mq-intro-main').isVisible()));
    assert(!(await control('resume-test').isVisible()));
    assert.deepEqual((await read()).drafts,raw);
    const row={stage,expanded:true,method,focus:await focus(),titles:rows,notice,text};
    result.transitions.push(row);await record(stage,row);await update();
    return row;
  }
  result.layouts={};
  async function measure(stage){
    const summary=await page.evaluate(()=>{
      const f=document.activeElement;
      const fields=[...document.querySelectorAll('#history-container .mq-draft-lookup button,#mq-draft-message,#mq-draft-hint')].filter(node=>node.offsetHeight>0);
      return {width:innerWidth,height:innerHeight,rootFont:getComputedStyle(document.documentElement).fontSize,scrollWidth:document.documentElement.scrollWidth,
        fields:fields.map(e=>{
          const bounds=e.getBoundingClientRect(),css=getComputedStyle(e);
          const x=Math.round(bounds.left),right=Math.round(bounds.right),y=Math.round(bounds.top),bottom=Math.round(bounds.bottom);
          return {text:e.innerText,focus:e===f,box:[x,y,right,bottom],fontSize:css.fontSize,height:Math.round(bounds.height),fullyInView:x>=0&&right<=innerWidth&&y>=0&&bottom<=innerHeight,overflow:e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1};
        })};
    });
    result.layouts[stage]=summary;
    await record(stage,summary);await update();
    return summary;
  }
  const snapshot=async(name)=>{
    where=name;
    await ready();
    assert.equal(page.url(),site.url);
    const initialFocus=await focus();
    await collapseState(name+'-closed');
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
    for(let i=0;i<15;i++){
      await page.keyboard.press('Tab');
      const f=await focus();tabs.push(f);
      if(f.action==='candidate-find-drafts')break;
    }
    data.tabs=tabs;
    assert.equal(tabs.at(-1).action,'candidate-find-drafts');
    const hist=page.locator('a[href="#history-section"]');
    await hist.click();
    await page.waitForURL(site.url+'#history-section');
    await page.waitForTimeout(450);
    data.historyFocus=await focus();
    data.historyAfterNavigation=(await page.locator('#history-section').innerText()).trim();
    await collapseState(name+'-history-closed');
    await shot(name+'-history');
    await record(name,{cards:view.cards.length,controls:view.controls.length,history:view.historyText,introVisible:view.introVisible,resumeVisible:view.resumeVisible});
    await update();
  };
  const enter=async id=>{
    await card(id).press('Enter');
    await page.locator('.mq-intro-main').waitFor();
    await page.locator('.mq-intro-main [data-action="resume-test"],.mq-intro-main [data-action="start-test"]').first().waitFor();
    return {id,title:await page.locator('#test-modal-title').innerText(),canResume:await control('resume-test').isVisible(),progress:(await page.locator('.mq-resume-count').allInnerTexts()).join(' ').replace(/\s+/g,' '),focus:await focus()};
  };
  const returned=async()=>{
    await page.waitForURL(url=>url.origin===site.origin&&url.pathname==='/candidate/');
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
  await find('empty-open','click',false,{});
  await shot('empty-open');
  await finder.click();
  await collapseState('empty-closed-again');
  await page.goto(site.url);await ready();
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
    await collapseState('saved-'+id+'-closed');
    const state={id,receipt,help,...exit,storage};
    result.saved.push(state);await record('save-'+id,state);await update();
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
  assert.deepEqual(two,empty,'Progress must be hidden on initial load, including history, tab sequence and controls.');
  assert(!two.introVisible&&!two.resumeVisible);
  const initial=await find('two-open','click',true,before);
  const firstTitle=initial.titles[0];
  const first=items.and(panel.getByRole('button',{name:firstTitle,exact:true}));
  const tabPath=await reachByTab(first);
  result.keyboard={tabPath,focusedItem:await focus()};
  await measure('standard-open');
  await shot('two-open');
  await page.keyboard.press('Escape');
  const hidden=await collapseState('two-escape',true);
  assert.equal(hidden.history,(result.transitions.find(i=>i.stage==='two-history-closed')).history);
  assert.deepEqual((await read()).drafts,before);
  await shot('two-escape');
  await update();
  const viaFinder=async(id,method,useKeys)=>{
    const title=getCandidateTest(id).name;
    const open=await find('find-'+id+'-'+method,method,true,before);
    const item=items.and(panel.getByRole('button',{name:title,exact:true}));
    const tabs=useKeys?await reachByTab(item):[];
    if(useKeys)await page.keyboard.press('Enter');else await item.click();
    where='intro-'+id;
    await page.locator('.mq-intro-main').waitFor();
    await page.waitForURL(url=>url.origin===site.origin&&url.pathname==='/candidate/tests/'+id&&!url.hash&&!url.search);
    await control('resume-test').waitFor();
    assert.equal((await page.locator('#test-modal-title').innerText()).trim(),title);
    await page.locator('#test-modal-title:focus').waitFor();
    const msg=(await page.locator('.mq-resume-count').innerText()).replace(/\s+/g,' ').trim();
    const count=tests.find(t=>t.id===id).positions.length;
    assert.equal(msg,'已答 '+count+' / '+getCandidateTest(id).questions.length+' 题 · 回到第 '+(count+1)+' 题');
    assert.deepEqual((await read()).drafts,before);
    const entry={id,entry:method,item:useKeys?'Enter':'click',order:open.titles,tabs,introFocus:await focus(),msg};
    await record('intro',entry);return entry;
  };
  result.cancelIntro=await viaFinder(tests[0].id,'Enter',true);
  await page.keyboard.press('Escape');
  await returned();
  await collapseState('after-intro-escape',true);
  assert.deepEqual((await read()).drafts,before);
  result.journeys=[];
  for(const [i,{id,positions}] of tests.entries()){
    const entry=await viaFinder(id,i?'Enter':'Space',!i);
    await shot('intro-'+id);
    where='resume-'+id;
    if(i)await control('resume-test').click();else await press('resume-test');
    await page.locator('[data-quiz-current]').waitFor();
    await page.locator('#test-modal-title:focus').waitFor();
    const current=Number(await page.locator('[data-quiz-current]').innerText());
    const answered=Number(await page.locator('[data-quiz-answered]').innerText());
    assert.equal(answered,positions.length);assert.equal(current,positions.length+1);
    assert.equal((await page.locator('#test-modal-title').innerText()).trim(),getCandidateTest(id).questions[current-1].question);
    assert(await control('candidate-draft').isChecked());
    const questionFocus=await focus();
    const exit=await quit();
    const closed=await collapseState('after-exit-'+id,true);
    assert.equal(closed.history,hidden.history);
    assert.deepEqual((await read()).drafts,before);
    const row={...entry,actionsFromFinder:3,current,answered,questionFocus,...exit};
    result.journeys.push(row);await record('resumed',row);await update();
  }
  where='narrow';
  await page.setViewportSize({width:320,height:568});
  await page.evaluate(()=>{document.documentElement.style.fontSize='200%'});
  await finder.scrollIntoViewIfNeeded();
  await collapseState('narrow-closed',true);
  await measure('narrow-before');
  await shot('narrow-before');
  await find('narrow-open','Enter',true,before);
  const initialNarrow=await measure('narrow-disclosure');
  // No scrolling, Tab or focus changes between opening the list and testing its first result.
  const firstItem=await items.first().evaluate(node=>{
    const rect=node.getBoundingClientRect();
    const inView=rect.left>=0&&rect.top>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight;
    const onTop=[rect.top+2,(rect.top+rect.bottom)/2,rect.bottom-2].every(y=>{
      const hit=document.elementFromPoint((rect.left+rect.right)/2,y);
      return hit!==null&&node.contains(hit);
    });
    return {label:node.innerText,box:[rect.left,rect.top,rect.right,rect.bottom],inView,onTop,
      fits:node.scrollHeight<=node.clientHeight+1&&node.scrollWidth<=node.clientWidth+1};
  });
  result.firstItem=firstItem;
  await shot('narrow-disclosure');
  await record('narrow-first-before-tab',firstItem);await update();
  assert.deepEqual([initialNarrow.width,initialNarrow.height,initialNarrow.rootFont],[320,568,'32px']);
  assert.equal(initialNarrow.scrollWidth,initialNarrow.width);
  assert.equal(initialNarrow.fields.find(f=>f.focus)?.text,'收起进度列表');
  assert(titles.includes(firstItem.label));
  assert(firstItem.inView&&firstItem.onTop&&firstItem.fits,'The first title must be fully visible immediately on opening at 320 × 568 and 200% root font');

  for(let i=0;i<2;i++){
    const item=items.nth(i);
    await reachByTab(item);
    await measure('narrow-item-'+i);
    await shot('narrow-item-'+i);
  }
  await page.keyboard.press('Escape');
  await collapseState('narrow-escape',true);
  await measure('narrow-hidden');
  await shot('narrow-hidden');
  for(const [name,layout] of Object.entries(result.layouts)){
    assert.equal(layout.scrollWidth,layout.width,name);
    assert(layout.fields.every(field=>!field.overflow),name);
    if(name.startsWith('narrow-item-'))assert(layout.fields.some(field=>field.focus&&field.fullyInView&&titles.includes(field.text)),name);
  }
  result.onePage=page.context().pages().length===1;
  result.documents=documents;result.externalRequests=external;
  result.storageAfterResume=await inspect(tests);
  assert.deepEqual((await read()).drafts,before);
  result.rawUnchangedAfterResume=true;
  assert(result.onePage&&result.rawUnchangedAfterResume);
  assert.equal(external,0);assert.deepEqual(result.errors,[]);
  result.complete=true;
  await update();
  await record('complete',{onePage:result.onePage,external,errors:result.errors});
  console.log(JSON.stringify({engine:result.engine,hiddenBeforeSearch:true,shown:initial.titles,escFocus:hidden.focus.action,journeys:result.journeys.map(r=>[r.id,r.current,r.answered]),firstItem:result.firstItem,rawUnchanged:result.rawUnchangedAfterResume}));
}catch(e){
  result.incomplete={where,type:e.name};
  await update();await record('incomplete',result.incomplete);
  console.error(where,e.name,String(e.message).replace(/https?:\/\/[^\s]+/g,'[local]').slice(0,400));process.exitCode=1;
}finally{await browser?.close();await site.close()}
