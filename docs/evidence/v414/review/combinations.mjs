// Independent of the scoring engine. Compare the winning sets derived from option letters.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [root]=process.argv.slice(2);
const {getCandidateTest}=await import(pathToFileURL(resolve(root,'js/productContent.js')));
const test=getCandidateTest('happiness-source'), keys=Object.keys(test.results);
const audit=JSON.parse(readFileSync('short.json','utf8'));
const manifest=createHash('sha256').update(readFileSync(resolve(root,'artifact-manifest.json'))).digest('hex');
assert.equal(audit.manifest,manifest);
const expected=audit.tests[test.id];
const output={commit:audit.commit,manifest,items:[],matrix:{},counts:{},overlap:{},cases:[]};
const map=Object.fromEntries(test.questions.map((q,n)=>{
  const recall=[1,5,6].includes(n+1);
  output.items.push({no:n+1,id:q.id,source:recall?'recollection':'preference',title:q.question,letterOrder:q.options.map(o=>o.letter).join('')});
  assert.equal(q.id,'H-0'+(n+1));
  return [q.id,Object.fromEntries(q.options.map((o,i)=>[o.letter,{...o,pos:i+1,recall}]))];
}));
function bucket(){return {sheets:0,sole:0,tied:0,leaders:0,marginOne:0};}
for(const k of keys)output.matrix[k]={};
for(let i=0;i<4096;i++){
  const letters=i.toString(4).padStart(6,'0').split('').map(x=>'ABCD'[Number(x)]).join('');
  const choices=[...letters].map((letter,j)=>map['H-0'+(j+1)][letter]);
  const screen=choices.map(o=>o.pos).join('');
  const sum=k=>choices.reduce((s,o)=>s+(o.scores[k]||0),0);
  const total=Object.fromEntries(keys.map(k=>[k,sum(k)]));
  const ranked=[...keys].sort((a,b)=>total[b]-total[a]),top=total[ranked[0]],gap=top-total[ranked[1]];
  const winners=ranked.filter(k=>total[k]===top);
  const tags={};
  const add=(tag,k)=>{(tags[tag]??=[]).push(k);};
  const matrix={};
  for(const k of winners){
    const selected=choices.filter(o=>o.scores[k]);
    assert.ok(selected.every(o=>o.scores[k]===1||o.scores[k]===3));
    const recall=selected.filter(o=>o.recall),intent=selected.filter(o=>!o.recall);
    const type=items=>!items.length?'none':items.some(o=>o.scores[k]===3)?'primary':'secondary';
    const state=type(recall)+'/'+type(intent);
    output.matrix[k][state]=(output.matrix[k][state]||0)+1;
    matrix[k]={state,recall:recall.map(o=>o.id+' +'+o.scores[k]),intent:intent.map(o=>o.id+' +'+o.scores[k])};
    add('all',k);
    if(!recall.length)add('preferencePointsOnly',k);
    if(!intent.length)add('recallPointsOnly',k);
    if(type(recall)==='secondary')add('recollectionsOnlySecondary',k);
    if(type(intent)==='secondary')add('preferencesOnlySecondary',k);
    if(type(recall)==='secondary'||type(intent)==='secondary')add('eitherOnlySecondary',k);
    if(k==='relational'&&recall.some(o=>o.id==='H-01-D')){
      add('H01D',k);
      if(type(recall)==='secondary')add('H01DNoPrimaryRecall',k);
      if(recall.length===1)add('H01DSoleRecall',k);
    }
  }
  for(const [tag,dirs] of Object.entries(tags)){
    const b=output.counts[tag]??=bucket();
    b.sheets++;b[gap?'sole':'tied']++;b.leaders+=dirs.length;if(gap===1)b.marginOne++;
    if(dirs.length>1)output.overlap[tag]=(output.overlap[tag]||0)+1;
  }
  if(tags.recollectionsOnlySecondary&&tags.preferencesOnlySecondary)output.overlap.bothKinds=(output.overlap.bothKinds||0)+1;
  if(['344134','324123','332121','134121','334121','234121','314121','121312','233211','112422','211242','332231','111123','321114'].includes(screen)){
    output.cases.push({screen,letters,total,gap,matrix});
  }
}
assert.deepEqual(output.matrix,expected.byCombination);
for(const key of ['recollectionsOnlySecondary','preferencesOnlySecondary','H01D','H01DSoleRecall']){
  for(const [field,dest] of [['sole','sole'],['tie','tied'],['aheadByOne','marginOne']]){
    const sum=keys.reduce((s,k)=>s+expected.patterns[k][key][field],0);
    assert.equal(sum,field==='tie'?output.counts[key].leaders-output.counts[key].sole:output.counts[key][dest]);
  }
}
assert.equal(output.cases.length,14);
console.log(JSON.stringify(output,null,2));
