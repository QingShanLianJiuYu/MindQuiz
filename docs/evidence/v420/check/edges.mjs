// Node 22, trusted unpacked five-test artifact as argument. No real DOM or persistent storage.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [base]=process.argv.slice(2);
assert.ok(base,'node probe.mjs FIVE');
const read=path=>readFileSync(resolve(base,path));
const hash=buf=>createHash('sha256').update(buf).digest('hex');
const manifest=read('artifact-manifest.json');
const {files,testIds}=JSON.parse(manifest);
for(const f of files){const data=read(f.path);assert.equal(f.bytes,data.length);assert.equal(f.sha256,hash(data));}
const out={manifest:hash(manifest),checkedFiles:files.length,tests:testIds};
const entry=read('js/candidate-entry.js').toString();
const source=entry.replace(/from '(\.\/[^']+)'/g,(_,path)=>"from '"+pathToFileURL(resolve(base,'js',path)).href+"'");
// Keep all production function bodies. Expose event handlers and the current
// attempt only in this process, replacing browser services with local doubles.
const exposed=source+`
export {attemptLifecycle as session, storage, content, view, engine, setCandidateDraft as toggle,
  handleOptionSelect as choose, advanceQuestion as next, draftExitNotice as exitText,
  openTestIntro, showConfirmDialog, goBack, initKeyboardShortcuts as keys, handleCandidateCompleteAction as reportAction, product};
export function start(testId){
  cancelAttempt();
  currentTestData=findTestById(testId);
  openModal();
  startAnswering();
  return attemptLifecycle.current;
}`;
const noop=()=>{};
const classes=new Set();
const panel={
  classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:(...keys)=>keys.forEach(k=>classes.delete(k))},
  setAttribute:noop,removeAttribute:noop,focus:noop,contains:()=>false
};
let receipt,dialog,reportLabel;
let onReturn;
const elem=()=>({querySelector:()=>elem(),addEventListener(type,cb){if(type==='click')onReturn=cb;},textContent:'',dataset:{},setAttribute:noop,removeAttribute:noop,remove:noop,focus:noop,
  after:noop,scrollIntoView:noop,classList:panel.classList});
const label={after:n=>{receipt=n;},parentElement:{querySelector:()=>null}};
const checkbox={...elem(),closest:()=>label};
const modal={
  set innerHTML(html){
    this.markup=html;
    const notice=html.match(/data-candidate-draft-status>([^<]*)</);
    receipt=notice?{...elem(),textContent:notice[1]}:undefined;
    checkbox.checked=html.includes('aria-describedby="candidate-draft-hint" checked');
  },
  get innerHTML(){return this.markup;},
  dataset:{},addEventListener:noop,replaceChildren:noop,contains:()=>true,
  querySelector(sel){
    if(sel==='[data-action="candidate-draft"]')return checkbox;
    if(sel==='[data-candidate-draft-status]')return receipt;
    if(sel==='.mq-share-art')return {isConnected:false};
    if(sel==='.mq-intro-main')return elem();
    if(sel==='.mq-report-heading')return {after(el){reportLabel=el.textContent;}};
    return null;
  },
  querySelectorAll(sel) {
    if(sel==='[data-result-key]')return (app.session.current?.report?.winners??[]).map(w=>({
      dataset:{resultKey:w.key},querySelector:()=>({addEventListener:noop})}));
    return [];
  }
};
function makeElement(tag) {
  if(tag!=='div')return elem();
  const form={...elem(),buttons:{},text:elem(),isConnected:false};
  form.addEventListener=(type,cb)=>{if(type==='click')form.click=cb;};
  form.querySelector=sel=>{
    if(sel==='p')return form.text;
    const key=sel.match(/data-confirm="(\w+)"/)?.[1];
    if(!key)return elem();
    return form.buttons[key]??={...elem(),dataset:{confirm:key},closest:()=>form.buttons[key]};
  };
  form.remove=()=>{ form.isConnected=false;dialog=null; };
  return form;
}
let keyHandler;
globalThis.document={activeElement:null,body:{style:{},appendChild(node){dialog=node;node.isConnected=true;}},
  querySelector:sel=>sel==='.confirm-dialog'?dialog:null,createElement:makeElement,
  addEventListener(type,fn){if(type==='keydown') keyHandler=fn;},
  getElementById:id=>({'test-modal':panel,'modal-content':modal}[id]??null)};
panel.ownerDocument=document;
globalThis.requestAnimationFrame=fn=>fn();
globalThis.location={pathname:'/candidate/',hostname:'offline.invalid',hash:'',search:''};
let routeEvent;
globalThis.window={addEventListener(type,fn){if(type==='popstate')routeEvent=fn;}};
const moves=[],stack=[];
globalThis.history={
  state:null,get length(){return stack.length;},
  pushState(state,_,path){location.pathname=path;this.state=state;stack.push({state,path});},
  go(n){
    moves.push(n);stack.splice(n);
    const {state,path}=stack.at(-1);
    this.state=state;location.pathname=path;routeEvent();
  },
  back(){this.go(-1);},
  replaceState(state,_,path){stack.pop();this.pushState(state,_,path);}
};
const data=new Map();
let quota=false,busy=false,calls=0,denyRemove=false,denyRead=false,gate;
const log=[];
function delayNextLock(){
  assert.equal(gate,undefined);
  gate=Promise.withResolvers();return gate.resolve;
}
globalThis.localStorage={getItem(k){if(denyRead)throw new DOMException('QA','SecurityError');return data.get(k)??null;},
  setItem(k,v){if(quota)throw new DOMException('test','QuotaExceededError');log.push('write');data.set(k,v);},
  removeItem(k){if(denyRemove)throw new DOMException('QA','SecurityError');log.push('clear');data.delete(k);}};
Object.defineProperty(navigator,'locks',{value:{request:async(k,opts,cb)=>{
  calls++;
  assert.equal(opts.ifAvailable,true);assert.equal(opts.mode,'exclusive');
  const pending=gate;gate=undefined;
  if(pending)await pending.promise;
  return cb(busy?null:{name:k});
}}});
const app=await import('data:text/javascript;base64,'+Buffer.from(exposed).toString('base64'));
app.keys();
app.product.routes.mount({openIntro:app.openTestIntro,showCatalog:noop,showMissing:noop});
function start(id){
  quota=busy=denyRead=denyRemove=false;dialog=null;reportLabel='';log.length=0;data.clear();calls=0;receipt=null;classes.clear();moves.length=0;
  stack.length=0;
  history.pushState(null,'','/candidate/');
  app.product.routes.pushIntro(id);
  assert.equal(location.pathname,'/candidate/tests/'+id);
  return app.start(id);
}
async function settled(a){
  await a.draftWrite;
  await new Promise(r=>setTimeout(r,0));
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function waitUntil(predicate){
  for(let n=0;n<100&&!predicate();n++)await sleep(3);
  assert.ok(predicate());
}
async function toggle(enabled,retry=false){
  if(!retry)checkbox.checked=enabled;
  await app.toggle(enabled,retry);
}
async function prepare(id,prior) {
  const a=start(id);
  for(let i=0;i<a.test.questions.length;i++){
    if(i)app.next();
    app.choose(0);
  }
  if(prior)await toggle(true);
  const old=app.storage.readCandidateDraft(a.test).draft?.raw??null;
  assert.equal(!!old,prior);
  return {a,old};
}
async function inject(a,old,state){
  if(state==='deleted')assert.equal(await app.storage.clearCandidateDraft(a.test,{raw:old}),true);
  if(state==='changed'){
    const other={answers:[{questionIndex:0,optionIndex:2}],currentIndex:0};
    assert.equal(await app.storage.writeCandidateDraft(a.test,other,{raw:old}),true);
  }
  const expected=app.storage.readCandidateDraft(a.test).draft?.raw??null;
  quota=state==='quota';denyRead=state==='denied-read';denyRemove=state==='denied-remove';
  busy=state==='busy';log.length=0;
  return expected;
}
const raw=a=>app.storage.readCandidateDraft(a.test).draft?.raw??null;
const snapshot=(old,current)=>current===null?'none':current===old?'original':'different';
async function trial(id,path,state,prior=true){
  const {a,old}=await prepare(id,prior);
  let release,task,expected,retryAttempts,waited,afterExit;
  const retry=path.includes('retry'),clear=path.includes('clear'),exit=path.includes('exit');
  if(retry){
    busy=true;
    if(clear)await toggle(false);
    else {app.choose(1);await settled(a);}
    assert.equal(a.draftEnabled,false);
    assert.match(receipt.textContent,/正忙/);
    assert.equal(raw(a),old);
    busy=false;
    expected=await inject(a,old,state);
    const prev=calls;
    await toggle(!clear,clear);
    retryAttempts=calls-prev;
    if(state==='same'){
      assert.equal(a.draftEnabled,!clear);
      assert.equal(retryAttempts,1);
      if(clear)assert.equal(raw(a),null);
      else assert.equal(app.storage.readCandidateDraft(a.test).draft.answers.at(-1).optionIndex,1);
    }
  } else if(path==='failed-then-submit'){
    if(prior){quota=true;app.choose(1);await settled(a);}
    else {quota=true;await toggle(true);}
    quota=false;
    assert.equal(a.draftEnabled,false);
    expected=await inject(a,old,state);
  } else {
    release=delayNextLock();
    if(clear)task=toggle(false);
    else if(path!=='submit'){
      if(prior)app.choose(1);
      else task=toggle(true);
    }
    if(exit){
      app.showConfirmDialog();
      waited=!!dialog.buttons.exit.disabled;
    }else {
      app.next();
      waited=a.phase==='submitting';
    }
    assert.equal(waited,true);
    assert.equal(gate,undefined);
    expected=await inject(a,old,state);
    release();
    await task;
    await settled(a);
    if(exit){
      await waitUntil(()=>!dialog.buttons.exit.disabled);
      afterExit=dialog.text.textContent;
      assert.doesNotMatch(afterExit,/正在/);
      dialog.click({target:dialog.buttons.cancel,detail:0,timeStamp:10});
      assert.equal(a.phase,'answering');
      assert.equal(dialog,null);
    }
  }
  const savedOnRetry=retry&&a.draftEnabled;
  const beforeSubmit=receipt?.textContent??'';
  if(a.phase==='answering')app.next();
  await waitUntil(()=>a.phase==='complete');
  assert.equal(a.screen,'report');
  assert.equal(reportLabel,a.draftClearWarning??'');
  busy=quota=denyRead=denyRemove=false;
  const current=raw(a);
  const issue=[];
  if(state==='changed'||state==='deleted'){
    if(current!==expected||log.length)issue.push('foreign-draft-touched');
  }
  if(!current&&/已保留/.test(a.reportNotice))issue.push('claims-retention-after-delete');
  if(!current&&reportLabel.includes('可能仍在'))issue.push('conditional-warning-with-no-draft');
  if(!current&&reportLabel.includes('未能清除'))issue.push('clear-warning-with-no-draft');
  if(current&&current===old&&!a.reportNotice&&!reportLabel)issue.push('stale-draft-unmentioned');
  if(current&&current===old&&afterExit?.includes('已保存的本机进度若未改变')&&!clear)issue.push('stale-exit-receipt');
  if(retry&&['changed','deleted'].includes(state)&&savedOnRetry)issue.push('accepted-conflict');
  return {path,state,prior,waited,retryAttempts,afterExit,beforeSubmit,
    operations:log.join(','),final:snapshot(old,current),notice:a.reportNotice,warning:reportLabel,issue};
}
const specs=[];
for(const op of ['save-retry','clear-retry'])for(const state of ['same','changed','deleted'])specs.push([op,state]);
for(const op of ['save-exit','clear-exit','save-submit','clear-submit','submit']){
  for(const state of ['same','busy','changed','deleted','denied-read',op==='save-exit'?'quota':'denied-remove'])specs.push([op,state]);
}
for(const state of ['same','deleted','changed','denied-read'])specs.push(['failed-then-submit',state]);
for(const state of ['same','busy','changed'])specs.push(['save-submit',state,false]);
specs.push(['failed-then-submit','same',false]);
out.cases=[];
let current;
try{
  for(const spec of specs){
    const results=[];
    for(const id of testIds){
      current={id,spec};
      results.push(await trial(id,...spec));
    }
    for(const row of results)assert.deepEqual(row,results[0]);
    out.cases.push({...results[0],tests:results.length});
  }
  out.count=out.cases.length*testIds.length;
  console.log(JSON.stringify(out,null,2));
}catch(e){
  console.error(current,e.name,e.message,e.stack?.split('\n').filter(s=>!s.includes('data:text/')).join('\n'));
  process.exitCode=1;
}
