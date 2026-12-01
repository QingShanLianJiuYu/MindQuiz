import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [source, output] = process.argv.slice(2);
assert.ok(source, 'pass the frozen 5562516 source checkout');
const load = relative => import(pathToFileURL(resolve(source, relative)));
const { allTests } = await load('js/data.js');
const { TestEngine } = await load('js/tests.js');
const { getCandidateTest, listCandidateTests } = await load('js/productContent.js');

// The legacy component's imported auth module reads DOM and window metadata.
globalThis.document = { querySelector: () => null };
globalThis.window = { addEventListener: () => {} };
const { renderResult, renderTestIntro } = await load('js/components.js');

const stress = allTests.find(test => test.id === 'stress-coping');
const decision = allTests.find(test => test.id === 'decision-style');
const stressKeys = ['problemSolving', 'emotionRegulation', 'avoidance', 'supportSeeking'];
const decisionKeys = ['rational', 'intuitive', 'emotional', 'practical'];
const letters = ['A', 'B', 'C', 'D'];
assert.deepEqual(Object.keys(stress.results), stressKeys);
const matrix = (test, keys) => test.questions.map(({ options }) => options.map(item => [item.letter, ...keys.map(key => item.scores[key] ?? 0)]));
const explicitMatrix = [['A',3,1,0,0],['B',0,3,1,0],['C',0,0,3,1],['D',1,0,0,3]];
assert.deepEqual(matrix(stress,stressKeys), stress.questions.map(() => explicitMatrix));
assert.deepEqual(matrix(stress,stressKeys),matrix(decision,decisionKeys));

let total = 0;
let tied = 0;
let gapOne = 0;
const examples = {};
function run(test, indexes) {
  const engine = new TestEngine();
  engine.startTest(test);
  indexes.forEach((optionIndex, questionIndex) => assert.equal(engine.selectAnswer(questionIndex,optionIndex),true));
  return engine.calculateResult();
}

for(let n=0;n<4**6;n++) {
  const indexes=n.toString(4).padStart(6,'0').split('').map(Number);
  const actual=run(stress,indexes);
  const decisionResult=run(decision,indexes);
  const counts=letters.map((_, index)=>indexes.filter(value=>value===index).length);
  const expected=counts.map((count,index)=>3*count+counts[(index+3)%4]);
  const raw=stressKeys.map(key=>actual.allScores.find(item=>item.key===key).score);
  assert.deepEqual(raw,expected);
  assert.deepEqual(decisionKeys.map(key=>decisionResult.allScores.find(item=>item.key===key).score),expected);
  assert.equal(actual.matchPercent,decisionResult.matchPercent);
  const ranking=[...expected].sort((a,b)=>b-a);
  const gap=ranking[0]-ranking[1];
  tied+=gap===0;
  gapOne+=gap===1;
  total++;
  const vector=indexes.map(index=>letters[index]).join('');
  if(['AAAAAA','BBBBBB','CCCCCC','DDDDDD','AABBCC','ABCDAB'].includes(vector)) {
    const legacyContainer={innerHTML:''};
    renderResult(actual,legacyContainer,[]);
    assert.ok(legacyContainer.innerHTML.includes(actual.name));
    assert.ok(legacyContainer.innerHTML.includes('匹配度'));
    examples[vector]={scores:expected,key:actual.key,resultName:actual.name,matchPercent:actual.matchPercent,
      authorityIndicators:['罕见','性格的核心标签','保持心理平衡','治愈者','冷静的观察者','天然的','最靠谱'].filter(needle=>legacyContainer.innerHTML.includes(needle))};
  }
}
assert.equal(tied,1000);
assert.equal(gapOne,960);
assert.equal(getCandidateTest(stress.id),null);
const intro={innerHTML:''};
renderTestIntro(stress,intro);
assert.ok(intro.innerHTML.includes('发现你是'));
const hashes=Object.fromEntries(['js/data.js','js/tests.js','js/components.js','js/productContent.js','js/history.js','js/share.js','js/paywall.js'].map(file=>[file, createHash('sha256').update(readFileSync(resolve(source,file))).digest('hex')]));
const frozen = JSON.parse(readFileSync(new URL('./mechanical-evidence.json', import.meta.url), 'utf8'));
assert.deepEqual(hashes, frozen.hashes);
if (output) writeFileSync(output,JSON.stringify({
  testedCandidateHeadAtStart:'5562516',
  scope:'Synthetic input. Direct use of the old engine and string-renderers, no browser or production access. Candidate IDs parsed through the real registration.',
  hashes,
  testId:stress.id,
  legacyQuestionIds:stress.questions.map(({type})=>type),
  stableResultKeysInOrder:stressKeys,
  commonWeightsByLetter:explicitMatrix,
  distinctChoiceVectors:total,
  topTies:tied,
  onePointLeads:gapOne,
  mechanicalEqualityToDecisionStyle:total,
  legacyIntroContainsIdentityDiscoveryClaim:true,
  examples,
  candidateTestIds:listCandidateTests().map(({id})=>id),
},null,2)+'\n');
console.log(`Stress legacy source/evidence: ${total} combinations, ${tied} top ties, ${gapOne} one-point leads.`);
