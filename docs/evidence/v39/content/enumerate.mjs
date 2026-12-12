import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [root]=process.argv.slice(2);
assert.ok(root,'node enumerate.mjs <root containing source and a>');
const sha=b=>createHash('sha256').update(b).digest('hex');
const load=name=>import(pathToFileURL(resolve(root,'a/js/'+name+'.js')));
const {TestEngine}=await load('tests');
const {getCandidateTest,buildCandidateReport}=await load('productContent');
const t=getCandidateTest('happiness-source');
const keys=Object.keys(t.results);
const fingerprints={};
for(const name of ['productContent','productView','tests']){
 const artifact=await readFile(resolve(root,'a/js/'+name+'.js'));
 assert.ok(artifact.equals(await readFile(resolve(root,'source/js/'+name+'.js'))));
 fingerprints[name]=sha(artifact);
}
assert.equal(t.questions.length,6);
const sum=(rows,field)=>keys.map(k=>rows.reduce((n,o)=>n+(field(o,k)||0),0));
const winners=scores=>keys.filter((_,i)=>scores[i]===Math.max(...scores)).join('+');
const increment=(obj,k)=>obj[k]=(obj[k]??0)+1;
const directions=Object.fromEntries([...('ABCD')].map(l=>[l,new Set()]));
const distribution={},affected={},deltas={},pairs={},cases=new Map();
for(const q of t.questions){
 assert.equal(q.options.length,4);
 for(const o of q.options){
   const m=Object.keys(o.scores).find(k=>o.scores[k]===3);
   const a=Object.keys(o.scores).find(k=>o.scores[k]===1);
   assert.ok(m&&a&&o.id.endsWith('-'+o.letter));
   directions[o.letter].add(m);
   increment(distribution,m+'→'+a);
 }
}
assert.ok(Object.values(directions).every(s=>s.size===1));
for(let i=0;i<4**6;i++){
 const id=i.toString(4).padStart(6,'0').replace(/./g,c=>'ABCD'[c]);
 const rows=t.questions.map((q,j)=>q.options.find(o=>o.letter===id[j]));
 const totals=sum(rows,(o,k)=>o.scores[k]);
 const primary=sum(rows,(o,k)=>Number(o.scores[k]===3));
 const secondary=sum(rows,(o,k)=>Number(o.scores[k]===1));
 const engine=new TestEngine(); engine.startTest(t);
 rows.forEach((o,j)=>{
  assert.equal(engine.selectAnswer(j,t.questions[j].options.indexOf(o)),true);
  if(j<rows.length-1)assert.equal(engine.goNext(),true);
 });
 const result=engine.calculateResult();
 assert.deepEqual(keys.map(k=>result.allScores.find(row=>row.key===k).score),totals);
 const report=buildCandidateReport(t,result,engine.answers);
 const top=winners(totals);
 assert.equal(report.winners.map(w=>w.key).join('+'),top);
 const shown=Object.fromEntries(report.winners.map(w=>[w.key,w.evidence.map(e=>e.optionId)]));
 cases.set(id,{id,primary,secondary,totals,top,shown});
}
let withA=0, swaps=0, changed=0, sharedEvidence=0,soleFreedom=0,soleOther=0,missingPoint=0;
const uniqueChanged=new Set(),uniqueOther=new Set(),sameShown=new Set(),sameProofPairs=[];
for(const c of cases.values()){
 if(c.id[1]!=='A')continue;
 withA++;
 let impacted=false;
 for(let j=0;j<6;j++){
  if(c.id[j]==='A')continue;
  const other=[...c.id];
  [other[1],other[j]]=[other[j],other[1]];
  const alt=cases.get(other.join(''));
  swaps++;
  assert.deepEqual(c.primary,alt.primary);
  const diff=c.totals.map((v,i)=>v-alt.totals[i]);
  assert.deepEqual(diff,[0,0,1,-1]);
  if(c.top===alt.top)continue;
  changed++;
  uniqueOther.add(alt.id);
  impacted=true;
  const dir=c.top+' => '+alt.top;
  increment(pairs,dir);
  assert.equal(c.top.split('+').length,1);
  assert.equal(alt.top.split('+').length,2);
  if(JSON.stringify(c.shown[c.top])===JSON.stringify(alt.shown[c.top])){
   sharedEvidence++;
   sameShown.add(c.id);
   if(c.top==='freedom')sameProofPairs.push(c.id+'/'+alt.id);
  }
 }
 if(!impacted)continue;
 uniqueChanged.add(c.id);
 increment(affected,c.top);
 if(c.top==='freedom'){
  soleFreedom++;
  const dropped=c.totals.slice();
  dropped[keys.indexOf('freedom')]--;
  increment(deltas,winners(dropped));
  assert.ok(!c.shown.freedom.includes('H-02-A'));
  if (winners(dropped).split('+').length===2) missingPoint++;
 }else soleOther++;
}
const direct={},redirected={};
let hiddenDecisive=0;
for(const c of cases.values()){
 if(c.id[1]!=='A')continue;
 const drop=c.totals.slice();
 drop[keys.indexOf('freedom')]--;
 if(winners(drop)!==c.top){
  increment(direct,c.top+' => '+winners(drop));
  if(c.shown.freedom&&!c.shown.freedom.includes('H-02-A'))hiddenDecisive++;
 }
 const redirect=drop.slice();
 redirect[keys.indexOf('serenity')]++;
 if(winners(redirect)!==c.top)increment(redirected,c.top+' => '+winners(redirect));
 assert.equal(winners(redirect)!==c.top,uniqueChanged.has(c.id));
}
const report={node:process.version,manifest:sha(await readFile(resolve(root,'a/artifact-manifest.json'))),fingerprints,
 versions:t.versions,keys,distribution,realEngineReports:cases.size,
 withH02A:withA,swaps,changedPairs:changed,uniqueWithH02A:uniqueChanged.size,uniqueWithoutH02A:uniqueOther.size,
 affected,pairs,direct,hiddenDecisive,redirected,soleFreedom,soleOther,removeOnePoint:deltas,missingDecisiveFreedomPoint:missingPoint,sharedEvidencePairs:sharedEvidence,
 uniqueWithSameEvidence:sameShown.size,identicalFreedomEvidencePairs:sameProofPairs.length,
 identicalFreedomEvidenceDistinctWithA:new Set(sameProofPairs.map(id=>id.split('/')[0])).size,
 witnesses:['AADBCC','ADABCC','AAACCC','ACAACC'].map(l=>cases.get(l))};
assert.ok(sameProofPairs.includes('AADBCC/ADABCC'));
console.log(JSON.stringify(report,null,2));
