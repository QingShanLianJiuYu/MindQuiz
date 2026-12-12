import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [oldRoot, newRoot] = process.argv.slice(2);
assert.ok(newRoot, 'node neighbors.mjs <original source> <revised source>');
const load = (dir,name) => import(pathToFileURL(resolve(dir,'js',name + '.js')));
const old = await load(oldRoot,'productContent');
const next = await load(newRoot,'productContent');
const engines = await Promise.all([oldRoot,newRoot].map(async path => (await load(path,'tests')).TestEngine));
for (const id of ['communication-style','happiness-source']) {
  const bank = old.getCandidateTest(id);
  const updated = next.getCandidateTest(id);
  assert.deepEqual(updated, bank);
  assert.equal(bank.questions.length,6);
  assert.ok(bank.questions.every(q => q.options.length === 4));
  const digest = createHash('sha256');
  const turns = Array.from({length:4 ** 6}, (_,index) => {
    const path = index.toString(4).padStart(6,'0');
    const scores = Object.fromEntries(Object.keys(bank.results).map(k => [k,0]));
    const pair = engines.map((ctor,i) => {
      const e = new ctor();
      e.startTest(i ? updated : bank);
      for (const [j,slot] of [...path].entries()) {
        assert.ok(e.selectAnswer(j,Number(slot)));
        if (j !== 5) assert.ok(e.goNext());
        if (!i) for (const [k,w] of Object.entries(bank.questions[j].options[Number(slot)].scores)) scores[k] += w;
      }
      return { answers:e.answers, result:e.calculateResult() };
    });
    const [left,right] = pair;
    assert.deepEqual(left,right);
    const report = old.buildCandidateReport(bank,left.result,left.answers);
    assert.deepEqual(next.buildCandidateReport(updated,right.result,right.answers),report);
    const winners = Object.keys(scores).filter(k => scores[k] === Math.max(...Object.values(scores)));
    assert.deepEqual(report.winners.map(r => r.key),winners);
    assert.deepEqual(Object.fromEntries(left.result.allScores.map(r => [r.key,r.score])),scores);
    digest.update(JSON.stringify([path,report])+'\n');
    return { ...left, path, vector:JSON.stringify(scores), winners:winners.join(',') };
  });
  const sample = { id, valid:turns.length, digest:digest.digest('hex'), mismatches:0, equal:0, acceptedOld:0, acceptedNew:0, changedWinnerOld:0 };
  for (const left of turns) for (let q=0;q<6;q++) for (let j=0;j<4;j++) {
    if (j === Number(left.path[q])) continue;
    const right = turns[parseInt(left.path.slice(0,q) + j + left.path.slice(q+1),4)];
    if (left.vector === right.vector) { sample.equal++; continue; }
    sample.mismatches++;
    if (old.buildCandidateReport(bank,left.result,right.answers)!==null) {
      sample.acceptedOld++;
      if (left.winners!==right.winners) sample.changedWinnerOld++;
    }
    if(next.buildCandidateReport(updated,left.result,right.answers)!==null) sample.acceptedNew++;
  }
  assert.equal(sample.mismatches+sample.equal,turns.length * 6 * 3);
  console.log(JSON.stringify(sample));
  if (sample.acceptedNew) process.exitCode=1;
}
