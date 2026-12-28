// Independent Node review of the seven-item social recovery report.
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
const files=['tests','productContent','productSocialContent','productView','productReportPresentation'];
const hashes=()=>Object.fromEntries(files.map(f=>[f,sha('js/'+f+'.js')]));
const source=hashes();
const manifest=existsSync(resolve(root,'artifact-manifest.json'))?sha('artifact-manifest.json'):null;
const load=file=>import(pathToFileURL(resolve(root,'js/'+file+'.js')));
const {getCandidateTest,buildCandidateReport}=await load('productContent');
const {TestEngine}=await load('tests');
const {createCandidateReportPresentation}=await load('productReportPresentation');
const quiz=getCandidateTest('ei-person');
assert.equal(quiz.versions.report,'ei-person-p03-r01-report-v2');

// For each direction, which displayed choice (1..4) earns it a point at each question?
const matrix={solo:'1324134',familiar:'2143312',open:'3412421',mixed:'4231243'};
const keys=Object.keys(matrix);
const topics=['多人散场','半小时空档','朋友邀约','十分钟短休','周末活动','回完消息','下次想保留'];
const orders={1:'quietFirst',2:'companyFirst',3:'companyFirst',4:'quietFirst',5:'companyFirst',6:'companyFirst',7:'unspecified'};
const cues={1:/先.*安静.*再.*聊/,2:/先.*熟人.*再.*自己/,3:/先.*打个招呼.*再.*独自/,4:/先.*安静.*再.*聊/,5:/先.*聊.*再.*自己/,6:/先.*听.*再.*安静/,7:/先后顺序由你自己定/};
const option=(i,n)=>quiz.questions[i].options[n-1];
const id=(i,n)=>'SR-0'+(i+1)+'-'+'ABCD'[n-1];
for (const key of keys) for(const [i,n] of [...matrix[key]].entries()){
  assert.equal(option(i,n).id,id(i,n));
  assert.deepEqual(option(i,n).scores,{[key]:1});
}
const variants={},samples={};
const sampleCodes=['1443314','1111431','4321144','4141143','4231243','2324314','2114243','4141123','2211323','1111331','1144111'];
const stats={answers:0,groups:{},cards:0,near:0,nearThird:0,changes:0,revealed:0,reset:0,copies:0,rerenders:0,independentTiedChanges:0,
  mixed:{},affected:{thirdQuestionDDefault:0,thirdQuestionDSelectable:0,open357:0,nearHiddenReverse:0}};
const add=(obj,k)=>obj[k]=(obj[k]||0)+1;
let copied='';
globalThis.window={getSelection:()=>null};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async text=>{copied=text}}}});

function adapter(){
  const modal={dataset:{},entries:[],near:[],buttons:[],
    set innerHTML(text){
      this.buttons=[];this.entries=[];this.near=[];
      this.raw=text;
      for(const [article,kind,key] of text.matchAll(/<article[^>]*data-(result|near)-key="([^"]+)">[\s\S]*?<\/article>/g)){
        if(kind==='near'){this.near.push({key,article});continue}
        const [tag,cls,aria,body]=article.match(/<select class="([^"]+)" aria-label="([^"]+)">([\s\S]*?)<\/select>/)??[];
        assert(tag,key);
        const opts=Array.from(body.matchAll(/<option value="([^"]+)">([^<]*)<\/option>/g),m=>[m[1],m[2]]);
        assert(article.includes('data-practice-choice hidden></span>'));
        assert(article.includes('data-action="candidate-copy-action"'));
        assert(article.includes('aria-live="polite" aria-atomic="true"'));
        const picker={value:opts[0][0],addEventListener(type,fn){assert.equal(type,'change');this.change=fn;}};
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
const state=e=>[e.picker.value,e.cue.hidden,e.cue.textContent,...Object.values(e.blocks).map(x=>x.textContent)];
const entries=new Map();
function checkSelected(e,w,n){
  const step=w.breaks[n];
  assert.equal(e.picker.value,step.optionId);
  assert.equal(e.cue.hidden,n<2);
  assert.equal(e.cue.textContent,n<2?'':'第 '+step.questionNumber+' 题你选了「'+w.basis.contributions[n].text+'」。');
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
  assert.deepEqual(w.breaks.map(b=>[b.optionId,b.questionNumber,b.topic]),rows.map(r=>[r.id,r.q,topics[r.q-1]]));
  assert.equal(w.example,w.breaks[0].example);
  assert.equal(w.action,w.breaks[0].action);
  for(const [i,row] of rows.entries()){
    const line=w.breaks[i];
    assert(line.action && line.example && line.action!==line.example);
    if(w.key==='mixed')assert.match(line.action,cues[row.q],row.id);
    const el=variants[row.id]??={key:w.key,answer:row.text,topic:line.topic,example:line.example,action:line.action,
      ...(w.key==='mixed'?{order:orders[row.q]}:{}),positions:{}};
    assert.equal(el.example,line.example);
    assert.equal(el.action,line.action);
    add(el.positions,kind==='near'?'near':i===0?'first':i===1?'second':'hidden');
    if(kind!=='near'&&!el.witness)el.witness=code;
  }
  if(w.key==='mixed'){
    const seq=rows.map(r=>orders[r.q]).filter(k=>k!=='unspecified');
    const both=new Set(seq).size===2;
    const hidden=both && seq[0]===seq[1];
    add(stats.mixed[kind]??={},hidden?'bothHidden':both?'bothVisible':seq[0]);
    if(hidden && kind==='near')stats.affected.nearHiddenReverse++;
  }
  if(kind!=='near'){
    if(rows[0].id==='SR-03-D')stats.affected.thirdQuestionDDefault++;
    if(rows.some(r=>r.id==='SR-03-D'))stats.affected.thirdQuestionDSelectable++;
    if(w.key==='open' && rows.map(r=>r.q).join('')==='357')stats.affected.open357++;
  }
}
for(let num=0;num<4**7;num++){
  const digits=[...num.toString(4).padStart(7,'0')].map(d=>+d+1);
  const code=digits.join('');
  const rows=Object.fromEntries(keys.map(key=>[key,digits.flatMap((d,i)=>String(d)===matrix[key][i]?[{q:i+1,id:id(i,d),text:option(i,d).text}]:[])]));
  const counts=Object.fromEntries(keys.map(k=>[k,rows[k].length]));
  const max=Math.max(...Object.values(counts));
  const top=keys.filter(k=>counts[k]===max);
  const near=top.length===1?keys.filter(k=>counts[k]===max-1):[];
  const engine=new TestEngine();
  engine.startTest(quiz);
  digits.forEach((d,i)=>assert(engine.selectAnswer(i,d-1)));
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
    assert.equal(article.match(/<p>([^<]+)<\/p>/)[1],w.breaks[0].action);
    assert(!article.includes('<select'));
    stats.near++;
    if(own.length>2)stats.nearThird++;
  }
  for (const [j,w] of report.winners.entries()){
    const e=modal.entries[j],own=rows[w.key];
    examine(w,own,top.length===1?'single':'tied',code);
    viewEvidence(e.article,own);
    assert(e.article.includes('7 题中选了 '+own.length+' 次，共 '+own.length+' 分。'));
    assert.equal(e.aria,'挑个时候歇一歇 · '+w.name);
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
      assert.equal(copied,w.breaks[i].action);
      assert.equal(e.status.textContent,'已复制');
      stats.copies++;
    }
    e.picker.value=own.at(-1).id;e.picker.change();
    assert.equal(e.status.textContent,'');
    checkSelected(e,w,own.length-1);
  }
  if(sampleCodes.includes(code)){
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
assert.equal(lines.length,28);
for(const field of ['example','action'])assert.equal(new Set(lines.map(r=>r[field])).size,28);
assert.deepEqual(hashes(),source,'Source changed while reading');
console.log(JSON.stringify({source,manifest,version:quiz.versions,scope:'Node only. Generated HTML, event adapter and simulated clipboard. No browser interaction.',stats,samples,
  variants:Object.fromEntries(Object.entries(variants).sort(([x],[y])=>x.localeCompare(y)))},null,2));
