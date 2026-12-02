import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { allTests } from '../../../../js/data.js';
import { TestEngine } from '../../../../js/tests.js';
import { listCandidateTests } from '../../../../js/productContent.js';

const digest = data=>createHash('sha256').update(data).digest('hex');
const source=await readFile(new URL('../../../../js/data.js',import.meta.url),'utf8');
const lines=source.split('\n');
const gitObjects=(await readFile(new URL('./legacy-source-objects.txt',import.meta.url),'utf8')).trim().split('\n');
assert.equal(gitObjects.length,3);
assert.equal(new Set(gitObjects).size, 1, 'the recorded legacy snapshots share a Git object');
const blobId = createHash('sha1').update(`blob ${Buffer.byteLength(source)}\0`).update(source).digest('hex');
assert.equal(blobId, gitObjects[0], 'the live legacy bank matches those snapshots');
assert.equal(allTests.length,30);
assert.equal(new Set(allTests.map(test=>test.id)).size,30);
const visibleCandidates=new Set(listCandidateTests().map(test=>test.id));
assert.equal(visibleCandidates.has('learning-style'),false);

function normalized(test) {
  const keys=Object.keys(test.results);
  return test.questions.map(question=>question.options.map(option=>keys.map(key=>option.scores[key]??0)));
}

const rows=allTests.map(test=>{
  const keys=Object.keys(test.results);
  const matrix=normalized(test);
  const fixedPositions=matrix[0].map((_,position)=>{
    const highest=matrix.map(question=>{
      const weights=question[position];
      const max=Math.max(...weights);
      return keys.filter((key,index)=>weights[index]===max&&max>0);
    });
    return highest.every(winners=>winners.length===1&&winners[0]===highest[0][0]);
  });
  const sourceLine=lines.findIndex(line=>line.includes(`id: '${test.id}'`))+1;
  assert.ok(sourceLine>0,test.id);
  assert.equal(test.questions.length,test.questionCount,test.id);
  const sourceFields=Object.keys(test).filter(key=>/author|source|rights|license|citation/.test(key));
  return {id:test.id,sourceLine,questions:test.questionCount,options:test.questions.reduce((sum,q)=>sum+q.options.length,0),
    results:keys,weightSha256:digest(JSON.stringify(matrix)),differentQuestionWeightRows:new Set(matrix.map(row=>JSON.stringify(row))).size,
    fixedLeadingPositions:fixedPositions.filter(Boolean).length,sourceFields,sameLegacyIdHasDistinctFiveCatalogCandidate:visibleCandidates.has(test.id)};
});
assert.equal(rows.reduce((sum,row)=>sum+row.questions,0),199);
assert.equal(rows.reduce((sum,row)=>sum+row.options,0),802);
assert.equal(rows.filter(row=>row.fixedLeadingPositions).length,19);
assert.equal(rows.filter(row=>row.differentQuestionWeightRows<row.questions).length,11);

const selected=allTests.find(test=>test.id==='learning-style');
const matrix=normalized(selected);
const expectedMatrix=[[3,1,0,0],[0,3,1,0],[0,0,3,1],[1,0,0,3]];
assert.deepEqual(matrix,Array.from({length:7},()=>expectedMatrix));
for(const id of ['decision-style','thinking-patterns','company-fit','stress-coping'])
  assert.deepEqual(normalized(allTests.find(test=>test.id===id)),Array.from({length:6},()=>expectedMatrix));
const fixedResults=['visual','auditory','kinesthetic','reading'];
const rowsFixed=fixedResults.map((key,index)=>{
  const engine=new TestEngine();
  engine.startTest(selected);
  for (let i=0;i<selected.questionCount;i++) assert.equal(engine.selectAnswer(i,index),true);
  const result=engine.calculateResult();
  assert.equal(result.key,key);
  assert.equal(result.score,21);
  assert.equal(engine.scores[fixedResults[(index+1)%4]],7);
  return {answerSequence:'ABCD'[index].repeat(selected.questionCount),key,scores:engine.scores};
});
const evidence={
  commit:'bfd75ffe9ea3a7a33f6268c51607c1f4ba8b47a2',legacyBankGitObject:gitObjects[0],
  bankSameAsPositionAndExhaustiveFixtures:true,legacyBankSha256:digest(source),legacy:rows,
  upgradeFocus:{matrix:expectedMatrix,rowsFixed,exactRelatedMatrixIds:['decision-style','thinking-patterns','company-fit','stress-coping'],
    oldResultDescriptionLines:[1443,1444,1445,1446]},
};
console.log(JSON.stringify(evidence,null,2));
