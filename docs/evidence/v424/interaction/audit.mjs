// Independent Node review of the five-item team report.
// node audit.mjs <tree-or-built-five> > result.json
// No browser. The lightweight selector adapter reads the actual generated markup.
// Events exercise the product change listener. Clipboard writes are local stubs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync,readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

assert(process.argv[2]);
const root=resolve(process.argv[2]);
const sha=file=>createHash('sha256').update(readFileSync(resolve(root,file))).digest('hex');
const files=['tests','productContent','productTeamContent','productView','productReportPresentation','productShare','productStorage'];
const hashes=()=>Object.fromEntries(files.map(f=>[f,sha('js/'+f+'.js')]));
const source=hashes();
const mf=['artifact-manifest.json','internal-manifest.json'].find(f=>existsSync(resolve(root,f)));
const manifest=mf?sha(mf):null;
globalThis.window={getSelection:()=>null,matchMedia:()=>({matches:false,addEventListener(){}})};
const load=file=>import(pathToFileURL(resolve(root,'js/'+file+'.js')));
const {getCandidateTest,buildCandidateReport,listCandidateTests}=await load('productContent');
const {TestEngine}=await load('tests');
const {createCandidateReportPresentation}=await load('productReportPresentation');
const quiz=getCandidateTest('meeting-role');
assert.equal(quiz.versions.report,'meeting-role-p03-r01-report-v3');

const {candidateCardFields}=await load('productShare');
const {candidateHistoryPractices,saveCandidateReport,readCandidateHistory}=await load('productStorage');
const matrix={framing:'14253',alternatives:'25314',verification:'31425',coordination:'42531',handoff:'53142'};
const letters=['ABCDE','CDEAB','EABCD','BCDEA','DEABC'];
const keys=Object.keys(matrix);
const topics=['旧书交换','新手体验','活动介绍','读书分享','物资清单'];
const option=(i,n)=>quiz.questions[i].options[n-1];
const id=(i,n)=>'T-0'+(i+1)+'-'+letters[i][n-1];
for (const key of keys) for(const [i,n] of [...matrix[key]].entries()){
  assert.equal(option(i,n).id,id(i,n));
  assert.deepEqual(option(i,n).scores,{[key]:1});
}
const variants={},samples={};
const sampleCodes=['11111','22222','33333','44444','55555','14253','11335','15421','31224','31215'];
const stats={answers:0,groups:{},cards:0,near:0,nearThird:0,changes:0,revealed:0,reset:0,copies:0,rerenders:0,independentTiedChanges:0,singleSource:0,history:0,share:0};
const single=new Set(),storage=new Map();
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const invitation=candidateCardFields(quiz,null,false);
assert.equal(invitation.variant,'invite');
assert.deepEqual(invitation.items,[]);
const add=(obj,k)=>obj[k]=(obj[k]||0)+1;
let copied='';
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async text=>{copied=text}}}});

function adapter(){
  const modal={dataset:{},entries:[],near:[],buttons:[],
    set innerHTML(text){
      this.buttons=[];this.entries=[];this.near=[];
      this.raw=text;
      for(const [article,kind,key] of text.matchAll(/<article[^>]*data-(result|near)-key="([^"]+)">[\s\S]*?<\/article>/g)){
        if(kind==='near'){this.near.push({key,article});continue}
        const [tag,cls,aria,body]=article.match(/<select class="([^"]+)" aria-label="([^"]+)">([\s\S]*?)<\/select>/)??[];
        if(tag)assert.equal(cls,"mq-team-step");
        const opts=Array.from((body??"").matchAll(/<option value="([^"]+)">([^<]*)<\/option>/g),m=>[m[1],m[2]]);
        assert.equal(article.includes('data-practice-choice hidden></span>'),!!tag);
        assert(article.includes('data-action="candidate-copy-action"'));
        assert(article.includes('aria-live="polite" aria-atomic="true"'));
        const picker=tag&&{value:opts[0][0],addEventListener(type,fn){assert.equal(type,'change');this.change=fn;}};
        const blocks=Object.fromEntries(Array.from(article.matchAll(/data-report-block="(example|action|strength|limitation)">[\s\S]*?<p[^>]*>([^<]*)<\/p>/g),
           m=>[m[1],{textContent:m[2]}]));
        const cue={hidden:true,textContent:''},status={textContent:''};
        const elem={article,aria,opts,picker,blocks,cue,status,dataset:{resultKey:key},
          querySelector(sel){
            if(sel==='.'+cls)return picker;
            if(sel==='[data-practice-choice]')return cue;
            if(sel==='.mq-copy-action [role="status"]')return status;
            const field=sel.match(/^\[data-report-block="([^"]+)"\] p$/)?.[1];
            if(field)return blocks[field];
            return null;
          }
        };
        const box={querySelector(sel){return sel==='[role="status"]'?status:blocks.action}};
        const attrs={};
        elem.button={nextElementSibling:status,focus(){},closest(sel){return sel==='[data-result-key]'?elem:box},
          hasAttribute:k=>Object.hasOwn(attrs,k),setAttribute:(k,v)=>{attrs[k]=v},removeAttribute:k=>{delete attrs[k]}};
        this.entries.push(elem);this.buttons.push(elem.button);
      }
    },querySelectorAll(sel){
      if(sel==='[data-result-key]')return this.entries;
      if(sel==='[data-action="candidate-copy-action"]')return this.buttons;
      return [];
    },contains(button){return this.buttons.includes(button)}
  };
  return modal;
}
const state=e=>[e.picker?.value,e.cue.hidden,e.cue.textContent,...Object.values(e.blocks).map(x=>x.textContent)];
const entries=new Map();
function checkSelected(e,w,n){
  const step=w.steps[n];
  if(e.picker)assert.equal(e.picker.value,step.optionId);
  assert.equal(e.cue.hidden,n<2);
  assert.equal(e.cue.textContent,n<2?'':'第 '+step.questionNumber+' 题你选了「'+w.basis.contributions[n].text.replace(/。$/,'')+'」。');
  for(const k of ['example','action','strength','limitation']) assert.equal(e.blocks[k].textContent,step[k]??w[k]);
}
function viewEvidence(article,rows){
  assert.deepEqual(Array.from(article.matchAll(/<li data-option-id="([^"]+)">/g),m=>m[1]),rows.slice(0,2).map(x=>x.id));
  assert.deepEqual(Array.from(article.matchAll(/<small>第 (\d+) 题<\/small><b>\+1 分<\/b><\/div><span>([^<]*)<\/span>/g),
    m=>[+m[1],m[2]]),rows.map(r=>[r.q,r.text]));
  assert(!/主分|辅分/.test(article));
}
function examine(w,rows,kind,code){
  assert(w.basis.counted && w.personalAction);
  assert.equal(w.basis.score,rows.length);
  assert.deepEqual(w.basis.contributions.map(r=>[r.questionNumber,r.optionId,r.text,r.weight]),rows.map(r=>[r.q,r.id,r.text,1]));
  assert.deepEqual(w.evidence.map(e=>e.optionId),rows.slice(0,2).map(r=>r.id));
  assert.deepEqual(w.steps.map(b=>[b.optionId,b.questionNumber,b.topic]),rows.map(r=>[r.id,r.q,topics[r.q-1]]));
  assert.equal(w.example,w.steps[0].example);
  assert.equal(w.action,w.steps[0].action);
  for(const [i,row] of rows.entries()){
    const line=w.steps[i];
    assert(line.action && line.example && line.action!==line.example);

    const el=variants[row.id]??={key:w.key,answer:row.text,topic:line.topic,example:line.example,action:line.action,
      positions:{}};
    assert.equal(el.example,line.example);
    assert.equal(el.action,line.action);
    add(el.positions,kind==='near'?'near':i===0?'first':i===1?'second':'hidden');
    if(kind!=='near'&&!el.witness)el.witness=code;
  }
}
for(let num=0;num<5**5;num++){
  const digits=[...num.toString(5).padStart(5,'0')].map(d=>+d+1);
  const code=digits.join('');
  const rows=Object.fromEntries(keys.map(key=>[key,digits.flatMap((d,i)=>String(d)===matrix[key][i]?[{q:i+1,id:id(i,d),text:option(i,d).text}]:[])]));
  const counts=Object.fromEntries(keys.map(k=>[k,rows[k].length]));
  const max=Math.max(...Object.values(counts));
  const top=keys.filter(k=>counts[k]===max);
  const near=top.length===1?keys.filter(k=>counts[k]===max-1):[];
  const engine=new TestEngine();
  engine.startTest(quiz);
  for(let i=4;i>=0;i--)assert(engine.selectAnswer(i,digits[i]-1));
  const actual=engine.calculateResult();
  assert.deepEqual(engine.scores,counts);
  const report=buildCandidateReport(quiz,actual,engine.answers);
  const snap=JSON.stringify(report);
  assert.deepEqual(report.winners.map(w=>w.key),top);
  assert.deepEqual((report.near??[]).map(w=>w.key),near);
  const modal=adapter();
  const app=createCandidateReportPresentation(modal,()=>{});
  const attempt={test:quiz,report};
  app.show(attempt);
  assert.deepEqual(modal.entries.map(e=>e.dataset.resultKey),top);
  assert.deepEqual(modal.near.map(e=>e.key),near);
  if(top.length>1)assert(modal.raw.includes(top.length+' 个方向各得 '+max+' 分'));
  add(stats.groups,top.length>1?'tie'+top.length:near.length?'near'+near.length:'clear');
  stats.answers++;
  for(const [j,w] of (report.near??[]).entries()){
    const {article}=modal.near[j];
    const own=rows[w.key];
    examine(w,own,'near',code);
    viewEvidence(article,own);
    assert(article.includes(w.name+' · '+own.length+' 分'));
    assert.equal(article.match(/<p>([^<]+)<\/p>/)[1],w.steps[0].action);
    assert(!article.includes('<select'));
    stats.near++;
    if(own.length>2)stats.nearThird++;
  }
  for (const [j,w] of report.winners.entries()){
    const e=modal.entries[j],own=rows[w.key];
    examine(w,own,top.length===1?'single':'tied',code);
    viewEvidence(e.article,own);
    assert(e.article.includes('5 题中选了 '+own.length+' 次，共 '+own.length+' 分。'));
    if(own.length===1){
      assert.equal(top.length,5);assert(!e.picker);assert.deepEqual(e.opts,[]);
      assert(e.article.includes('第 '+own[0].q+' 题 · '+topics[own[0].q-1]));
      checkSelected(e,w,0);
      const before=modal.entries.map(state);
      copied='';
      await app.copyAction(attempt,e.button,a=>a===attempt);
      assert.equal(copied,w.steps[0].action);
      assert.equal(e.status.textContent,'已复制');
      assert.deepEqual(modal.entries.map(state),before);
      stats.cards++;stats.copies++;stats.singleSource++;single.add(own[0].id);
      continue;
    }
    assert.equal(e.aria,'选件事，试着记一笔 · '+w.name);
    assert.deepEqual(e.opts,own.map(r=>[r.id,r.q+'. '+topics[r.q-1]]));
    assert.equal(typeof e.picker.change,'function');
    checkSelected(e,w,0);
    const others=()=>modal.entries.filter(b=>b!==e).map(state);
    const before=others();
    stats.cards++;
    for(let n=0;n<own.length;n++){
      const i=(n+1)%own.length;
      e.picker.value=own[i].id;
      e.picker.change();
      stats.changes++;
      checkSelected(e,w,i);
      if(i>=2)stats.revealed++;
      if(!i && own.length>2)stats.reset++;
      assert.deepEqual(others(),before);
      if(top.length>1)stats.independentTiedChanges++;
      copied='';
      await app.copyAction(attempt,e.button,a=>a===attempt);
      assert.equal(copied,w.steps[i].action);
      assert.equal(e.status.textContent,'已复制');
      stats.copies++;
    }
    e.picker.value=own.at(-1).id;e.picker.change();
    assert.equal(e.status.textContent,'');
    checkSelected(e,w,own.length-1);
  }
  for(const include of [true,false]){
    assert.deepEqual(candidateCardFields(quiz,report,include),invitation);stats.share++;
  }
  storage.clear();
  assert(saveCandidateReport(quiz,report));
  const records=readCandidateHistory().records;
  assert.equal(records.length,1);assert.equal(storage.size,1);
  const record=records[0];
  assert.deepEqual(record,{testId:quiz.id,testName:quiz.name,winners:top.map(key=>({key,name:quiz.results[key].name})),version:quiz.versions,completedAt:record.completedAt});
  assert.deepEqual(JSON.parse([...storage.values()][0]),[record]);
  const common=top.map(k=>({name:quiz.results[k].name,action:quiz.results[k].action}));
  assert.deepEqual(candidateHistoryPractices(record,quiz),common);stats.history++;
  if(sampleCodes.includes(code)){
    for(const v of [1,2]){
      const version={...quiz.versions,report:'meeting-role-p03-r01-report-v'+v};
      assert.deepEqual(candidateHistoryPractices({...record,version},quiz),common);
      const legacy=buildCandidateReport({...quiz,versions:version},actual,engine.answers);
      for(const w of [...legacy.winners,...legacy.near??[]]){
        assert(w.basis.counted);assert(!w.steps);assert.equal(w.action,quiz.results[w.key].action);
      }
    }
    for(const axis of ['report','content','scoring']){
      const version={...quiz.versions,[axis]:'different'};
      assert.deepEqual(candidateHistoryPractices({...record,version},quiz),[]);
    }
    assert.deepEqual(candidateHistoryPractices({...record,testId:'ei-person'},quiz),[]);
    assert.deepEqual(candidateHistoryPractices({...record,winners:[...record.winners,record.winners[0]]},quiz),[]);

    const stateBefore=modal.entries.map(state);
    app.show(attempt);
    assert.deepEqual(modal.entries.map(state),stateBefore);
    stats.rerenders++;
    samples[code]={scores:counts,top,near,options:Object.fromEntries([...top,...near].map(k=>[k,rows[k].map(r=>r.id)]))};
  }
  assert.equal(JSON.stringify(report),snap);
  assert.deepEqual(engine.scores,counts);
}
const lines=Object.values(variants);
assert.equal(lines.length,25);
for(const field of ['example','action'])assert.equal(new Set(lines.map(r=>r[field])).size,25);
assert.equal(single.size,25);
const catalog=listCandidateTests();
const entrances={count:catalog.length,team:catalog.filter(t=>t.reportKind==='team-contribution').map(t=>t.id)};
assert.deepEqual(entrances.team,['meeting-role']);
if(existsSync(resolve(root,'scripts/content-workbench/contract.js'))){
  const {fromTest,toTest}=await import(pathToFileURL(resolve(root,'scripts/content-workbench/contract.js')));
  for(const id of ['meeting-role','alternate-role']){
    const draft=fromTest(quiz,id);
    for(const item of Object.values(draft.results))item.action='工作台专用小行动';
    const test=toTest(draft);assert.equal(test.reportKind,'workbench');
    for(const code of ['11111','14253','15421']){
      const e=new TestEngine();e.startTest(test);
      [...code].forEach((n,i)=>assert(e.selectAnswer(i,+n-1)));
      const report=buildCandidateReport(test,e.calculateResult(),e.answers);
      for(const w of [...report.winners,...report.near??[]]){
        assert(!w.steps);assert.equal(w.action,'工作台专用小行动');
      }
    }
  }
  entrances.workbench='same and changed IDs, author action intact in three vectors each';
}
if(existsSync(resolve(root,'js/data.js'))){
  const {allTests}=await load('data');
  const old=allTests.find(t=>t.id==='meeting-role');assert(old);assert(!old.reportKind);
  entrances.legacy={name:old.name,questions:old.questions.length};
}
assert.deepEqual(hashes(),source,'Source changed while reading');
console.log(JSON.stringify({source,manifest,entrances,version:quiz.versions,scope:'Node only. Generated HTML, event adapter and simulated clipboard. No browser interaction.',stats,samples,
  variants:Object.fromEntries(Object.entries(variants).sort(([x],[y])=>x.localeCompare(y)))},null,2));
