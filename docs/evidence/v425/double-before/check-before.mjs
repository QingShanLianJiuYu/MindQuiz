// Assert actual results independently of the original hit-target probe.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const [meta,...rows]=(await readFile(process.argv[2] || 'before/events.jsonl','utf8')).trim().split('\n').map(JSON.parse);
assert.equal(meta.engine,'chromium');
assert.equal(meta.digest,'b569ef62470c69a4257b054ac14c96a272795475b97da7d7317afb993e22315d');
assert.deepEqual(rows.map(r=>r.mode),['mouse','touch']);
for(const row of rows){
  const {mode,trace,x,y,clickDelta,start,end}=row;
  const clicks=trace.filter(e=>e.type==='click');
  assert.deepEqual(clicks.map(e=>e.target),['open-intro','restart-test']);
  assert.equal(clicks[0].test,'communication-style');
  assert(clicks.every(e=>e.trusted && !e.prevented && e.kind===mode && e.x===x && e.y===y));
  assert(clickDelta>=0 && clickDelta<=350);
  assert.equal(clickDelta,Math.round((clicks[1].t-clicks[0].t)*1000)/1000);
  assert(start.bytes>0 && /^[a-f\d]{64}$/.test(start.sha256));
  assert.deepEqual(end,{bytes:0,sha256:null});
  assert.equal(row.preserved,false);
  assert.equal(row.first,'1');
  assert.equal(row.canResume,false);
  assert.deepEqual(row.errors,[]);
  console.log(mode,clickDelta+' ms',start.bytes+' -> 0 bytes');
}
