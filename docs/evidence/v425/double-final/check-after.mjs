// Read receipts without a browser. Missed inputs never establish protection.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const seen=new Set();
const files=process.argv.length>2?process.argv.slice(2):['chromium/events.jsonl','webkit/events.jsonl'];
const ms=(a,b)=>Math.round((b.t-a.t)*1000)/1000;
for(const file of files){
  const [meta,...results]=(await readFile(file,'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(meta.digest,'02a1d6a0d4a2966935829bfb083dad7e29e64a665559863204cfbd23e8e892bc');
  assert.deepEqual(results.map(r=>r.label),meta.cases);
  for(const r of results){
    const {label,x,y,trace=[],result,deliberate}=r;
    const clicks=trace.filter(e=>e.type==='click'),downs=trace.filter(e=>e.type==='pointerdown');
    const hit=clicks.length===2 && downs.length===2 && clicks[0].target===r.opener && clicks[1].target==='restart-test'
      && downs[1].target==='restart-test' && [...clicks,...downs].every(e=>e.trusted) && !clicks[0].prevented
      && downs.every(e=>Math.hypot(e.x-x,e.y-y)<=1);
    const inScope=hit && (ms(...clicks)<=500 || clicks[1].detail>1);
    assert.equal(r.in350,hit && ms(...clicks)<=350);
    assert.equal(r.in500,hit && ms(...clicks)<=500);
    assert.equal(r.systemDouble,hit && clicks[1].detail>1);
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
    assert.equal(r.preserved,r.start.sha256===r.end.sha256);
    if(!inScope){assert.equal(result,hit?'outside-window':'miss');continue;}
    const downType=label.endsWith('-touch')?'touch':'mouse';
    const clickType=meta.engine==='webkit'?'mouse':downType;
    assert(downs.every(e=>e.pointerType===downType));
    assert(clicks.every(e=>e.pointerType===clickType));
    assert([...downs,...clicks].every(e=>Number.isInteger(e.pointerId)));
    assert(clicks.every((e,i)=>(e.pointerId===downs[i].pointerId)===(clickType===downType)));
    assert.equal(result,'protected');
    assert(clicks[1].prevented && r.canResume && r.preserved && !r.question.length);
    assert.deepEqual(r.start,r.end);
    assert.deepEqual(r.focus,{id:'test-modal-title',tag:'H2',heading:true});
    assert.deepEqual(r.enter.focus,r.focus);
    assert.deepEqual(r.enter.end,r.start);
    assert(r.keyboardSafe && r.enter.canResume);
    assert.deepEqual(r.enter.events.map(e=>e.type),['keydown','keyup']);
    assert(r.enter.events.every(e=>e.trusted && e.target==='H2' && e.key==='Enter'));
    assert(r.enter.events[0].t>=clicks[1].t && r.enter.events[1].t<=deliberate.followup.t);
    assert(r.start.bytes>0 && /^[a-f0-9]{64}$/.test(r.start.sha256));
    assert.equal(deliberate.delta,ms(clicks[1],deliberate.followup));
    const e=deliberate.followup;
    assert(e.trusted && !e.prevented && e.target==='restart-test' && deliberate.delta>500);
    assert.deepEqual(deliberate.end,{bytes:0,sha256:null});
    assert.deepEqual(deliberate.question,['1']);
    seen.add(meta.engine+' '+label);
  }
}
console.log('Distinct protected cases',seen.size);
if(process.argv.length===2)assert.equal(seen.size,8);
