import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const source = resolve(process.argv[2]);
const { TestEngine } = await import(pathToFileURL(resolve(source,'js/tests.js')));
const { getCandidateTest, buildCandidateReport } = await import(pathToFileURL(resolve(source,'js/productContent.js')));
const sha = file=>createHash('sha256').update(readFileSync(resolve(source,'js/'+file))).digest('hex');
const hashes=Object.fromEntries(['tests.js','productContent.js','productTeamContent.js','productSocialContent.js','productView.js'].map(f=>[f,sha(f)]));
const inc=(obj,k)=>obj[k]=(obj[k]??0)+1;
const all={hashes,tests:{}};
for(const [id,keys,rows,expected] of [
 ['ei-person',{S:'solo',F:'familiar',O:'open',M:'mixed'},['SFOM','FMSO','OSMF','MOFS','SMFO','FOSM','OFMS'],['4141123','2114243','2324314','1123132','1324314','1324332','4231243','1324113','1114331']],
 ['meeting-role',{A:'framing',B:'alternatives',C:'verification',D:'coordination',E:'handoff'},['ABCDE','CDEAB','EABCD','BCDEA','DEABC'],['11335','15421','11425','31425','11111']]
]){
  const quiz=getCandidateTest(id);
  const social=id==='ei-person';
  const letters=Object.keys(keys),order=Object.values(keys);
  const count=letters.length**rows.length;
  const stats={versions:quiz.versions,order,total:count,summary:{},winners:{},examples:[],mixed:{},solo:{},verify:{}};
  all.tests[id]=stats;
  const captions=Object.fromEntries(order.map(key=>[key,new Set()]));
  const evidenceSets=Object.fromEntries(order.map(key=>[key,new Set()]));
  for(let i=0;i<count;++i){
    const positions=i.toString(letters.length).padStart(rows.length,'0').split('').map(Number);
    const digits=positions.map(p=>p+1).join('');
    const labels=positions.map((p,q)=>rows[q][p]);
    const chosen=labels.map(key=>keys[key]);
    const points=order.map(k=>chosen.filter(c=>c===k).length);
    const max=Math.max(...points);
    const leaders=order.filter((k,j)=>points[j]===max);
    const near=leaders.length===1?order.filter((k,j)=>points[j]===max-1 && points[j]>0):[];
    const engine=new TestEngine();
    engine.startTest(quiz);
    positions.forEach((p,q)=>assert.ok(engine.selectAnswer(q,p)));
    const score=engine.calculateResult();
    assert.deepEqual(order.map(key=>score.allScores.find(row=>row.key===key).score),points);
    const report=buildCandidateReport(quiz,score,engine.answers);
    assert.deepEqual(report.winners.map(w=>w.key),leaders);
    assert.deepEqual((report.near||[]).map(w=>w.key),near);
    inc(stats.summary,leaders.length===1?near.length?'near':'clear':'tied');
    for(const entry of [...report.winners,...report.near??[]]){
      const key=entry.key;
      const qs=chosen.flatMap((k,j)=>k===key?[j+1]:[]);
      assert.deepEqual(entry.basis.contributions.map(q=>q.questionNumber),qs);
      assert.equal(entry.basis.score,qs.length);
      const status=near.includes(key)?'near':leaders.length===1?'single':'tied';
      if(status!=='near'){
        const info=stats.winners[key]??={};
        inc(info,status);
        captions[key].add([entry.action,entry.example].join('\n'));
        evidenceSets[key].add(qs.join(''));
      }
      if(key==='mixed'){
        const quiet=qs.some(q=>q===1||q===4);
        const company=qs.some(q=>[2,3,5,6].includes(q));
        const group=quiet?(company?'both':'quietFirst'):company?'companyFirst':'noExplicitOrder';
        const info=stats.mixed[status]??={};
        inc(info,group);
        if(group==='quietFirst' && qs.includes(1) && qs.includes(4))inc(info,'bothQuietQs');
        if(group==='companyFirst' && qs.includes(5)&&qs.includes(6))inc(info,'bothCompanyQs5_6');
      }
      if(key==='solo'){
        const info=stats.solo[status]??={};
        if([0,4].every(q=>labels[q]!=='S' && !(q===0&&labels[q]==='M')))inc(info,'noQuietFirstAtEitherEvent');
        if([0,4,5].every(q=>['F','O'].includes(labels[q])))inc(info,'onlyFamiliarOrOpenAfterBothEventsAndMessages');
        if([0,4,5].every(q=>labels[q]==='F'))inc(info,'onlyFamiliarAfterBothEventsAndMessages');
      }
      if(key==='verification'){
        const info=stats.verify[status]??={};
        if(qs.every(q=>[2,5].includes(q)))inc(info,'onlyToolsAndStock');
        if(qs.every(q=>[3,4].includes(q)))inc(info,'onlyNoticeAndBook');
      }
      if(expected.includes(digits)&&status!=='near'){
        stats.examples.push({digits,labels:labels.join(''),points,key,status,near,selected:positions.map((p,q)=>quiz.questions[q].options[p].text),
          contributions:entry.basis.contributions.map(row=>row.optionId),visible:entry.evidence.map(row=>row.optionId),
          action:entry.action,example:entry.example,strength:entry.strength});
      }
    }
  }
  for(const key of order)Object.assign(stats.winners[key],{differentContributingQuestionSets:evidenceSets[key].size,differentExampleAndActionPairs:captions[key].size});
}
console.log(JSON.stringify(all,null,2));
