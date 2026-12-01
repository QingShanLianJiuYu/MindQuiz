import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const repo = process.argv[2];
assert.ok(repo, 'Pass the MindQuiz repository path');
const git = (...args) => execFileSync('git', ['-C', repo, ...args]);
const frozen = git('rev-parse', '1b55a5d^{commit}').toString().trim();
const moduleBytes = ['js/data.js','js/tests.js'].map(path => git('show', `${frozen}:${path}`));
const [{ allTests }, { TestEngine }] = await Promise.all(moduleBytes.map(bytes => import(`data:text/javascript;base64,${bytes.toString('base64')}`)));
const test = allTests.find(item => item.id === 'life-movie');
const keys = ['adventure','romance','family','mystery','fantasy'];
assert.deepEqual(Object.keys(test.results),keys);
const declared = [
  { type: 'change_attitude', keys: [['romance','adventure'],['mystery','romance'],['adventure','family'],['family','romance']] },
  { type: 'entertainment_preference', keys: [['family','romance'],['adventure','mystery'],['fantasy','mystery'],['romance','mystery']] },
];
const rows = declared.map(({type,keys:destinations},index) => {
  const question = test.questions[index+1];
  assert.equal(question.type,type);
  return { sequence:index+2, type, options: question.options.map(({letter,scores},option) => {
    const [primary,second] = destinations[option];
    assert.deepEqual(scores,{[primary]:3,[second]:1});
    return {letter,primary,secondary:second};
  }) };
});

const vectors = [
  {id:'similar-active-A', letters:'AAADDAA', expected:[8,10,7,0,3], winner:'romance'},
  {id:'similar-active-C', letters:'ACADDAA', expected:[10,7,8,0,3], winner:'adventure'},
  {id:'writing-feelings', letters:'BBBABAD', expected:[3,8,5,10,2], winner:'mystery'},
  {id:'two-motives-one-input', letters:'BCDABAA', expected:[4,9,3,7,5], winner:'romance'},
  {id:'alternative-genre-choice', letters:'BCCABAA', expected:[4,6,3,7,8], winner:'fantasy'},
];
const fixed = vectors.map(vector => {
  const engine = new TestEngine();
  engine.startTest(test);
  const totals = Object.fromEntries(keys.map(key => [key,0]));
  for (const [question,letter] of [...vector.letters].entries()) {
    const index = letter.charCodeAt(0)-65;
    const option = test.questions[question].options[index];
    assert.equal(option.letter,letter);
    for (const [key,weight] of Object.entries(option.scores)) totals[key]+=weight;
    assert.equal(engine.selectAnswer(question,index),true);
  }
  const result = engine.calculateResult();
  assert.deepEqual(keys.map(key => totals[key]),vector.expected);
  assert.deepEqual(keys.map(key => result.allScores.find(entry => entry.key === key).score),vector.expected);
  assert.equal(result.key,vector.winner);
  return {...vector,visibleResult:result.name};
});

const path = new URL('./mini-scene.json',import.meta.url);
const candidateText = readFileSync(path);
const candidate = JSON.parse(candidateText);
assert.equal(candidate.id,'life-scene-writing');
assert.equal(candidate.options.length,5);
assert.equal(new Set(candidate.options.map(option => option.id)).size,5);
assert.equal(new Set(candidate.options.map(option => option.frame)).size,5);
assert.equal(new Set(candidate.options.map(option => option.prompt)).size,5);
for (const option of candidate.options) {
  assert.deepEqual(Object.keys(option),['id','text','frame','prompt']);
  assert.ok(option.prompt.endsWith('？'));
  assert.ok(!Object.values(option).some(text => /匹配度|心理年龄|最适合|人生类型/u.test(text)));
}
const blind = readFileSync(new URL('./blind-scene.md',import.meta.url),'utf8');
for (const option of candidate.options) {
  for (const copy of [option.text,option.frame,option.prompt]) assert.ok(blind.includes(copy));
}
writeFileSync(new URL('./frozen-check.json',import.meta.url),JSON.stringify({
  commit:frozen, sourceHashes: Object.fromEntries(['js/data.js','js/tests.js'].map((name,index)=>[name,createHash('sha256').update(moduleBytes[index]).digest('hex')])),
  resultOrder:keys, rows, fixed, candidateSha256:createHash('sha256').update(candidateText).digest('hex'),
  scope:'Synthetic fixed old inputs with separate raw addition. Candidate is paper prose only; structural checks and frozen blind-text parity, no app implementation, legal or audience gate.',
},null,2)+'\n');
console.log('8 legacy mapping keys, 5 fixed counterexamples, and 5 original paper mappings verified.');
