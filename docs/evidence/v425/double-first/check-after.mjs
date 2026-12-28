// Read receipts without a browser. Missed inputs never establish protection.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const seen=new Set(), failures=[];
const files=process.argv.length>2?process.argv.slice(2):['chromium/events.jsonl','webkit/events.jsonl'];
const ms=(a,b)=>Math.round((b.t-a.t)*1000)/1000;
for(const file of files){
  const [meta,...results]=(await readFile(file,'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(meta.digest,'fe8d8a96eef5570b745db65ba198aac7b8a82d9b85a920bfa2bf4fdff0c695fa');
  assert.deepEqual(results.map(r=>r.label),meta.cases);
  for(const r of results){
    const {label,x,y,trace=[],result,deliberate}=r;
    const clicks=trace.filter(e=>e.type==='click'),downs=trace.filter(e=>e.type==='pointerdown');
    const hit=clicks.length===2 && downs.length===2 && clicks[0].target===r.opener && clicks[1].target==='restart-test'
      && downs[1].target==='restart-test' && [...clicks,...downs].every(e=>e.trusted) && !clicks[0].prevented
      && downs.every(e=>Math.hypot(e.x-x,e.y-y)<=1);
    const inScope=hit && (ms(...clicks)<=350 || clicks[1].detail>1);
    console.log(meta.engine,label,result,x,y,r.clickDelta,clicks[1]?.detail,deliberate?.delta);
    assert.deepEqual(r.errors,[]);
    assert.equal(r.opener,label.startsWith('catalog')?'open-intro':'candidate-draft-intro');
    assert.equal(r.doubleHit,hit);
    assert.equal(r.inScope,inScope);
    for(const box of [r.cardBox,r.clearBox]){
      assert(box.x<x && x<box.x+box.width && box.y<y && y<box.y+box.height);
    }
    if(clicks.length>=2)assert.equal(r.clickDelta,ms(...clicks));
    if(downs.length>=2)assert.equal(r.downDelta,ms(...downs));
    if(result==='draft-changed'){
      assert.equal(meta.engine,'webkit');
      assert(hit && !clicks[1].prevented && !r.preserved && !r.canResume);
      assert.equal(r.start.bytes,201);
      assert.deepEqual(r.end,{bytes:0,sha256:null});
      assert.deepEqual(r.question,['1']);
      assert(downs.every(e=>e.kind==='touch') && clicks.every(e=>e.kind==='mouse'));
      failures.push([label,r.clickDelta,clicks[1].detail,inScope]);
      continue;
    }
    assert(inScope);
    assert.equal(result,'protected');
    assert(clicks[1].prevented && r.canResume && r.preserved && !r.question.length);
    assert.deepEqual(r.start,r.end);
    assert(r.start.bytes>0 && /^[a-f0-9]{64}$/.test(r.start.sha256));
    assert.equal(deliberate.delta,ms(clicks[1],deliberate.followup));
    const e=deliberate.followup;
    assert(e.trusted && !e.prevented && e.target==='restart-test' && deliberate.delta>350);
    assert.deepEqual(deliberate.end,{bytes:0,sha256:null});
    assert.deepEqual(deliberate.question,['1']);
    seen.add(meta.engine+' '+label);
  }
}
console.log('Distinct protected cases',seen.size);
assert.equal(seen.size,6);
assert.deepEqual(failures,[['catalog-touch',308,1,true],['lookup-touch',406,1,false]]);
