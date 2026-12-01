import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

assert.ok(process.argv[2], 'pass the path of the frozen source checkout');
const sourceRoot = resolve(process.argv[2]);
const { allTests } = await import(pathToFileURL(resolve(sourceRoot, 'js/data.js')));
const { TestEngine } = await import(pathToFileURL(resolve(sourceRoot, 'js/tests.js')));

const sourceCommit = '2744b424c98702fa154281c31cfd04faca1cee83';
const movie = (adventure,romance,family,mystery,fantasy)=>({adventure,romance,family,mystery,fantasy});
const stress = (problemSolving,emotionRegulation,avoidance,supportSeeking)=>({problemSolving,emotionRegulation,avoidance,supportSeeking});
const fixed = [
  ['life-movie','AAADDAA',movie(8,10,7,0,3),'romance','Q2-A with six identical controls'],
  ['life-movie','ACADDAA',movie(10,7,8,0,3),'adventure','Q2-C with six identical controls'],
  ['life-movie','BBBABAD',movie(3,8,5,10,2),'mystery','Q2-B empathy and written feelings separates leading mystery from romance'],
  ['life-movie','BCDABAA',movie(4,9,3,7,5),'romance','Q3-D contains an unresolved case but yields romance against mystery'],
  ['stress-coping','BCBCBA',stress(3,10,9,2),'emotionRegulation','Q5-B and five identical controls'],
  ['stress-coping','BCBCCA',stress(3,7,11,3),'avoidance','Q5-C and five identical controls'],
  ['stress-coping','BBBBBB',stress(0,18,6,0),'emotionRegulation','all emotion-oriented choices'],
  ['stress-coping','DDDDDD',stress(6,0,0,18),'supportSeeking','all assistance-oriented choices'],
];
const actual = [];
for (const [id,letters,manualScores,winner,description] of fixed) {
  const test = allTests.find(t=>t.id===id);
  const engine = new TestEngine();
  engine.startTest(test);
  assert.equal(letters.length, test.questions.length);
  const choices = [...letters].map((letter,index)=>{
    const question=test.questions[index];
    const optionIndex=question.options.findIndex(option=>option.letter===letter);
    assert.equal(engine.selectAnswer(index,optionIndex),true);
    return { question:index+1,option:letter,description:question.options[optionIndex].text, weights:question.options[optionIndex].scores };
  });
  const scored=engine.calculateResult();
  assert.deepEqual(Object.fromEntries(scored.allScores.map(({key,score})=>[key,score])),manualScores);
  assert.equal(scored.key,winner);
  actual.push({id,letters,winner,description,manualScores,choices,actualResult:{
    name:scored.name,description:scored.description,profile:scored.profile,matchPercent:scored.matchPercent}});
}

const sourceHashes = {};
for (const filename of ['data.js','tests.js','history.js','main.js','components.js','share.js']) {
  sourceHashes['js/'+filename] = createHash('sha256').update(await readFile(resolve(sourceRoot, 'js', filename))).digest('hex');
}
const frozen = JSON.parse(await readFile(new URL('./fixed-source-audit.json', import.meta.url), 'utf8'));
assert.deepEqual(sourceHashes, frozen.sourceHashes);
const source = allTests.find(test=>test.id==='stress-coping');
assert.equal(source.questions[4].options.length,4);
const evidence={sourceCommit,sourceHashes,outcome:'passed',node:process.version,
  scope:'Frozen real legacy scorer with eight synthetic complete choices and manual totals. No real records, storage, network or production interaction.',
  fixedVectors:actual };
if (process.argv[3]) await writeFile(process.argv[3], JSON.stringify(evidence, null, 2)+'\n');
for (const record of actual) console.log(JSON.stringify({id:record.id,letters:record.letters,manualScores:record.manualScores,
  actualName:record.actualResult.name,matchPercent:record.actualResult.matchPercent}));
