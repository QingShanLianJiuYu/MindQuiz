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

const timing=[];
globalThis.document={activeElement:null};
for(const code of ['11111','11224','14253']){
  const engine=new TestEngine();
  engine.startTest(quiz);
  [...code].forEach((n,i)=>assert(engine.selectAnswer(i,+n-1)));
  const report=buildCandidateReport(quiz,engine.calculateResult(),engine.answers);
  const modal=adapter(),app=createCandidateReportPresentation(modal,()=>{}),attempt={test:quiz,report};
  const apply=b=>app.copyAction(attempt,b,a=>a===attempt);
  app.show(attempt);
  const [e,other]=modal.entries;
  const [w]=report.winners;
  let finish,fail,writes=[];
  navigator.clipboard.writeText=t=>new Promise((yes,no)=>{writes.push(t);finish=yes;fail=no});
  const started=apply(e.button);
  assert.equal(e.status.textContent,'复制中');
  await apply((other??e).button);
  assert.deepEqual(writes,[w.steps[0].action]);
  if(e.picker){
    e.picker.value=w.steps.at(-1).optionId;
    e.picker.change();
    checkSelected(e,w,w.steps.length-1);
    assert.equal(e.status.textContent,'');
  }
  finish();await started;
  assert.equal(e.status.textContent,e.picker?'':'已复制');
  const denied=apply(e.button);
  assert.equal(writes[1],w.steps.at(-1).action);
  fail(Error('mock user denial'));await denied;
  assert.equal(e.status.textContent,'请手动复制');
  let selectionText='';
  const selection={toString:()=>selectionText,removeAllRanges(){selectionText=''},addRange(range){selectionText=range.text}};
  window.getSelection=()=>selection;
  document.createRange=()=>({selectNodeContents(block){this.text=block.textContent}});
  document.activeElement=e.button;
  const manual=apply(e.button);fail(Error('mock user denial'));await manual;
  assert.equal(selectionText,w.steps.at(-1).action);
  const cancel=apply(e.button);selectionText='另选内容';fail(Error('mock user denial'));await cancel;
  assert.equal(selectionText,'另选内容');
  const detached=apply(e.button);
  app.show(attempt);
  finish();await detached;
  assert.equal(modal.entries[0].status.textContent,'');
  checkSelected(modal.entries[0],w,w.steps.length-1);
  timing.push({code,top:report.winners.map(w=>w.key),active:w.steps.at(-1).optionId,switch:!!e.picker,serializedWithinRender:true,deniedFallback:true,lateResponseIgnoredAfterRender:true});
}
console.log(JSON.stringify({scope:'Node only. Simulated permission responses, selection and DOM state. No OS clipboard.',source,manifest,timing},null,2));
