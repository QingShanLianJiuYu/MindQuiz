import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const {getCandidateTest} = await import(pathToFileURL(resolve(process.argv[2], 'js/productContent.js')));
const {questions,results}=getCandidateTest('spirit-animal');
const totals=Object.fromEntries(Object.keys(results).map(key=>[key,0]));
const subset=new Set(['A-01-A','A-05-B','A-08-B']);
let all=0, wolfOnly=0, exactlyThoseThree=0;
function walk(i,hits) {
  if(i===questions.length) {
    all++;
    if(!Object.keys(totals).every(k=>k==='wolf'||totals[k]<totals.wolf)) return;
    wolfOnly++;
    if(hits===3&&totals.wolf===8) exactlyThoseThree++;
    return;
  }
  for(const choice of questions[i].options) {
    for (const k in choice.scores) totals[k]+=choice.scores[k];
    walk(i+1,hits+Number(subset.has(choice.id)));
    for (const k in choice.scores) totals[k]-=choice.scores[k];
  }
}
assert.equal(questions.flatMap(q=>q.options).reduce((sum,o)=>sum+(subset.has(o.id)?o.scores.wolf:0),0),8);
walk(0,0);
assert.equal(all,4**10);
console.log(JSON.stringify({all,wolfOnly,exactlyThoseThree,subset:[...subset]}));
