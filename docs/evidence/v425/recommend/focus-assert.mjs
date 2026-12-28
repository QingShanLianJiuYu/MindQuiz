// Check the two runs individually. The first one intentionally exposes a failure after Enter.
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [edition,path]=process.argv.slice(2);
const profiles={
  'focus-c':{manifest:'2956b08f7b400d7ff3e5b26b8b7aae6dc713a1c0dac498c123b24d05fad7e441',count:2},
  'focus-d':{manifest:'02a1d6a0d4a2966935829bfb083dad7e29e64a665559863204cfbd23e8e892bc',count:4},
};
assert((!edition&&!path)||(Object.hasOwn(profiles,edition)&&path));
for(const [name,profile] of Object.entries(profiles)){
  if(edition&&edition!==name)continue;
  const dir=path?resolve(path):fileURLToPath(new URL(name+'/',import.meta.url));
  const record=JSON.parse(readFileSync(join(dir,'results.json')));
  const fixed=name==='focus-d';
  assert.equal(record.manifest,profile.manifest);
  assert(record.complete&&!record.incomplete);
  assert.deepEqual(record.errors,[]);
  assert.deepEqual(record.runs.map(r=>r.tag),['saved-mouse','saved-touch','empty-mouse','empty-touch'].slice(0,profile.count));
  for(const r of record.runs){
    const clicks=r.events.filter(e=>e.type==='click');
    const downs=r.events.filter(e=>e.type==='pointerdown');
    assert.equal(downs.length,2);
    assert(r.hit&&r.aligned.hit&&r.calibrationReturned&&r.noSummary);
    assert(r.events.every(e=>e.trusted));
    assert(downs.every(e=>e.kind===r.kind));
    assert.deepEqual(downs[0].point,downs[1].point);
    assert.deepEqual(downs[0].point,[r.p.x,r.p.y]);
    assert.deepEqual(clicks.map(e=>e.action),['open-recommend',r.saved?'restart-test':'start-test']);
    assert.equal(clicks[1].time-clicks[0].time,r.gap);
    assert(r.gap>0&&(r.gap<=r.limit||clicks[1].detail>1));
    assert(clicks[1].prevented&&r.sameRaw&&r.screen.intro&&r.screen.returnOffered&&r.screen.resume===r.saved);
    if(r.saved)assert.match(r.before,/^[0-9a-f]{64}$/);else assert.equal(r.before,null);
    assert.equal(r.before,r.after);
    const action= fixed?'test-modal-title':'restart-test';
    assert.equal(r.screen.focus,action);
    assert.equal(r.enter.focusBefore,action);
    assert.deepEqual(r.enter.keys.map(k=>k.type),['keydown','keyup']);
    assert(r.enter.keys.every(k=>k.key==='Enter'&&k.trusted&&!k.repeat));
    assert.equal(r.enter.keys[0].focus,action);
    if(!fixed){
      assert.equal(r.enter.events.length,1);
      const [e]=r.enter.events;
      assert(e.trusted&&e.type==='click'&&e.action==='restart-test'&&e.detail===0&&!e.prevented);
      assert(!r.enter.unchanged&&!r.originalReturned&&r.back.intro);
      assert.equal(r.enter.raw,null);
      assert.equal(r.enter.screen.current,'1');
      assert.equal(r.enter.screen.answered,'0');
    }else{
      assert.equal(r.enter.events.length,0);
      assert(r.enter.unchanged&&r.enter.screen.intro&&r.enter.screen.returnOffered&&r.enter.screen.resume===r.saved);
      assert.equal(r.enter.raw,r.before);
      assert.equal(r.returnMethod,'Escape');
      assert(r.originalReturned&&r.focusRestored&&r.back.report&&r.back.focus==='open-recommend');
    }
    console.log(JSON.stringify({name,tag:r.tag,clickGapMs:+r.gap.toFixed(1),within350:r.gap<=350,detail:clicks[1].detail,focusBeforeEnter:r.enter.focusBefore,enterClicked:r.enter.events.length,originalReturned:r.originalReturned}));
  }
  const selected=path?Object.keys(record.shots).map(k=>[k,join(dir,k+'.png')]):fixed
    ?['saved-mouse-enter','saved-mouse-back','empty-touch-enter'].map(k=>[k,join(dir,k+'.png')])
    :[['saved-mouse-after',join(dir,'..','focus-d','saved-mouse-enter.png')],['saved-mouse-enter',join(dir,'..','initial','saved-touch-after.png')]];
  for(const [k,f] of selected)assert.equal(createHash('sha256').update(readFileSync(f)).digest('hex'),record.shots[k]);
}
