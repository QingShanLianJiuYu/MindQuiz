import assert from 'node:assert/strict';
import { allTests } from './source/js/data.js';
import { TestEngine } from './source/js/tests.js';

const checked = [
  {id:'stress-coping',choices:'ABCDAB',raw:[8,7,5,4],match:51,shares:[33,29,21,17]},
  {id:'happiness-source',choices:'AAABBB',raw:[9,9,4,2],match:54,shares:[38,38,17,8]},
  {id:'spirit-animal',choices:'ABCDABCDAB',raw:[9,9,8,7,6,6,5,5,3,2,1,1],match:50,shares:[15,15,13,11,10,10,8,8,5,3,2,2]},
];
const weightSizes=allTests.flatMap(test=>test.questions.flatMap(question=>question.options.flatMap(option=>Object.values(option.scores))));
assert.ok(weightSizes.every(value=>Number.isInteger(value)&&value>=0));
for(const vector of checked) {
  const config=allTests.find(test=>test.id===vector.id);
  const keys=Object.keys(config.results);
  const points=Object.fromEntries(keys.map(key=>[key,0]));
  const engine=new TestEngine();
  engine.startTest(config);
  const winningOptions=[];
  for(const [index,letter] of [...vector.choices].entries()) {
    const letterIndex=letter.charCodeAt(0)-65;
    const params=Object.entries(config.questions[index].options[letterIndex].scores);
    for(const [key,weight] of params) points[key]+=weight;
    const max=Math.max(...params.map(([,weight])=>weight));
    winningOptions.push(params.find(([,weight])=>weight===max)[0]);
    assert.equal(engine.selectAnswer(index,letterIndex),true);
  }
  const plausible=keys.map(key=>({key,raw:points[key]})).sort((a,b)=>b.raw-a.raw);
  const sum=plausible.reduce((acc,row)=>acc+Math.max(row.raw,0),0);
  const shares=plausible.map(row=>Math.round(100*Math.max(row.raw,0)/sum));
  const D=(plausible[0].raw-plausible[1].raw)/plausible[0].raw;
  const H=1-plausible.reduce((entropy,row)=> {
    const p=Math.max(0,row.raw)/sum;
    return entropy-(p>0?p*Math.log2(p):0);
  },0)/Math.log2(keys.length);
  const weighted=Object.fromEntries(keys.map(key=>[key,0]));
  winningOptions.forEach((key,index)=>{weighted[key]+=1+index/5;});
  const last=winningOptions.slice(-3);
  const C=Math.min(1,Math.max(...Object.values(weighted))/Object.values(weighted).reduce((a,b)=>a+b,0)+
    (last.every(key=>key===last[0])?0.1:0));
  const rules=0.4*D+0.3*H+0.3*C;
  const ring=Math.max(45,Math.min(98,Math.round(45+53/(1+Math.exp(-6*(rules-0.5))))));
  const actual=engine.calculateResult();
  assert.deepEqual(vector.raw,plausible.map(row=>row.raw));
  assert.deepEqual(vector.shares,shares);
  assert.equal(vector.match,ring);
  assert.deepEqual(actual.allScores.map(row=>row.score),vector.raw);
  assert.deepEqual(actual.allScores.map(row=>row.percent),vector.shares);
  assert.equal(actual.matchPercent,ring);
  assert.equal(actual.key,plausible[0].key);
  assert.equal(actual.subType,null);
  const k=actual.allScores.map(row=>row.key);
  console.log(JSON.stringify({id:vector.id,choices:vector.choices,result:actual.key,names:actual.allScores.map(row=>row.name),k,
    raw:vector.raw,total:sum,roundedShares:shares,roundedSharesTotal:shares.reduce((a,b)=>a+b,0),
    visibleShareSumBefore:shares.slice(0,5).reduce((a,b)=>a+b,0),ruleRing:ring,ruleInputs:{D,H,C},subType:null}));
}
console.log(JSON.stringify({kind:'source-audit',tests:allTests.length,assignedWeights:weightSizes.length,
  negativeWeights:weightSizes.filter(value=>value<0).length,maxWeight:Math.max(...weightSizes),
  subtypeSecondShareMaxByOrderingProof:50,configuredSubtypeMin:60}));
