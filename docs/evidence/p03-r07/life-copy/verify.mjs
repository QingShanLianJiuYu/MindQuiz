import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [beforeRoot, afterRoot, output] = process.argv.slice(2);
assert.ok(beforeRoot && afterRoot, 'pass both frozen source directories');
const scoped = (root, asset) => import(pathToFileURL(resolve(root, asset)));
const { allTests: beforeData } = await scoped(beforeRoot, 'js/data.js');
const { allTests: afterData } = await scoped(afterRoot, 'js/data.js');
const { TestEngine: BeforeEngine } = await scoped(beforeRoot, 'js/tests.js');
const { TestEngine: AfterEngine } = await scoped(afterRoot, 'js/tests.js');

const before = beforeData.find(item=>item.id==='life-movie');
const after = afterData.find(item=>item.id==='life-movie');
const oldText = '分析原因，制定方案，一步一步定位问题其根源';
const newText = '分析原因，制定方案，一步一步定位问题的根源';
assert.equal(before.questions[4].options[1].text,oldText);
assert.equal(after.questions[4].options[1].text,newText);
assert.equal(before.questions[4].type,'difficulty_response');
assert.equal(after.questions[4].options[1].letter,'B');
const reverted = JSON.parse(JSON.stringify(afterData));
reverted.find(item=>item.id==='life-movie').questions[4].options[1].text=oldText;
assert.deepEqual(reverted,JSON.parse(JSON.stringify(beforeData)), 'all other registered product data identical');
assert.ok(!('versions' in before) && !('versions' in after), 'legacy questions have no content/scoring/report version fields');

const names={A:'adventure',R:'romance',F:'family',M:'mystery',X:'fantasy'};
const legacyOrder = Object.values(names);
const fields = [
  ['AR','RF','FM','MX'],
  ['RA','MR','AF','FR'],
  ['FR','AM','XM','RM'],
  ['MX','XA','RF','AR'],
  ['AR','MX','XR','FR'],
  ['RF','XA','AM','MX'],
  ['XA','MR','AM','FR'],
];
function manual(indices) {
  const totals=Object.fromEntries(legacyOrder.map(key=>[key,0]));
  for (const [question, option] of indices.entries()) {
    const [main, secondary]=fields[question][option];
    totals[names[main]]+=3;
    totals[names[secondary]]+=1;
  }
  return totals;
}
function score(Engine,def,indices) {
  const engine=new Engine();
  engine.startTest(def);
  for (const [question, option] of indices.entries()) assert.equal(engine.selectAnswer(question,option),true);
  return engine.calculateResult();
}
const complete = 4**fields.length;
const winnerCounts=Object.fromEntries(legacyOrder.map(key=>[key,0]));
const tieCounts={};
for(let i=0;i<complete;i++){
  const indices=[...i.toString(4).padStart(7,'0')].map(Number);
  const scores=manual(indices);
  const max=Math.max(...Object.values(scores));
  const leading=legacyOrder.filter(key=>scores[key]===max);
  const prior=score(BeforeEngine,before,indices);
  const patched=score(AfterEngine,after,indices);
  assert.deepEqual(Object.fromEntries(prior.allScores.map(({key,score})=>[key,score])),scores);
  assert.equal(prior.key,leading[0]);
  assert.deepEqual(patched,prior,indices.join(''));
  winnerCounts[patched.key]++;
  tieCounts[leading.length]=(tieCounts[leading.length]??0)+1;
}
const sources={};
for(const asset of ['index.html','js/data.js','js/tests.js','js/history.js','js/components.js','js/main.js','js/share.js']){
  sources[asset]={};
  for(const [side, root] of [['before',beforeRoot],['after',afterRoot]]){
    sources[asset][side]=createHash('sha256').update(await readFile(resolve(root,asset))).digest('hex');
  }
  if(asset!=='js/data.js') assert.equal(sources[asset].before,sources[asset].after,asset);
}
const final={
  outcome:'passed', beforeCommit:'55625169d5ee5f495881560b7eb6c5ef2986f016',node:process.version,
  changedOnly:{file:'js/data.js',testId:before.id,questionNumber:5,questionType:'difficulty_response',option:'B',optionIndex:1,oldText,newText},
  scope:'Four options across seven real legacy items. Each synthetic full attempt checked against independent hand-transcribed weights and evaluated both before and after by legacy engine; full result objects are compared. No repo writes.',
  totalCombinations:complete,sameFullResultObjects:complete,manualOracleMatches:complete,tieCounts,winnerCounts,
  fields, sources,
};
const frozen = JSON.parse(await readFile(new URL('./exhaustive-life-copy.json', import.meta.url), 'utf8'));
assert.deepEqual(sources, frozen.sources);
if (output) await writeFile(output,JSON.stringify(final,null,2)+'\n');
console.log(JSON.stringify({outcome:final.outcome,totalCombinations:complete,tieCounts,winnerCounts}));
