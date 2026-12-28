// Run on a trusted five-test artifact. Exercise the actual UI handlers and storage implementation.
// Only the DOM, storage, locks, and delivery timing are substituted. No browser or files modified.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {setImmediate as task} from 'node:timers/promises';
const root=resolve(process.argv[2]);
const read=p=>readFileSync(resolve(root,p));
const sha=raw=>createHash('sha256').update(raw).digest('hex');
const raw=read('artifact-manifest.json'),manifest=JSON.parse(raw);
for(const f of manifest.files){const data=read(f.path);assert.equal(data.length,f.bytes);assert.equal(sha(data),f.sha256);}
const load=name=>import(pathToFileURL(resolve(root,'js/'+name+'.js')));
const storage=await load('productStorage');
const {getCandidateTest}=await load('productContent');
const {TestEngine}=await load('tests');
const entry=read('js/candidate-entry.js').toString();
const handlers=['handleOptionSelect','persistCandidateDraft','stopDraftSaving','showDraftNotice','setCandidateDraft','draftExitNotice'];
const code=handlers.map(n=>{
  const at=entry.indexOf('function '+n+'(');assert(at>=0);
  return entry.slice(entry.slice(at-6,at)==='async '?at-6:at,entry.indexOf('\n}',at)+2);
}).join('\n')+'\nreturn {handleOptionSelect,setCandidateDraft,draftExitNotice};';
const later=()=>{let open;const gate=new Promise(done=>open=done);return {gate,open};};
const timer=globalThis.setTimeout;
const nativeTimer=process.argv.includes('--real-time');
async function run(id,timing,mode){
  const test=getCandidateTest(id),engine=new TestEngine();engine.startTest(test);
  const a={test,phase:'answering',draftEnabled:false,draftCursor:{raw:null}};
  let retry=false,working=false,stored=null,deny='',holder=null,wait=null,delay=null;
  const ops=[];
  const data={getItem(){return stored},setItem(k,v){
    if(deny==='write'){deny='';ops.push('denied-write');throw new DOMException('once','QuotaExceededError');}
    ops.push('write');stored=v;
  },removeItem(){
    if(deny==='clear'){deny='';ops.push('denied-clear');throw new DOMException('once','SecurityError');}
    ops.push('clear');stored=null;
  }};
  globalThis.localStorage=data;
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:async(k,opts,fn)=>{
    assert.deepEqual(opts,{mode:'exclusive',ifAvailable:true});
    if(wait)await wait.gate;
    return fn(holder==='other'?null:{name:k});
  }}}});
  // In the deterministic run, pause only the normal lock-release timer. Deliver
  // each input on a distinct task. The real-time run leaves the timer unmodified.
  if(!nativeTimer)globalThis.setTimeout=(fn,ms,...rest)=>{
    if(ms!==16||!delay)return timer(fn,ms,...rest);
    const block=delay;block.paused=true;
    return block.gate.then(fn);
  };
  const notice={textContent:'',after:()=>retry=true};
  const label={nextElementSibling:notice,parentElement:{querySelector:()=>retry?{remove(){retry=false;}}:null}};
  const check={closest:()=>label};
  const elem={setAttribute:()=>working=true,removeAttribute:()=>working=false};
  const modalContent={querySelectorAll:()=>[],querySelector:s=>({'.mq-draft':elem,'[data-candidate-draft-status]':notice,'[data-action="candidate-draft"]':check})[s]};
  const scope={document:{activeElement:null,createElement:()=>({dataset:{}})},attemptLifecycle:{current:a},modalContent,product:{storage},isCurrentAttempt:r=>r===a,engine};
  const {handleOptionSelect:choose,setCandidateDraft:set,draftExitNotice:exit}=new Function(...Object.keys(scope),code)(...Object.values(scope));
  const toggle=b=>set(check.checked=b);
  choose(0);await toggle(true);const original=stored;assert(original);
  ops.length=0;
  if(timing==='pending')wait=later();
  if(timing==='active')delay=later();
  if(mode==='busy')holder='other';
  choose(1);
  const p=a.draftWrite;
  await task();
  if(timing==='active'&&!nativeTimer)assert(delay.paused);
  if(timing==='settled')await p;
  if(mode==='denied-save-off'){
    deny='write';choose(2);await task();
  }
  if(mode==='denied-off-on')deny='clear';
  const clear=toggle(false);await task();
  let saving;
  const finalOn=mode.endsWith('-on');
  if(finalOn){
    choose(2);await task();saving=toggle(true);
  }
  let external;
  if(mode.startsWith('other-')){
    const row=JSON.parse(original);
    row.choices[test.questions[0].id]=test.questions[0].options[3].id;
    external=mode.endsWith('removed')?null:JSON.stringify(row);
    stored=external;
  }
  const shared=a.draftWrite===p;
  if(wait)wait.open();
  if(delay)delay.open();
  await Promise.all([p,clear,saving]);await task();
  globalThis.setTimeout=timer;
  const reload=storage.readCandidateDraft(test).draft;
  const selected=engine.getSelectedOption(0);
  const retained=reload?.answers[0].optionIndex??null;
  const receipt=notice.textContent;
  const exitMessage=exit(a).message;
  const unresolved=working||!!a.draftWrite||receipt.includes('正在');
  const issue=[];
  if(unresolved)issue.push('unsettled');
  if(mode.startsWith('other-')){
    if(stored!==external||ops.length)issue.push('other-page-touched');
  }else if(mode==='busy'){
    if(stored!==original||!retry||!receipt.includes('正忙'))issue.push('busy');
  }else if(finalOn){
    if(retained!==selected||!a.draftEnabled||!check.checked)issue.push('latest-save-not-applied');
  }else if(retained!==null)issue.push('latest-removal-not-applied');
  if(receipt.includes('已清除')&&stored!==null)issue.push('false-clear');
  if(receipt.includes('已保存')&&retained!==selected)issue.push('false-save');
  return {timing,mode,shared,selected,retained,consent:finalOn,checked:check.checked,enabled:a.draftEnabled,retry,ops,receipt,exit:exitMessage,issue};
}
const plans=[];
for(const t of ['active','pending'])for(const m of ['off','off-on'])plans.push([t,m]);
for(const m of ['denied-save-off','denied-off-on'])plans.push(['active',m]);
for(const m of ['other-changed','other-removed','busy'])plans.push(['pending',m]);
const cases=[];
for(const [timing,mode] of plans){
  const rows=[];
  for(const id of manifest.testIds)rows.push(await run(id,timing,mode));
  if(!nativeTimer)for(const row of rows)assert.deepEqual(row,rows[0]);
  cases.push({tests:rows.length,overlapping:rows.filter(r=>r.shared).length,affected:rows.filter(r=>r.issue.length).length,...rows[0]});
}
const results={manifest:sha(raw),node:process.version,realTimer:nativeTimer,tests:manifest.testIds,cases};
console.log(JSON.stringify(results,null,2));
