import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';

const [artifact,source,count='8',...extra]=process.argv.slice(2);
const rounds=Number(count);
assert.ok(artifact && source && !extra.length && Number.isInteger(rounds) && rounds>0 && rounds<=100,
  'Usage: node simultaneous.mjs <standalone A artifact> <source checkout> [rounds=8]');
const root=resolve(artifact);
const {startCandidateArtifact}=await import(pathToFileURL(resolve(source,'scripts/serve-candidate-artifact.mjs')));
const server=await startCandidateArtifact({root});
const require=createRequire(process.env.QA_BROWSER_DIR?resolve(process.env.QA_BROWSER_DIR,'package.json'):import.meta.url);
const {chromium,webkit}=require('playwright');
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium;
const executablePath=engine===webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE;
const url=server.origin+'/candidate/tests/spirit-animal';
const draftKey='mindquiz.p02-r01.draft.spirit-animal';
const digest=createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex');
const log=row=>console.log(JSON.stringify(row));
const pages=['page1','page2'];
const control=(p,name)=>p.locator('#modal-content [data-action="'+name+'"]');
const read=p=>p.evaluate(key=>localStorage.getItem(key),draftKey);
const selected=p=>p.locator('[data-option-id][aria-pressed=true]').getAttribute('data-option-id');
const rounded=ms=>Math.round(ms*1000)/1000;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function prepare(p,index) {
  await p.goto(url);
  await control(p,'start-test').press('Enter');
  await p.locator('[data-option-index]').nth(index===0?0:3).press('Enter');
  const box=control(p,'candidate-draft');
  await box.scrollIntoViewIfNeeded();
  assert.equal(await box.isChecked(),false);
  assert.ok(await read(p)===null,'Unexpected draft before the first opt-in');
  return selected(p);
}

// No injected answer, storage, timer or application handlers. HTMLElement.click is untrusted.
// Observe the initial message inside the page and the later message after storage events.
async function trigger(p,deadline) {
  return p.evaluate(({deadline,key})=>new Promise(resolve=>{
    const box=document.querySelector('[data-action="candidate-draft"]');
    const now=()=>performance.timeOrigin+performance.now();
    const ms=()=>Math.round((now()-deadline)*1000)/1000;
    const messages=[],events=[];
    const status=()=>{
      const text=[...document.querySelectorAll('.mq-question-body [role="status"]')].map(n=>n.textContent).join(' ');
      const saved=/本机已保存进度|进度已保存|进度已保留/.test(text)&&!/其他页面|暂停|未保存|无法|失败/.test(text);
      const kind=!text?'empty':saved?'saved':/其他页面|更新|冲突|变化/.test(text)?'changed':/无法|未能|失败|不能/.test(text)?'failed':'other';
      return {checked:box.checked,kind,saved};
    };
    const observe=()=>{
      const next=status(),prev=messages.at(-1);
      if(!prev||next.checked!==prev.checked||next.kind!==prev.kind)messages.push({...next,at:ms()});
      return next;
    };
    const recorder=new MutationObserver(observe);
    recorder.observe(document.querySelector('.mq-question-body'),{childList:true,subtree:true,characterData:true});
    const onStorage=e=>{if(e.key===key)events.push({at:ms(),operation:e.newValue===null?'remove':e.oldValue===null?'create':'replace'});};
    window.addEventListener('storage',onStorage);
    const sample={armed:ms(),events,messages};
    box.addEventListener('click',event=>{sample.begin=ms();sample.trusted=event.isTrusted;},{once:true,capture:true});
    const fire=()=>{
      const until=deadline-now();
      if(until>0){setTimeout(fire,Math.floor(until));return;}
      box.click();
      sample.end=ms();
      sample.initial=observe();
      setTimeout(()=>{
        sample.settled=observe();
        recorder.disconnect();
        window.removeEventListener('storage',onStorage);
        resolve(sample);
      },220);
    };
    fire();
  }),{deadline,key:draftKey});
}

async function run(browser,round){
  const ctx=await browser.newContext({viewport:{width:375,height:812}});
  ctx.setDefaultTimeout(4000);
  try{
    const tabs=await Promise.all(pages.map(()=>ctx.newPage()));
    const errors=[];
    for(const p of tabs)p.on('pageerror',e=>errors.push(e.name));
    const choices=await Promise.all(tabs.map(prepare));
    assert.ok(choices[0]&&choices[1]&&choices[0]!==choices[1],'Need distinct actual selections');
    const clocks=await Promise.all(tabs.map(p=>p.evaluate(()=>performance.timeOrigin+performance.now())));
    const deadline=Math.ceil(Math.max(...clocks))+160;
    const samples=await Promise.all(tabs.map(tab=>trigger(tab,deadline)));
    assert.ok(samples.every(s=>Number.isFinite(s.begin)&&!s.trusted),'Did not record both DOM click events');
    const [a,b]=samples;
    const reader=await ctx.newPage();
    await reader.goto(url);
    await reader.locator('[data-action="start-test"],[data-action="resume-test"]').first().waitFor();
    const initial=await Promise.all([...tabs,reader].map(read));
    const owner=raw=>{
      if(!raw)return 'none';
      const ids=Object.values(JSON.parse(raw).choices);
      return ids.length===1?pages[choices.indexOf(ids[0])]||'unknown':'unknown';
    };
    const final=owner(initial[2]);
    let resumed='none';
    if(await control(reader,'resume-test').count()){
      await control(reader,'resume-test').press('Enter');
      resumed=pages[choices.indexOf(await selected(reader))]||'unknown';
    }
    await sleep(30);
    const stable=await Promise.all([...tabs,reader].map(read));
    const sameBytes=[...initial,...stable].every(value=>value===initial[2]);
    const row={event:'round',round,deadlineEpochMs:deadline,skewMs:rounded(Math.abs(a.begin-b.begin)),
      first:a.begin===b.begin?'tie':a.begin<b.begin?'page1':'page2',
      intervalsOverlap:Math.max(a.begin,b.begin)<Math.min(a.end,b.end),
      samples,claimedBoth:samples.every(s=>s.messages.some(m=>m.saved)),
      settledBoth:samples.every(s=>s.settled.saved),checkedBoth:samples.every(s=>s.settled.checked),
      pageViews:initial.map(owner),final,resumed,sameBytes,errors};
    log(row);
    assert.ok(!errors.length&&sameBytes&&pages.includes(final)&&final===resumed,'Unable to confirm one stable draft on a third page');
    return row;
  }finally{await ctx.close();}
}
let browser;
try{
  browser=await engine.launch({executablePath});
  log({event:'setup',engine:engine.name(),version:browser.version(),digest,rounds,viewport:[375,812],timing:'performance.timeOrigin + performance.now(), milliseconds relative to a common deadline',trigger:'HTMLElement.click()',observeMs:220});
  const records=[];
  for(let i=1;i<=rounds;i++){
    try{records.push(await run(browser,i));}
    catch(e){process.exitCode=1;log({event:'observation-error',round:i,type:e.name,location:e.stack?.split('\n').find(line=>line.includes('simultaneous.mjs:'))?.match(/simultaneous\.mjs:\d+:\d+/)?.[0]});}
  }
  const count=key=>records.filter(r=>r[key]).length;
  log({event:'summary',rounds,observed:records.length,claimedBoth:count('claimedBoth'),settledBoth:count('settledBoth'),checkedBoth:count('checkedBoth'),
    intervalsOverlap:count('intervalsOverlap'),withinOneMs:records.filter(r=>r.skewMs<=1).length,
    skewMs:records.map(r=>r.skewMs).sort((a,b)=>a-b),owners:Object.fromEntries(pages.map(name=>[name,records.filter(r=>r.final===name).length]))});
}finally{await browser?.close();await server.close();}
