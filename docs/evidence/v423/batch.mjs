import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const root = resolve(process.argv[2] || '.');
const file = path=>resolve(root,'js',path);
const load = path=>import(pathToFileURL(file(path)));
const storage=await load('productStorage.js');
const {TestEngine}=await load('tests.js');
const {listCandidateTests}=await load('productContent.js');
let text=readFileSync(file('main.js'),'utf8');
const names = ['handleOptionSelect','persistCandidateDraft','stopDraftSaving','showDraftNotice','setCandidateDraft','draftExitNotice'];
const fns=names.map(name=>{
  const start=text.indexOf('function '+name+'(');
  assert.ok(start>0);
  const end=text.indexOf('\n}',start)+2;
  return text.slice(text.slice(start-6,start)==='async '?start-6:start,end);
}).join('\n')+'\nreturn {handleOptionSelect,setCandidateDraft,draftExitNotice};';

async function run(test,mode) {
  const store = new Map();
  let removing=false, lock, busy=false, retry=false;
  globalThis.localStorage={
    getItem:k=>store.get(k)??null,
    setItem:(k,v)=>store.set(k,v),
    removeItem(k){ if(removing && mode.endsWith('denied')) throw Error('denied'); store.delete(k); }
  };
  let queued=false;
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{
    request(k,options,callback){
      assert.deepEqual(options,{mode:'exclusive',ifAvailable:true});
      if(!queued)return callback({});
      return new Promise(resolve=>{lock=()=>resolve(callback(mode==='pending-busy'?null:{}));});
    }
  }}});
  const engine=new TestEngine();
  engine.startTest(test);
  const a={phase:'answering',test,draftCursor:{raw:null},draftEnabled:false};
  const receipt={textContent:'',after:()=>{retry=true;}};
  const label={nextElementSibling:receipt,parentElement:{querySelector:()=>retry?{remove:()=>retry=false}:null}};
  const control={closest:()=>label};
  const group={setAttribute(){busy=true;},removeAttribute(){busy=false;}};
  const modalContent={querySelector(s){return ({'.mq-draft':group,'[data-candidate-draft-status]':receipt,'[data-action="candidate-draft"]':control})[s]||null;},querySelectorAll:()=>[]};
  const env={document:{activeElement:null,createElement:()=>({dataset:{}})},attemptLifecycle:{current:a},engine,product:{storage},modalContent,isCurrentAttempt:v=>v===a,isResearchTest:()=>false};
  const {handleOptionSelect:select,setCandidateDraft:set,draftExitNotice:exit}=new Function(...Object.keys(env),fns)(...Object.values(env));
  const toggle=checked=>set(control.checked=checked);
  function state(){
    return {selected:engine.getSelectedOption(0),retained:storage.readCandidateDraft(test).draft?.answers[0]?.optionIndex??null,
      enabled:a.draftEnabled,busy,reading:!!a.draftWrite,retry,receipt:receipt.textContent,exit:exit(a).message};
  }
  select(0);
  await toggle(true);
  assert.equal(state().retained,0);
  assert.match(receipt.textContent,/已保存/);
  queued=mode.startsWith('pending');
  // A slow host can deschedule the test itself past the release timer.
  // Hold that timer in the active cases only. Keep the overlap assertion.
  let release;
  const timer = globalThis.setTimeout;
  if (mode.startsWith('active')) {
    globalThis.setTimeout = (callback, ms) => {
      assert.equal(ms, 16);
      release = callback;
    };
  }
  try { select(1); } finally { globalThis.setTimeout = timer; }
  if (mode.startsWith('active')) assert.equal(typeof release, 'function');
  const afterChange=state();
  const change=a.draftWrite;
  if(mode.startsWith('settled'))await change;
  // Separate input tasks. When active, user cancellation lands inside the 16ms window.
  if(mode.startsWith('active'))await new Promise(r=>setTimeout(r,3));
  if(queued)await new Promise(r=>setTimeout(r,120));
  removing=true;
  const clearing=toggle(false);
  const shared=change===a.draftWrite;
  if(queued)lock();
  release?.();
  assert.equal(shared,!mode.startsWith('settled'));
  await Promise.all([clearing,change]);
  const final=state();
  const ok=!final.busy&&!final.reading&&(final.retained===null?(!final.retry&&/已清除/.test(final.receipt)):(final.retry&&/未能清除/.test(final.receipt)));
  console.log(JSON.stringify({id:test.id,mode,shared,afterChange,final,ok}));
  return ok;
}
let passed=0,total=0;
for(const test of listCandidateTests()){
  for(const mode of ['settled-clear','settled-denied','active-clear','active-denied','pending-clear','pending-denied','pending-busy']){
    passed+=Number(await run(test,mode));total++;
  }
}
console.error({total,passed,failed:total-passed});
process.exitCode=passed!==total?1:0;
