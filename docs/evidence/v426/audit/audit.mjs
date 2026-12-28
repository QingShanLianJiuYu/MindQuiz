// Six positions in display order, A..D. Frozen 3+1 table independent of the tested report.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const moduleAt=name=>pathToFileURL(resolve(process.argv[2],'js/'+name+'.js'));
const {getCandidateTest,buildCandidateReport}=await import(moduleAt('productContent'));
// v32 also registers an introduction-only media listener at module import.
// Node has no viewport. Disable that listener for the report markup check.
globalThis.window={matchMedia:()=>({matches:false,addEventListener(){}})};
const {renderCandidateResult}=await import(moduleAt('productView'));
const test=getCandidateTest('communication-style');
const keys=['direct','analytical','expressive','amiable'],code='daem';
const table=['dm ad em me','ad da me em','em me da ad','me em ad da','dm em me ad','ad em me da'].map(row=>row.split(' '));
for(const [q,row] of table.entries())for(const [i,pair] of row.entries()){
  const option=test.questions[q].options[i];
  assert.equal(option.id,'C-0'+(q+1)+'-'+'ABCD'[i]);
  assert.deepEqual(option.scores,{[keys[code.indexOf(pair[0])]]:3,[keys[code.indexOf(pair[1])]]:1});
}
const bySource={
  private:['amiable',[2,5,6]], ask:['amiable',[1,3,4]],
  examples:['expressive',[2,6]], feelingOrIntent:['expressive',[1,3,4,5]],
  statement:['direct',[5,6]],point:['direct',[1,2]],prompt:['direct',[3,4]],
  record:['analytical',[1,2,4,6]],detail:['analytical',[3,5]],
};
const v5=test.versions.report.endsWith('-v5');
const chosenSheets=new Set(['111213','142312','112113','111122','134333','412111','144332','111121','333333','444314','121141','412133','321222','123414',...process.argv.slice(3)]);
const rows=[],samples=[],groups={};
for(let i=0;i<4096;i++){
  const digits=[...i.toString(4).padStart(6,'0')].map(n=>Number(n)+1).join('');
  const answers=[...digits].map((c,q)=>({questionIndex:q,optionIndex:Number(c)-1}));
  const chosen=answers.map(({optionIndex:p},q)=>table[q][p]);
  const scores=[0,0,0,0];
  for(const [main,minor] of chosen){scores[code.indexOf(main)]+=3;scores[code.indexOf(minor)]++;}
  const result={allScores:keys.map((key,j)=>({key,score:scores[j]}))};
  const expected=keys.filter((_,j)=>scores[j]===Math.max(...scores));
  const report=buildCandidateReport(test,result,answers);
  assert.deepEqual(report.winners.map(w=>w.key),expected);
  const container={dataset:{},querySelectorAll:()=>[]};
  renderCandidateResult(test,report,container);
  for(const winner of report.winners){
    const {key,name,headline,basis,openings}=winner;
    const primary=chosen.flatMap((pair,q)=>pair[0]===code[keys.indexOf(key)]?[q+1]:[]);
    assert.deepEqual(openings.map(o=>o.questionNumber),primary);
    assert(primary.length>0);
    assert.equal(basis.score,scores[keys.indexOf(key)]);
    const classify=qs=>Object.entries(bySource).find(([, [k,allowed]])=>key===k && qs.every(q=>allowed.includes(q)))?.[0]??'other';
    const html=container.innerHTML;
    const lead=expected.length===1 ? html.match(/<p class="mq-lead">([\s\S]*?)<\/p>/)?.[1]
      : html.split('data-result-key="'+key+'"')[1]?.match(/<p class="mq-result-headline">([\s\S]*?)<\/p>/)?.[1];
    assert(lead);
    // The v5 reading must reference all primary choices for this winner, exactly once per question.
    // Compare the groups by actual option meaning, independent of their order in the prose.
    const title=html.match(/<h2 [^>]*data-quiz-heading[^>]*>([^<]+)<\/h2>/)?.[1];
    const types=qs=>[...new Set(qs.map(q=>classify([q])))];
    const semanticGroups=types(primary).map(group=>primary.filter(q=>classify([q])===group).join('、')).sort();
    assert(title && !types(primary).includes('other'));
    if(v5){
      assert.equal(winner.conversation.detail,lead);
      if(expected.length===1)assert.equal(winner.conversation.title,title);
      assert.deepEqual([...lead.matchAll(/第\s*([\d、]+)\s*题/g)].map(m=>m[1]).sort(),semanticGroups);
    }
    const row={digits,scores,key,name,title,solo:expected.length===1,primary,category:classify(primary),
      hiddenType:types(primary).length>types(primary.slice(0,2)).length,
      firstTwo:classify(primary.slice(0,2)),lead,hasRationale:html.includes(winner.rationale)};
    rows.push(row);
    if(chosenSheets.has(digits))samples.push({...row,
      options:answers.map(({optionIndex:i},q)=>test.questions[q].options[i].text),
      contributions:basis.contributions.map(r=>[r.optionId,r.weight,r.text]),
      openings:openings.map(o=>o.action),rationale:winner.rationale});
  }
}
const count=part=>({all:part.length,solo:part.filter(r=>r.solo).length,tied:part.filter(r=>!r.solo).length,
 firstTie:part.find(r=>!r.solo)?.digits});
for(const k of keys){
  const subset=rows.filter(r=>r.key===k);
  groups[k]={...count(subset),hiddenType:count(subset.filter(r=>r.hiddenType))};
}
for(const category of Object.keys(bySource)){
 const all=rows.filter(r=>r.category===category);
 const hidden=rows.filter(r=>r.firstTwo===category && r.category!==category);
 groups[category]={...count(all),wouldMisclassifyByFirstTwo:count(hidden),example:hidden[0]?.digits};
}
assert.deepEqual([rows.length,groups.private.all,groups.examples.all,groups.statement.all],[5104,180,37,36]);
const contrasts=[['134333','412111'],['144332','111121'],['444314','121141']].map(pair=>{
  const [a,b]=pair.map(d=>samples.find(r=>r.digits===d));
  assert(a.solo && b.solo && a.key===b.key);
  assert.deepEqual(a.scores,b.scores);
  assert.equal(a.lead===b.lead,!v5);
  return {pair,key:a.key,equalLead:a.lead===b.lead,equalAllOpenings:JSON.stringify(a.openings)===JSON.stringify(b.openings)};
});
const distinct=rows=>new Set(rows.map(r=>r.digits)).size;
console.log(JSON.stringify({version:test.versions,scoreOrder:keys,groups,contrasts,total:count(rows),
  noRationale:rows.filter(r=>!r.hasRationale).length,
  privateOrExamples:distinct(rows.filter(r=>['private','examples'].includes(r.category))),
  privateExamplesOrStatement:distinct(rows.filter(r=>['private','examples','statement'].includes(r.category))) }));
for(const sample of samples)console.log(JSON.stringify(sample));
