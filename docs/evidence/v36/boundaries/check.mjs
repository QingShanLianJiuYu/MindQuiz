import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [input,engine,scope,extra]=process.argv.slice(2);
assert.ok(input && ['chromium','webkit'].includes(engine) && ['a','c'].includes(scope) && !extra,
  'Usage: node check.mjs <root with source/,a/,c/> <chromium|webkit> <a|c>');
const req=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const load=name=>import(pathToFileURL(resolve(input,'source/scripts',name+'.mjs')));
const folder=resolve(input,scope);
const manifest=await readFile(resolve(folder,scope==='a'?'artifact-manifest.json':'internal-manifest.json'));
const sha=data=>createHash('sha256').update(data).digest('hex');
const core=['spirit-animal','communication-style','happiness-source','ei-person','meeting-role'];
const privateIds=scope==='c'?['relationship-plans','twilight-station-story']:[];
const key='mindquiz.p02-r01.history';
const log=row=>console.log(JSON.stringify(row));
const server=scope==='a'?await (await load('serve-candidate-artifact')).startCandidateArtifact({root:folder})
  : await (await load('serve-internal-candidate')).startInternalCandidate(folder,{profile:'v32'});
let browser;
try {
  assert.equal(new URL(server.origin).hostname,'127.0.0.1');
  const catalog=server.origin+'/candidate/';
  const {getCandidateTest}=await import(pathToFileURL(resolve(folder,'js/productContent.js')));
  const banks=core.map(getCandidateTest);
  assert.deepEqual(banks.map(t=>Object.keys(t.results).length),[12,4,4,4,5]);
  const actions=banks.flatMap(t=>Object.values(t.results).map(x=>x.action));
  assert.ok(actions.every(x=>typeof x==='string'&&x.trim()));
  const fox=getCandidateTest(core[0]);
  const record=(test,id)=>({
    testId:test.id,testName:test.name,version:{...test.versions},
    winners:[{key:id,name:test.results[id].name}],completedAt:'2026-12-01T12:00:00.000Z'
  });
  const f=()=>record(fox,'fox');
  browser=await req('playwright')[engine].launch();
  const context=await browser.newContext({
    viewport:{width:320,height:568},reducedMotion:'reduce',serviceWorkers:'block'
  });
  context.setDefaultTimeout(10000);
  const blocked=[],errors=[],downloads=[],dialogs=[];
  await context.route('**/*',route=>{
    const r=route.request();
    if(new URL(r.url()).origin===server.origin && r.method()==='GET')return route.continue();
    blocked.push(r.method());
    return route.abort();
  });
  const page=await context.newPage(), writer=await context.newPage();
  for(const tab of [page,writer]){
    tab.on('pageerror',error=>errors.push(error.name));
    tab.on('download',()=>downloads.push('download'));
    tab.on('dialog',async d=>{dialogs.push(d.type());await d.dismiss()});
  }
  // Seed from a different tab. On the reading page, preserve native methods except
  // for one intentional read fault and count even writes that restore old bytes.
  await page.addInitScript(historyKey=>{
    const meter=window.mqHistoryProbe={changes:0,writes:0,fail:false,denials:0};
    window.addEventListener('storage',e=>{if(e.key===historyKey)meter.changes++;});
    const read=Storage.prototype.getItem;
    Storage.prototype.getItem=function(name){
      if(meter.fail && this===localStorage && name===historyKey){
        meter.denials++;
        throw new DOMException('Synthetic history read failure','SecurityError');
      }
      return read.call(this,name);
    };
    for(const method of ['setItem','removeItem','clear']){
      const original=Storage.prototype[method];
      Storage.prototype[method]=function(...args){
        meter.writes++;
        return original.apply(this,args);
      };
    }
  },key);
  const entry='[data-action="candidate-history"]';
  const reader=page.locator('#modal-content .mq-history-reader');
  const button=reader.locator('[data-history-practice]');
  const modal=page.locator('#modal-content');
  const forbidden=modal.locator('[data-action="candidate-share"],[data-action="candidate-download"],[data-answer],[data-option-id],[data-result-key],[data-report-block="evidence"]');
  for(const tab of [writer,page]){
    await tab.goto(catalog);
    await tab.locator('#history-container h2').waitFor();
    assert.deepEqual(await tab.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  }
  await page.bringToFront();
  const historyState=await page.evaluate(()=>history.state);
  log({scope,engine,version:browser.version(),node:process.version,playwright:req('playwright/package.json').version,
    manifest:sha(manifest),actionDigest:sha(JSON.stringify(actions))});
  let sequence=0;
  const misses=[],unexpected=[],singleCounts={},denied=[];
  const issue=(name,why)=>misses.push(name+':'+why);
  async function open(rows){
    ++sequence;
    // Different timestamps guarantee a genuine storage event on repeated fixtures.
    const data=rows.map(row=>({...row,completedAt:new Date(Date.parse(row.completedAt)+sequence*1000).toISOString()}));
    const raw=JSON.stringify(data);
    await writer.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key,raw});
    await page.waitForFunction(n=>window.mqHistoryProbe.changes>=n,sequence);
    const entries=page.locator('#history-container '+entry);
    await entries.first().waitFor();
    assert.equal(await entries.first().getAttribute('data-record-id'),rows[0].testId);
    await entries.first().press('Enter');
    await reader.waitFor();
    assert.equal(await forbidden.count(),0);
    assert.ok(!(await reader.innerText()).includes(fox.results.fox.action),'Practice visible before activation');
    return raw;
  }
  async function close(raw){
    assert.equal(await forbidden.count(),0);
    assert.equal(page.url(),catalog);
    assert.deepEqual(await page.evaluate(()=>history.state),historyState);
    await modal.locator('[data-action="close-modal"]').first().press('Enter');
    await reader.waitFor({state:'detached'});
    const state=await page.evaluate(key=>[localStorage.getItem(key),localStorage.length,sessionStorage.length,window.mqHistoryProbe.writes],key);
    assert.deepEqual(state,[raw,1,0,0],'Storage changed while opening or closing history');
  }
  for(const test of banks){
    singleCounts[test.id]=0;
    for(const [id,result] of Object.entries(test.results)){
      const label=test.id+'/'+id;
      const raw=await open([record(test,id)]);
      const before=await reader.innerText();
      const n=await button.count();
      if(n!==1)issue(label,'buttons='+n);
      else if(before.includes(result.action))issue(label,'not collapsed');
      else {
        await button.click();
        const text=await reader.innerText();
        if(!text.includes(result.action))issue(label,'action differs');
        else if(actions.some(action=>action!==result.action && text.includes(action)))issue(label,'unrelated action');
        else singleCounts[test.id]++;
      }
      await close(raw);
    }
  }
  const count=Object.values(singleCounts).reduce((a,b)=>a+b,0);
  log({singleCounts,passed:count,expected:29,examples:misses.slice(0,2)});
  const wrong=(label,mutate)=>{
    const row=f();mutate(row);
    return [label,[row]];
  };
  const invalid=[
    wrong('test-name',r=>r.testName+='旧'),
    ...['content','scoring','report'].map(axis=>wrong('version-'+axis,r=>r.version[axis]+='-old')),
    wrong('unknown-key',r=>r.winners[0].key='missing'),
    wrong('mismatched-key',r=>r.winners[0].key='wolf'),
    wrong('mismatched-name',r=>r.winners[0].name='旧名称'),
    wrong('duplicate-key',r=>r.winners.push({...r.winners[0]})),
    wrong('mixed-tie',r=>r.winners.push({key:'wolf',name:'旧名称'})),
    ['duplicate-summary',[f(),f()]],
    ['conflicting-summary',[f(),record(fox,'wolf')]],
    ...privateIds.map(id=>{const t=getCandidateTest(id);return [id,[record(t,Object.keys(t.results)[0])]];})
  ];
  for(const [label,rows] of invalid){
    const raw=await open(rows);
    if(await button.count()!==0 || (await reader.innerText()).includes(getCandidateTest(rows[0].testId).results[rows[0].winners[0].key]?.action??fox.results.fox.action)){
      unexpected.push(label);
    }else denied.push(label);
    await close(raw);
  }
  log({denied,unexpected});
  const raw=await open([f()]);
  let fault='no-control';
  if(await button.count()===1){
    await page.evaluate(()=>{window.mqHistoryProbe.fail=true});
    try {
      await button.click();
      const denials=await page.evaluate(()=>window.mqHistoryProbe.denials);
      const visible=(await modal.innerText()).includes(fox.results.fox.action);
      fault=visible?'stale-action-visible':!denials?'not-rechecked':'blocked';
    }finally{await page.evaluate(()=>{window.mqHistoryProbe.fail=false});}
  }
  await close(raw);
  const meter=await page.evaluate(()=>window.mqHistoryProbe);
  const passed=count===29 && !unexpected.length && fault==='blocked' && !meter.writes &&
    !errors.length && !downloads.length && !dialogs.length && !blocked.length;
  log({fault,readFaults:meter.denials,fixtures:sequence,readerWrites:meter.writes,errors,downloads,dialogs,blocked,passed});
  if(!passed)process.exitCode=1;
  await context.close();
} finally {
  await browser?.close();
  await server.close();
}
