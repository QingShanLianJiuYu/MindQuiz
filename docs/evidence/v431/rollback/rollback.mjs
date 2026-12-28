// Two verified five-test releases. Fresh browser profile, one page and one loopback origin.
// Arguments: old source, old five, new source, new five, fresh evidence directory.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile,appendFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [oldSource,oldFive,newSource,newFive,out,...extra]=process.argv.slice(2);
assert.ok(out&&!extra.length,'Expected two source/five pairs and a fresh output directory');
const sha=value=>createHash('sha256').update(value).digest('hex');
const releases={
  v427:{src:oldSource,root:oldFive,pin:'cff588e6dd2d006c458ad4e779eab8da5724ed9148eaa9bddb6056b369238ea7'},
  v431:{src:newSource,root:newFive,pin:'8bd6e330b8b6270d5c83ff71d4f68402f6140bc965ada79308ac9d6da9253e8b'},
};
const id='spirit-animal',name='你的灵魂动物是什么？',sheet='CDBADBBCAC';
const versions={content:'spirit-animal-p02-r01-content-v1',scoring:'p02-r01-weighted-highest-ties-v1',report:'spirit-animal-p02-r02-report-v4'};
const catalog=[id,'communication-style','happiness-source','ei-person','meeting-role'];
const assets=['js/candidate-entry.js','js/productShareActions.js','js/productStorage.js','js/productView.js'];
const draftKey='mindquiz.p02-r01.draft.'+id,historyKey='mindquiz.p02-r01.history';
const viewport={width:1180,height:920},engine='chromium';
const errors=[],heldCases=[];
let browser,page,site,port,phase='preflight',expectedDownloads=0,actualDownloads=0,created=false;
const log=async record=>{
  const line=JSON.stringify({utc:new Date().toISOString(),phase,...record});
  await appendFile(resolve(out,'events.jsonl'),line+'\n');
  console.log(line);
};
const action=key=>page.locator('#modal-content [data-action="'+key+'"]');
const press=key=>action(key).press('Enter');
const selected=()=>page.locator('[data-option-id][aria-pressed=true]').getAttribute('data-option-id');
const choose=(q,letter)=>page.locator('[data-option-id="A-'+String(q).padStart(2,'0')+'-'+letter+'"]').press('Enter');
const draft=()=>action('candidate-draft');
const idle=()=>page.locator('.mq-draft:not([aria-busy=true])').waitFor();
const status=()=>page.locator('[data-candidate-draft-status]');
const read=key=>page.evaluate(k=>localStorage.getItem(k),key);
const statusIs=async text=>{await status().filter({hasText:text}).waitFor();await idle();assert.equal(await status().count(),1);};
async function snapshot(raw,history){
  const record=await page.evaluate(async ([draft,history])=>{
    const {held,pending}=await navigator.locks.query();
    return {draft:localStorage.getItem(draft),history:localStorage.getItem(history),
      keys:Object.keys(localStorage).sort(),session:sessionStorage.length,held:held.length,pending:pending.length};
  },[draftKey,historyKey]);
  assert.ok(record.draft===raw&&record.history===history,'raw storage changed');
  assert.deepEqual(record.keys,[...(raw?[draftKey]:[]),...(history?[historyKey]:[])].sort());
  assert.deepEqual([record.session,record.held,record.pending],[0,0,0]);
  return {draft:raw&&sha(raw),history:history&&sha(history),session:record.session,held:record.held,pending:record.pending};
}
async function shot(label){
  const file=phase+'-'+label+'.png';
  const bytes=await page.screenshot({path:resolve(out,file),animations:'disabled'});
  await log({file,sha256:sha(bytes)});
}
async function swap(stage,version,raw,history){
  phase=stage;
  const release=releases[version];
  await page.goto('about:blank');
  const origin=site?.origin;
  if(site)await site.close();
  site=await release.start({root:release.root,port:port??0});
  if(origin)assert.equal(site.origin,origin);
  port=Number(new URL(site.origin).port);
  const responses=[...assets,'js/candidate-boot.js','js/productHistory.js'].map(async file=>{
    const response=await page.waitForResponse(site.origin+'/'+file);
    assert.equal(response.status(),200);
    assert.equal(response.headers()['cache-control'],'no-store');
    const observed=sha(await response.body());
    assert.equal(observed,release.files.get(file),file);
    return [file,observed];
  });
  const [checked,html]=await Promise.all([Promise.all(responses),page.goto(site.url+'#history-section')]);
  assert.equal(html.status(),200);
  assert.equal(html.headers()['cache-control'],'no-store');
  const body=sha(await html.body());
  assert.equal(body,release.files.get('candidate/index.html'));
  checked.push(['candidate/index.html',body]);
  await page.locator('#history-container h2').waitFor();
  assert.equal(new URL(page.url()).origin,site.origin);
  await log({version,sameOrigin:origin?site.origin===origin:null,delivered:Object.fromEntries(checked),...await snapshot(raw,history)});
}
async function openQuiz(){
  await page.goto(site.url+'tests/'+id);
  await page.locator('#modal-content .mq-intro-main').waitFor();
}
async function start(){
  await openQuiz();
  await press('start-test');
  await idle();
  assert.equal(await draft().isChecked(),false);
}
// Watch real key events without delaying the page, touching storage or dispatching DOM events.
async function checkHeld(kind,raw,history){
  const practice=kind==='practice';
  const control=page.locator(practice?'[data-history-practice]':'[data-check-summary]');
  const marker=practice?'除了等回复':'「狐狸」';
  await control.waitFor();
  assert.equal(await control.count(),1);
  if(practice)await page.locator('.mq-history-reader .mq-versions summary').press('Tab');
  else await action('candidate-save').press('Shift+Tab');
  const display=()=>control.evaluate((b,match)=>{
    const pane=document.getElementById(b.getAttribute('aria-controls'));
    return {expanded:b.getAttribute('aria-expanded')==='true',focused:b===document.activeElement,
      visible:!!(pane.textContent&&pane.getClientRects().length),empty:!pane.textContent,
      expected:pane.textContent.includes(match)};
  },marker);
  const closed={expanded:false,focused:true,visible:false,empty:true,expected:false};
  const opened={expanded:true,focused:true,visible:true,empty:false,expected:true};
  assert.deepEqual(await display(),closed);
  await page.keyboard.press('Enter');
  assert.deepEqual(await display(),opened);
  await control.evaluate(button=>{
    const events=[],types=['keydown','keyup','click'];
    const start=performance.now();
    const watch=e=>{
      if(e.target===button)events.push({type:e.type,key:e.key,repeat:e.repeat,ms:Math.round(performance.now()-start),
        trusted:e.isTrusted,prevented:e.defaultPrevented,expanded:button.getAttribute('aria-expanded'),
        focused:button===document.activeElement});
    };
    types.forEach(type=>window.addEventListener(type,watch));
    window.finishWatching=()=>{
      types.forEach(type=>window.removeEventListener(type,watch));
      delete window.finishWatching;
      return events;
    };
  });
  let first,repeated;
  try{
    await page.keyboard.down('Enter');
    first=await display();
    await page.keyboard.down('Enter');
    repeated=await display();
  }finally{await page.keyboard.up('Enter');}
  const released=await display();
  const events=await page.evaluate(()=>window.finishWatching());
  await log({step:'held-enter',kind,events,first,repeated,released,...await snapshot(raw,history)});
  assert.deepEqual(events.map(e=>e.type),['keydown','click','keydown','keyup']);
  assert.ok(events.every(e=>e.trusted&&e.focused));
  assert.deepEqual(events.filter(e=>e.type==='keydown').map(e=>[e.key,e.repeat,e.prevented]),
    [['Enter',false,false],['Enter',true,true]]);
  for(const state of [first,repeated,released])assert.deepEqual(state,closed);
  if(!practice)await shot('released');
  await page.keyboard.press('Enter');
  const reopened=await display();
  assert.deepEqual(reopened,opened);
  if(!practice)await shot('reopened');
  await page.keyboard.press('Enter');
  assert.deepEqual(await display(),closed);
  await log({step:'deliberate-enter',kind,reopened,closed,...await snapshot(raw,history)});
  heldCases.push(phase+'/'+kind);
}
async function inspectHistory(raw,history,checkRepeat=false){
  const entry=page.locator('#history-container [data-action=candidate-history][data-record-id=spirit-animal]');
  assert.equal(await entry.count(),1);
  await entry.press('Enter');
  const reader=page.locator('.mq-history-reader');
  assert.equal(await reader.locator('h2').innerText(),'狐狸');
  assert.ok((await reader.innerText()).includes(name));
  await reader.locator('.mq-versions summary').press('Enter');
  const edition=await reader.locator('.mq-versions').innerText();
  for(const value of Object.values(versions))assert.ok(edition.includes(value));
  assert.equal(await reader.locator('[data-option-id],[data-result-key],.mq-breakdown').count(),0);
  await log({step:'history-reader',edition:versions.report,winner:'fox',...await snapshot(raw,history)});
  if(checkRepeat)await checkHeld('practice',raw,history);
  await press('close-modal');
  await page.locator('#test-modal').waitFor({state:'hidden'});
}
async function resume(mode,raw,history,letter){
  if(mode==='reload')await page.reload();
  else await openQuiz();
  await action('resume-test').waitFor();
  await snapshot(raw,history);
  await press('resume-test');
  await idle();
  const choice=await selected();
  assert.equal(choice,'A-01-'+letter);
  assert.equal(await page.locator('[data-quiz-current]').innerText(),'1');
  assert.equal(await page.locator('[data-quiz-answered]').innerText(),'1');
  const consent=await draft().isChecked();
  assert.ok(consent);
  await log({step:mode,choice,consent,expiryUnchanged:true,...await snapshot(raw,history)});
}
async function verifySaved(letter,history,from,previous=null){
  await statusIs('本机已保存进度');
  assert.ok(await draft().isChecked());
  assert.equal(await selected(),'A-01-'+letter);
  const raw=await read(draftKey),record=JSON.parse(raw);
  assert.ok(raw&&raw!==previous);
  assert.deepEqual(record.choices,{'A-01':'A-01-'+letter});
  assert.equal(record.questionId,'A-01');
  assert.equal(record.contentVersion,versions.content);
  assert.equal(record.scoringVersion,versions.scoring);
  const day=86400000,now=await page.evaluate(()=>Date.now());
  assert.ok(record.expiresAt>=from+day&&record.expiresAt<=now+day);
  await log({step:'confirmed-save',choice:record.choices['A-01'],consent:true,ttlHours:24,
    status:await status().innerText(),...await snapshot(raw,history)});
  return raw;
}
async function finish(startAt,history){
  for(let q=startAt;q<=sheet.length;q++){
    await idle();
    assert.equal(await draft().isChecked(),startAt===2);
    await choose(q,sheet[q-1]);
    await idle();
    assert.equal(await draft().isChecked(),startAt===2);
    await press('next-question');
  }
  await action('candidate-share').waitFor();
  const result=page.locator('[data-result-key]');
  assert.equal(await result.count(),1);
  assert.equal(await result.getAttribute('data-result-key'),'fox');
  assert.match(await result.locator('.mq-score-note').innerText(),/(?:^|\D)7\s*分/);
  assert.equal(await page.locator('[data-draft-clear-warning]').count(),0);
  await log({step:'report',winner:'fox',score:7,...await snapshot(null,history)});
}
async function card(variant,download){
  const include=variant==='role',kind=include?'角色卡':'邀请卡';
  const canvas=page.locator('.mq-share-preview canvas[data-card-variant="'+variant+'"]');
  await canvas.waitFor();
  assert.equal(await action('candidate-share-toggle').isChecked(),include);
  assert.equal(await page.locator('#mq-share-scope').count(),Number(include));
  if(include)assert.match(await page.locator('#mq-share-scope').innerText(),/狐狸/);
  const preview=await canvas.evaluate(el=>({png:el.toDataURL().split(',')[1],label:el.getAttribute('aria-label'),
    fallback:el.hasAttribute('data-card-art-fallback'),width:el.width,height:el.height}));
  assert.equal(preview.fallback,false);
  for(const text of [preview.label,await page.locator('.mq-share-preview figcaption').innerText()]){
    assert.equal(text.includes('狐狸'),include);
    assert.doesNotMatch(text,/A-\d\d-|7 分|主分|辅分|先试另一条路/);
  }
  const digest=sha(Buffer.from(preview.png,'base64'));
  if(!download)return digest;
  expectedDownloads++;
  const [file]=await Promise.all([page.waitForEvent('download'),press('candidate-download')]);
  assert.equal(await file.failure(),null);
  assert.equal(file.suggestedFilename(),'心测-'+kind+'-灵魂动物.png');
  const png=await readFile(await file.path());
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[preview.width,preview.height]);
  assert.equal(sha(png),digest);
  const path=phase+'-'+variant+'.png';
  await writeFile(resolve(out,path),png,{flag:'wx'});
  await log({step:'download',variant,consent:include,preview:digest,download:sha(png),bytes:png.length,file:path});
  return digest;
}
async function share(history){
  await press('candidate-share');
  const invite=await card('invite',true);
  await action('candidate-share-toggle').press('Space');
  const role=await card('role',true);
  assert.notEqual(invite,role);
  await action('candidate-share-toggle').press('Space');
  assert.equal(await card('invite',false),invite);
  await press('candidate-share-back');
  await press('candidate-share');
  assert.equal(await card('invite',false),invite);
  await press('candidate-share-back');
  await action('candidate-save').waitFor();
  await log({step:'consent-withdrawn-and-reopened',consent:false,...await snapshot(null,history)});
  return {invite,role};
}
async function run(){
  await mkdir(out);
  created=true;
  for(const [version,release] of Object.entries(releases)){
    const manifestBytes=await readFile(resolve(release.root,'artifact-manifest.json'));
    assert.equal(sha(manifestBytes),release.pin);
    const manifest=JSON.parse(manifestBytes);
    assert.deepEqual(manifest.testIds,catalog);
    release.files=new Map(manifest.files.map(({path,sha256})=>[path,sha256]));
    assert.equal(release.files.size,45);
    const modules=[...release.files.keys()].filter(path=>path.endsWith('.js')&&!['js/candidate-entry.js','js/candidate-boot.js'].includes(path));
    for(const path of [...modules,'js/main.js']){
      const digest=sha(await readFile(resolve(release.src,path)));
      assert.equal(digest,path==='js/main.js'?manifest.source.mainSha256:release.files.get(path),path);
    }
    release.start=(await import(pathToFileURL(resolve(release.src,'scripts/serve-candidate-artifact.mjs')))).startCandidateArtifact;
    await log({version,manifest:release.pin,main:manifest.source.mainSha256,files:release.files.size,sourceModules:modules.length,catalog});
  }
  const {v427,v431}=releases;
  assert.deepEqual([...v427.files.keys()],[...v431.files.keys()]);
  assert.deepEqual([...v427.files.keys()].filter(path=>v427.files.get(path)!==v431.files.get(path)),assets);
  const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
  const executablePath=process.env.MQ_CHROMIUM_EXECUTABLE;
  browser=await pw.chromium.launch({executablePath});
  page=await browser.newPage({viewport,locale:'zh-CN',reducedMotion:'reduce',acceptDownloads:true,serviceWorkers:'block'});
  page.setDefaultTimeout(60000);
  await page.route('**/*',route=>{
    if(new URL(route.request().url()).origin===site?.origin)return route.continue();
    errors.push('external-request-blocked');
    return route.abort();
  });
  page.on('pageerror',()=>errors.push('pageerror'));
  page.on('response',r=>{if(!r.ok())errors.push('http-'+r.status());});
  page.on('download',()=>{actualDownloads++;});
  const playwright=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright/package.json').version;
  await log({engine,browser:browser.version(),viewport,playwright,node:process.version,script:sha(await readFile(process.argv[1]))});
  await swap('seed','v427',null,null);
  await start();
  await finish(1,null);
  const before=await share(null);
  await press('candidate-save');
  await page.getByRole('button',{name:'已保存摘要'}).waitFor();
  const history=await read(historyKey),rows=JSON.parse(history);
  assert.equal(rows.length,1);
  const [row]=rows;
  assert.ok(Number.isFinite(Date.parse(row.completedAt)));
  assert.deepEqual(row,{testId:id,testName:name,version:versions,winners:[{key:'fox',name:'狐狸'}],completedAt:row.completedAt});
  await log({step:'summary-saved',...await snapshot(null,history)});
  await start();
  await choose(1,'A');
  await snapshot(null,history);
  const initial=await page.evaluate(()=>Date.now());
  await draft().press('Space');
  const old=await verifySaved('A',history,initial);

  await swap('upgrade','v431',old,history);
  await inspectHistory(old,history,true);
  await resume('resume-old',old,history,'A');
  // Consent is renewed explicitly to obtain a visible success message for A on this page.
  await draft().press('Space');
  await statusIs('已清除本机草稿');
  assert.equal(await draft().isChecked(),false);
  assert.equal(await selected(),'A-01-A');
  await log({step:'consent-withdrawn',consent:false,...await snapshot(null,history)});
  const again=await page.evaluate(()=>Date.now());
  await draft().press('Space');
  const a=await verifySaved('A',history,again,old);
  // Observe the existing live region. Do not wrap or delay storage, lock calls or image decoding.
  const change=await status().evaluate(el=>{
    const timeline=window.receipts=[];
    new MutationObserver(()=>timeline.push({text:el.innerText,busy:el.closest('.mq-draft')?.getAttribute('aria-busy')==='true'}))
      .observe(el,{childList:true,characterData:true,subtree:true});
    return Date.now();
  });
  await choose(1,'C');
  const edited=await verifySaved('C',history,change,a);
  const receipts=await page.evaluate(()=>window.receipts);
  assert.deepEqual(receipts,[{text:'正在保存本机进度…',busy:true},{text:'本机已保存进度。同一地址可续答 24 小时。',busy:false}]);
  await log({step:'edit-confirmed',receipts});
  await shot('confirmed');
  await resume('reload',edited,history,'C');

  await swap('rollback','v427',edited,history);
  await inspectHistory(edited,history);
  await resume('resume-edited',edited,history,'C');
  await shot('resumed');

  await swap('return','v431',edited,history);
  await inspectHistory(edited,history,true);
  await resume('resume-edited',edited,history,'C');
  await shot('resumed');
  await press('next-question');
  await finish(2,history);
  await checkHeld('lookup',null,history);
  const after=await share(history);
  assert.deepEqual(after,before);
  await page.goto(site.url+'#history-section');
  await page.locator('#history-container h2').waitFor();
  await inspectHistory(null,history);
  assert.equal(actualDownloads,expectedDownloads);
  assert.equal(actualDownloads,4);
  assert.deepEqual(errors,[]);
  assert.deepEqual(heldCases,['upgrade/practice','return/practice','return/lookup']);
  assert.equal(browser.contexts().length,1);
  assert.equal(page.context().pages().length,1);
  await log({result:'pass',downloads:actualDownloads,cardsIdentical:after,heldCases,errors,...await snapshot(null,history)});
}
try{
  await run();
}catch(error){
  // The public receipt contains no workspace path, URL, raw answer sheet or stack dump.
  const at=error.stack?.match(/rollback\.mjs:(\d+):/u)?.[1];
  const failure={result:'fail',error:error.name,line:at??null,errors};
  if(created)await log(failure);else console.error(JSON.stringify(failure));
  process.exitCode=1;
}finally{
  await browser?.close();
  await site?.close();
}
