import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const [v32,radio,out,engine]=process.argv.slice(2);
const load=file=>import(pathToFileURL(resolve(file)));
const {startContentInspector}=await load('scripts/serve-content-inspector.mjs');
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const {TestEngine}=await load('js/tests.js');
const {toTest}=await load('scripts/content-workbench/contract.js');
const {buildCandidateReport}=await load('js/productContent.js');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const log=data=>console.log(JSON.stringify(data));
const raw=resolve('scripts/content-workbench/examples/rain-radio.json');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const bytes=await readFile(raw);
const draft=JSON.parse(bytes);
const registration=await readFile(resolve(radio,'internal-manifest.json'));
const manifest=JSON.parse(registration);
assert.equal(manifest.registration.source.draftSha256,hash(bytes));
assert.equal(manifest.files.find(x=>x.path==='js/tests.js').sha256,hash(await readFile('js/tests.js')));
log({engine,source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),v32:hash(await readFile(resolve(v32,'internal-manifest.json'))),radio:hash(registration),raw:hash(bytes)});

// Independently transcribed from internal-review.md, never derived from the scorer.
const matrix=['312','123','231','213','132','321'];
const keys=['r1','r2','r3'];
function oracle(pattern){
  const numbers=keys.map(()=>0);
  const rows={r1:[],r2:[],r3:[]};
  for(const [i,digit] of [...pattern].entries()){
    const j=Number(matrix[i][Number(digit)-1])-1;
    numbers[j]++;
    rows[keys[j]].push('q'+(i+1)+'-o'+digit);
  }
  const max=Math.max(...numbers);
  const win=keys.filter((k,i)=>numbers[i]===max);
  const near=keys.filter((k,i)=>win.length===1 && numbers[i]>0 && numbers[i]===max-1);
  return {numbers,win,near,rows};
}
const test=toTest(draft);
const counts={};
let close=0;
for(let i=0;i<729;i++){
  const pattern=[...i.toString(3).padStart(6,'0')].map(n=>String(+n+1)).join('');
  const expected=oracle(pattern);
  const scorer=new TestEngine();
  scorer.startTest(test);
  for(const [j,digit] of [...pattern].entries()) assert.ok(scorer.selectAnswer(j,+digit-1));
  const result=scorer.calculateResult();
  const report=buildCandidateReport(test,result,scorer.answers);
  assert.deepEqual(keys.map(k=>result.allScores.find(x=>x.key===k).score),expected.numbers);
  assert.deepEqual(report.winners.map(x=>x.key),expected.win);
  assert.deepEqual((report.near??[]).map(x=>x.key),expected.near);
  counts[expected.win.join('+')]=(counts[expected.win.join('+')]??0)+1;
  if(expected.near.length)close++;
}
log({theoretical:729,counts,close,matrix,comparison:'engine totals + report directions vs independent option matrix'});
const site=await startContentInspector({profile:'v32',directory:resolve(v32)});
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const viewport={width:1160,height:890};
const page=await browser.newPage({viewport,reducedMotion:'reduce',locale:'zh-CN'});
const errors=[],dialogs=[],downloads=[],requests=[],checked=[];
let accept=false;
const at=name=>page.locator(name);
const action=name=>at('[data-action="'+name+'"]').first();
const title=at('[data-path="name"]');
const updatedAction='把巷口和河边各写成一句话，交换顺序，再读给朋友听。';
const item='[data-path="results.r1.action"]';
const preview=()=>at('[data-preview-revision]').getAttribute('data-preview-revision');
const state=()=>page.evaluate(()=>({
  stage:document.querySelector('#session').hidden?'editor':'preview',
  revision:document.querySelector('[data-preview-revision]')?.dataset.previewRevision,
  status:document.querySelector('#status').textContent,
  question:document.querySelector('[data-quiz-current]')?.textContent,
  answered:document.querySelector('[data-quiz-answered]')?.textContent,
  selected:document.querySelector('[aria-pressed=true][data-option-index]')?.dataset.optionId,
  hint:document.querySelector('#candidate-question-hint')?.innerText
}));
const report=async pattern=>{
  const expected=oracle(pattern);
  const win=await at('[data-result-key]').evaluateAll(rows=>rows.map(n=>n.dataset.resultKey));
  const near=await at('[data-near-key]').evaluateAll(rows=>rows.map(n=>n.dataset.nearKey));
  assert.deepEqual(win,expected.win);
  assert.deepEqual(near,expected.near);
  const evidence={};
  for(const key of [...win,...near]){
    const box=at('[data-result-key="'+key+'"],[data-near-key="'+key+'"]');
    evidence[key]=await box.locator('[data-option-id]').evaluateAll(items=>items.map(n=>n.dataset.optionId));
    assert.deepEqual(evidence[key],expected.rows[key].slice(0,2));
  }
  assert.equal(await at('[data-result-key="r1"] [data-report-block="action"] p').innerText(),updatedAction);
  assert.equal(await at('[data-action=candidate-save],[data-action=candidate-share],[data-action=open-recommend]').count(),0);
  log({pattern,expectedTotals:expected.numbers,win,near,evidence,editedAction:true,revision:await preview()});
};
const shot=async name=>{
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const file=engine+'-'+name+'.png';
  const image=await page.screenshot({path:resolve(out,file),animations:'disabled'});
  log({file,sha256:hash(image),viewport:page.viewportSize()});
};
const reload=async allow=>{
  accept=allow;
  const start=dialogs.length;
  let completed=true;
  try{await page.reload({timeout:allow?10000:3200});}
  catch(err){
    if(allow||dialogs[start]?.type!=='beforeunload'||!/ERR_ABORTED|cancelled|canceled|interrupted|Timeout/i.test(err.message))throw err;
    completed=false;
  }
  await page.waitForTimeout(120);
  const events=dialogs.slice(start);
  const retained=await at('#session').isVisible();
  log({reload:{allow,completed,events,retained},after:await state()});
  accept=false;
  return retained;
};
try{
  log({browser:browser.version(),viewport});
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',async d=>{dialogs.push({type:d.type(),accept,body:d.type()==='confirm'?d.message():undefined});await (accept?d.accept():d.dismiss());});
  page.on('download',()=>downloads.push(1));
  page.on('request',r=>{
    const url=new URL(r.url());
    if(url.origin!==site.origin || r.method()!=='GET')errors.push('unexpected request');
    requests.push(url.pathname);
  });
  page.on('response',r=>{
    const file=new URL(r.url()).pathname;
    if(!r.ok())errors.push(file);
    if(file==='/content-workbench/runtime.js'||file==='/content-workbench/editor.js'||file==='/js/tests.js') {
      const src=file.startsWith('/content-workbench')?'scripts'+file:file.slice(1);
      checked.push(Promise.all([r.body(),readFile(src)]).then(([res,source])=>{
        assert.equal(hash(res),hash(source));
        if(!file.endsWith('/editor.js'))assert.equal(hash(res),manifest.files.find(x=>x.path===file.substring(1).replace('content-workbench/','internal/')).sha256);
        return [file,hash(res)];
      }));
    }
  });
  await page.goto(site.origin+'/content-workbench/');
  await at('#import-file').setInputFiles(raw);
  await title.waitFor();
  await title.fill('雨停前的城市声音 · 河边');
  await at('#results').click();
  await at(item).fill(updatedAction);
  await at('#preview').click();
  await action('start-test').waitFor();
  assert.equal(await preview(),'2');
  assert.match((await state()).status,/尚未导出/);
  await action('start-test').press('Enter');
  const first=await state();
  assert.doesNotMatch(first.hint,/上一题/);
  assert.match(first.hint,/后退/);
  await page.keyboard.press('1');
  await action('next-question').press('Enter');
  const second=await state();
  assert.match(second.hint,/上一题/);
  assert.equal(await at('.mq-options').getAttribute('aria-describedby'),'candidate-question-hint');
  const synthetic=await at('[data-quiz-heading]').evaluate(el=>{
    const events=[];
    for(const args of [{key:'1',keyCode:229},{key:'3',isComposing:true},{key:'1',repeat:true},{key:'3',metaKey:true},{key:'Backspace',consumed:true},{key:'Escape',keyCode:229}]){
      const e=new KeyboardEvent('keydown',{...args,cancelable:true,bubbles:true});
      if(args.consumed)e.preventDefault();
      el.dispatchEvent(e);
      events.push([e.key,e.defaultPrevented]);
    }
    return events;
  });
  await page.keyboard.press('Control+2');
  await page.keyboard.press('9');
  assert.deepEqual(await state(),second);
  await page.keyboard.press('1');
  await page.keyboard.press('Backspace');
  assert.equal((await state()).selected,'q1-o1');
  await page.keyboard.press('2');
  await action('next-question').press('Enter');
  const corrected=await state();
  assert.equal(corrected.selected,'q2-o1');
  assert.equal(corrected.answered,'2');
  await action('go-back').press('Enter');
  assert.equal((await state()).selected,'q1-o2');
  await action('next-question').press('Enter');
  await page.keyboard.press('Escape');
  assert.deepEqual(await state(),corrected);
  assert.equal(dialogs.length,1);
  assert.match(dialogs[0].body,/退出会清除/);
  log({first:first.hint,second:second.hint,synthetic,otherIgnored:['Control+2','9'],unansweredPreserved:true,corrected,cancelDiscard:dialogs[0]});
  await shot('corrected');
  await at('#pause-preview').press('Enter');
  await at('#basics').click();
  await title.click();
  await title.press('End');
  await title.pressSequentially('123');
  await title.press('ArrowLeft');
  await title.press('Backspace');
  const changed='雨停前的城市声音 · 河边13';
  assert.equal(await title.inputValue(),changed);
  assert.match((await state()).status,/草稿 v3 · 有未保存修改/);
  assert.equal((await state()).selected,'q2-o1');
  log({paused:await state(),input:changed,typed:'123 ArrowLeft Backspace'});
  await title.evaluate(el=>el.scrollIntoView({block:'center'}));
  await shot('pending');
  await at('#resume-preview').press('Enter');
  assert.equal((await state()).revision,'2');
  assert.equal((await state()).selected,'q2-o1');
  for(let i=2;i<=6;i++){
    if(i!==2) await page.keyboard.press('1');
    await action('next-question').press('Enter');
  }
  await report('211111');
  await at('[data-result-key=r1] [data-report-block=action]').evaluate(el=>el.scrollIntoView({block:'center'}));
  await shot('edited-action');
  await action('restart-test').click();
  for(let i=0;i<6;i++){await page.keyboard.press('1');await action('next-question').press('Enter');}
  await report('111111');
  await at('#pause-preview').click();
  await at('#preview').click();
  await at('#editor:not([inert])').waitFor();
  assert.equal(dialogs.length,2);
  assert.match(dialogs[1].body,/清除暂存的旧答卷/);
  assert.equal(await title.inputValue(),changed);
  assert.match((await state()).status,/待导出核对的快照 v2、v3/);
  await at('#resume-preview').press('Enter');
  assert.equal(await preview(),'2');
  assert.equal(await at('[data-result-key]').count(),3);
  await page.keyboard.press('Escape');
  assert.equal(await title.inputValue(),changed);
  assert.equal(await at('#history option').count(),3);
  await at('#preview').press('Enter');
  await action('start-test').click();
  assert.equal(await preview(),'3');
  await page.keyboard.press('2');
  accept=true;
  await page.keyboard.press('Escape');
  accept=false;
  assert.equal(dialogs.length,3);
  assert.equal(await title.inputValue(),changed);
  assert.equal(await at('[data-option-index]').count(),0);
  assert.equal(await at('#resume-preview').isVisible(),false);
  await at('#results').click();
  assert.equal(await at(item).inputValue(),updatedAction);
  log({replaceCancelled:dialogs[1],oldTiedRetained:true,exitConfirmed:dialogs[2],snapshots:await at('#history option').allTextContents(),afterExit:await state(),editsRetained:true});
  await at('#preview').click();
  await action('start-test').click();
  await page.keyboard.press('3');
  const before=await state();
  const retained=await reload(false);
  if(retained){
    assert.deepEqual(before,await state());
    assert.equal(dialogs.at(-1).type,'beforeunload');
    assert.equal(await reload(true),false);
  }
  await at('#welcome').waitFor();
  assert.equal(await at('#history option').count(),0);
  assert.equal(await at('[data-option-index]').count(),0);
  const stores=await page.evaluate(()=>[localStorage.length,sessionStorage.length]);
  assert.deepEqual(stores,[0,0]);
  assert.deepEqual(await page.context().cookies(),[]);
  assert.deepEqual(downloads,[]);
  assert.deepEqual(errors,[]);
  const resources=Object.fromEntries(await Promise.all(checked));
  assert.equal(Object.keys(resources).length,3);
  log({result:'pass',beforeUnloadOffered:retained,afterReload:'welcome',stores,requests:requests.length,resources,errors,downloads});
}finally{await browser.close();await site.close();}
