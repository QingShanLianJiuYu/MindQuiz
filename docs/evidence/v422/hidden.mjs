import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]);
const {getCandidateTest,buildCandidateReport}=await import(pathToFileURL(resolve(root,'js/productContent.js')));
const {TestEngine}=await import(pathToFileURL(resolve(root,'js/tests.js')));
const test=getCandidateTest('ei-person');
const rows=['SFOM', 'FMSO', 'OSMF', 'MOFS', 'SMFO', 'FOSM', 'OFMS'];
const keys=['solo','familiar','open','mixed'];
const labels='SFOM';
function read(digits){
  const inputs=[...digits].map((d,i)=>rows[i][+d-1]);
  const counts=[...labels].map(ch=>inputs.filter(c=>c===ch).length);
  const engine=new TestEngine();
  engine.startTest(test);
  [...digits].forEach((d,i)=>engine.selectAnswer(i,+d-1));
  const actual=engine.calculateResult();
  assert.deepEqual(keys.map(k=>actual.allScores.find(r=>r.key===k).score),counts);
  const report=buildCandidateReport(test,actual,engine.answers);
  const changed=report.winners.flatMap(w=>w.basis.contributions.map(c=>({id:c.optionId,text:c.text})));
  const visibleToCompare=structuredClone(report);
  for(const e of [...visibleToCompare.winners,...(visibleToCompare.near??[])])delete e.basis.contributions;
  return {digits,inputs:inputs.join(''),counts,changed,visibleToCompare};
}
for (const [a,b,identical] of [['2323334','2323114',true],['4141123','4141143',false]]){
  const before=read(a),after=read(b);
  if(identical)assert.deepEqual(before.visibleToCompare,after.visibleToCompare);
  const winner=before.visibleToCompare.winners[0];
  assert.deepEqual(winner.evidence,after.visibleToCompare.winners[0].evidence);
  assert.equal(winner.action,after.visibleToCompare.winners[0].action);
  assert.equal(winner.example,after.visibleToCompare.winners[0].example);
  for(const row of [before,after])delete row.visibleToCompare;
  console.log(JSON.stringify({before,after,identicalExceptContributions:identical,visible:winner.evidence.map(row=>row.optionId),action:winner.action,example:winner.example}));
}
const counts={};
for(let i=0;i<4**7;i++){
 const choices=[...i.toString(4).padStart(7,'0')].map((k,q)=>rows[q][+k]);
 const score=[...labels].map(ch=>choices.filter(c=>c===ch).length);
 if(score[3]<Math.max(...score))continue;
 const status=score.slice(0,3).includes(score[3])?'tied':'single';
 const events=choices.flatMap((ch,q)=>ch!=='M'||q===6?[]:[q===0||q===3?'quiet':'company']);
 const mixed=new Set(events).size===2;
 if(!mixed)continue;
 const summary=counts[status]??={all:0,hidden:0};
 summary.all++;
 if(new Set(events.slice(0,2)).size===1)summary.hidden++;
}
console.log(JSON.stringify({bothOrdersInMixed:counts}));
