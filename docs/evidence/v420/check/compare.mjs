// Compare the two delayed-lock runs using only receipts.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const [a,b]=process.argv.slice(2).map(path=>JSON.parse(readFileSync(path)));
const values=['path','state','prior','tests','operations','final','waited','retryAttempts','afterExit'];
assert.deepEqual(a.tests,b.tests);
assert.equal(a.cases.length,b.cases.length);
const flags={};
let noReportWarningAfterDeletion=0, neutralConflict=0, unknownFirstSave=0;
for(const [i,x] of a.cases.entries()){
  const y=b.cases[i];
  for(const k of values)assert.deepEqual(x[k],y[k],x.path+' '+x.state+' '+k);
  for(const issue of x.issue)flags[issue]=(flags[issue]||0)+x.tests;
  assert.deepEqual(y.issue,[]);
  if(['deleted','changed'].includes(y.state)&&y.path!=='failed-then-submit'){
    assert.match(y.warning,/不一致/);
    assert.equal(y.operations,'');
    neutralConflict+=y.tests;
  }
  if(y.path==='failed-then-submit'&&y.state==='deleted'){
    assert.equal(y.warning,'');
    noReportWarningAfterDeletion+=y.tests;
  }
  if(y.path==='save-submit'&&y.state==='busy'&&!y.prior){
    assert.match(y.warning,/无法确认/);
    unknownFirstSave+=y.tests;
  }
  if(y.state==='deleted')assert.doesNotMatch((y.notice??'')+y.warning,/已保留|可能仍在/);
}
console.log(JSON.stringify({first:a.manifest,second:b.manifest,compared:b.count,
  unchangedAcrossAll:values,oldFlags:flags,remainingFlags:{},neutralConflict,noReportWarningAfterDeletion,unknownFirstSave},null,2));
