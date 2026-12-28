import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = name => readFileSync(new URL(name+'.jsonl',import.meta.url),'utf8').trim().split('\n').map(line=>JSON.parse(line));
const digests={
  A:'cff588e6dd2d006c458ad4e779eab8da5724ed9148eaa9bddb6056b369238ea7',
  C:'13ed27af37f07f6c071bbebcdf737d2532b0f251da1d421a231eb167e0cd6e99',
};
for (const [file,total,after] of [['before',2,false],['first/triple',3,false],
    ['final/triple',3,true],['final/five-after',2,true],['final/v32-after',2,true]]) {
  const [meta,...rows]=read(file);
  if(after)assert.equal(meta.digest, digests[file.includes('five')?'A':'C']);
  assert.equal(rows.length,total===2?4:2);
  assert.equal(new Set(rows.map(x=>x.id)).size,rows.length);
  for (const r of rows) {
    const all=r.id.startsWith('clear-history-');
    assert.ok(r.unrelated);
    const clicks=r.events.filter(e=>e[0]==='click');
    assert.equal(clicks.length,total);
    for(const kind of ['pointerdown','click']) {
      const events=r.events.filter(e=>e[0]===kind);
      assert.equal(events.length,total);
      assert.ok(events.every(e=>e[2]));
      assert.equal(events[0][1],all?'candidate-clear-history':'candidate-remove-one');
      assert.ok(events.slice(1).every(e=>e[1]==='candidate-remove-confirm'));
    }
    for(let i=1;i<total;i++)assert.ok(clicks[i][3]>1||clicks[i][5]-clicks[i-1][5]<=500);
    if(total===3)assert.ok(clicks[2][5]-clicks[0][5]>500);
    assert.equal(r.unchanged,after);
    assert.equal(r.confirm,after);
    assert.equal(r.count,after?2:all?0:1);
    if(after)assert.equal(r.focus,'candidate-remove-cancel');
  }
  console.log(file,rows.length);
}
for(const dir of ['first','final']) {
  const [m,...rows]=read(dir+'/intro/events');
  const fixed=dir==='final';
  assert.equal(m.engine,'webkit');
  if(fixed)assert.equal(m.digest,digests.A);
  assert.deepEqual(rows.map(row=>row.label),['catalog-touch','lookup-touch']);
  for(const r of rows){
    const clicks=r.trace.filter(e=>e.type==='click');
    assert.equal(clicks.length,3);
    assert.deepEqual(r.errors,[]);
    assert.ok(r.inScope&&r.tripleHit);
    assert.deepEqual(clicks.map(e=>e.prevented),[false,true,fixed]);
    assert.equal(r.result,fixed?'protected':'draft-changed');
    assert.equal(r.start.bytes,201);
    if(fixed) {
      assert.deepEqual(r.start,r.end);
      assert.ok(r.cleared&&r.keyboardSafe);
    } else assert.equal(r.end.bytes,0);
  }
  console.log(dir,rows.length);
}
for (const scope of ['five','v32']) {
  const [m,all,one,h,d]=read('final/'+scope+'-single');
  assert.equal(m.digest,digests[scope==='five'?'A':'C']);
  assert.equal(all.repeatRemoval,'clear-history');
  assert.equal(one.repeatRemoval,'remove-one');
  assert.ok(h.batchInvalidated&&h.draftPreserved&&h.focusRechecked);
  assert.ok(d.draftLookup&&!d.initialReads&&!d.writes&&d.resumed===2);
}
