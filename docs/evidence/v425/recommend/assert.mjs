import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [version,path]=process.argv.slice(2);
const profiles={
 initial:{manifest:'fe8d8a96eef5570b745db65ba198aac7b8a82d9b85a920bfa2bf4fdff0c695fa',images:['saved-mouse-card','saved-touch-after','saved-mouse-back']},
 protected:{manifest:'2956b08f7b400d7ff3e5b26b8b7aae6dc713a1c0dac498c123b24d05fad7e441',images:['saved-touch-after','empty-mouse-after']}
};
assert((!version&&!path)||(Object.hasOwn(profiles,version)&&path));
for(const [name,profile] of Object.entries(profiles)){
 if(version&&version!==name)continue;
 const root=path?resolve(path):fileURLToPath(new URL(name+'/',import.meta.url));
 const r=JSON.parse(readFileSync(join(root,'results.json')));
 assert.equal(r.manifest,profile.manifest);
 assert(r.complete&&!r.incomplete);
 assert.deepEqual(r.errors,[]);
 assert.deepEqual(r.runs.map(x=>x.tag),['saved-mouse','saved-touch','empty-mouse','empty-touch']);
 for(const row of r.runs){
   const clicks=row.events.filter(e=>e.type==='click');
   const downs=row.events.filter(e=>e.type==='pointerdown');
   assert.equal(downs.length,2);assert.deepEqual(downs[0].point,downs[1].point);
   assert(downs.every(e=>e.kind===row.kind));
   assert(row.events.every(e=>e.trusted));
   assert.deepEqual(clicks.map(e=>e.action),['open-recommend',row.saved?'restart-test':'start-test']);
   assert(row.hit&&row.aligned.hit&&row.calibrationReturned&&row.noSummary);
   assert(row.preview.returnOffered&&row.preview.resume===row.saved);
   assert.deepEqual(downs[0].point,[row.p.x,row.p.y]);
   assert.equal(clicks[1].time-clicks[0].time,row.gap);
   assert(row.gap>0);
   if(row.saved)assert.match(row.before,/^[a-f0-9]{64}$/);else assert.equal(row.before,null);
   if(name==='initial'){
     assert.equal(row.after,null);
     assert(!clicks[1].prevented&&!row.screen.returnOffered);
     assert.equal(row.screen.current,'1');assert.equal(row.screen.answered,'0');
     assert(row.back.intro&&!row.originalReturned);
   }else{
     assert.equal(row.after,row.before);
     assert.equal(row.limit,row.saved?500:350);
     assert(row.gap<=row.limit||clicks[1].detail>1);
     assert(clicks[1].prevented&&row.screen.returnOffered&&row.screen.intro);
     assert.equal(row.screen.resume,row.saved);
     assert(row.back.report&&row.originalReturned&&row.focusRestored);
     assert.equal(row.returnMethod,'Escape');
   }
   console.log(JSON.stringify({name,tag:row.tag,clickGapMs:+row.gap.toFixed(1),within350:row.gap<=350,detail:clicks[1].detail,prevented:clicks[1].prevented,kept:row.saved?row.before===row.after:null,originalReport:row.originalReturned}));
 }
 for(const image of path?Object.keys(r.shots):profile.images){
   const aliases={'saved-touch-after':'saved-mouse-enter','empty-mouse-after':'empty-touch-enter'};
   const file=!path&&name==='protected'?join(root,'..','focus-d',aliases[image]+'.png'):join(root,image+'.png');
   const bytes=readFileSync(file);
   assert.equal(createHash('sha256').update(bytes).digest('hex'),r.shots[image]);
 }
}
