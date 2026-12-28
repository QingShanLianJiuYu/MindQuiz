import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
const editions={
  first:{manifest:'371c7d8a97f2a0a1f552be7df92eb15c1ff86b7905d4b20f5e24f033be9934b5',screens:['narrow-disclosure']},
  updated:{manifest:'fe8d8a96eef5570b745db65ba198aac7b8a82d9b85a920bfa2bf4fdff0c695fa',screens:['two-history','two-open','two-escape','intro-ei-person','intro-meeting-role','narrow-disclosure','narrow-item-1']}
};
const [version,folder]=process.argv.slice(2);
assert((!version&&!folder)||(Object.hasOwn(editions,version)&&folder),'node assert.mjs [first|updated output]');
for(const [id,edition] of Object.entries(editions)){
if(version&&version!==id)continue;
const dir=folder?resolve(folder):fileURLToPath(new URL(id+'/',import.meta.url));
const read=f=>readFileSync(join(dir,f));
const r=JSON.parse(read('results.json'));
assert.equal(r.manifest,edition.manifest);
assert(r.complete&&!r.incomplete&&r.onePage);
assert.equal(r.externalRequests,0);assert.deepEqual(r.errors,[]);
assert.deepEqual(r.observations.empty,r.observations.two);
assert.deepEqual(r.emptyStorage,{});
assert.equal(r.observations.two.tabs.at(-1).action,'candidate-find-drafts');
assert.deepEqual(r.afterReloadStorage['ei-person'].answered,1);
assert.deepEqual(r.afterReloadStorage['meeting-role'].answered,2);
assert(r.unchangedThroughHistory&&r.rawUnchangedAfterResume);
const states=new Map(r.transitions.map(t=>[t.stage,t]));
const labels=['什么样的社交方式让你恢复精力？','团队协作时，你愿意先做什么？'];
const stages=['two-escape','after-intro-escape','after-exit-ei-person','after-exit-meeting-role','narrow-escape'];
for(const s of stages){
  const state=states.get(s);assert(!state.expanded);assert.equal(state.focus.action,'candidate-find-drafts');
  assert.equal(state.visibleRows,0);assert.equal(state.retainedNodes,0);
}
for(const s of r.transitions){
  if(s.expanded)assert.deepEqual([...(s.titles??[])].sort(),s.stage==='empty-open'?[]:[...labels].sort());
  else assert(labels.every(label=>!s.history.includes(label)));
}
assert.deepEqual(r.journeys.map(t=>t.id),['ei-person','meeting-role']);
for(const [i,row] of r.journeys.entries()){
  const after=r.afterReloadStorage[row.id];
  assert(after.answersMatch&&after.unexpired&&after.remainingSeconds>0&&after.contentAndScoringMatch);
  assert.equal(after.rawSha256,r.storageAfterResume[row.id].rawSha256);
  assert.equal(after.rawSha256,r.saved[i].storage[row.id].rawSha256);
  assert.equal(row.current,i+2);assert.equal(row.answered,i+1);
  assert.equal(row.introFocus.id,'test-modal-title');assert.equal(row.questionFocus.id,'test-modal-title');
  assert.equal(row.afterExitFocus.action,'candidate-find-drafts');
}
const firstView=[];
for(const [key,layout] of Object.entries(r.layouts)){
  assert.equal(layout.width,layout.scrollWidth);
  assert(!layout.fields.some(f=>f.overflow));
  const field=layout.fields.find(f=>f.focus);
  if(key.startsWith('narrow-item-')){
    assert(labels.includes(field.text));
    assert(field.fullyInView);
  }
  if(key==='narrow-disclosure'||key==='standard-open'){
    const rows=layout.fields.filter(t=>labels.includes(t.text));
    assert.equal(rows.length,2);
    firstView.push({stage:key,fullyVisible:rows.filter(t=>t.fullyInView).length,rows:rows.map(t=>t.box)});
  }
}
const checked=[];
for(const name of folder?Object.keys(r.screens):edition.screens){
  const info=r.screens[name];
  const bytes=read(name+'.png');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),info.sha256);
  assert.equal(bytes.readUInt32BE(16),info.width);
  assert.equal(bytes.readUInt32BE(20),info.height);
  checked.push(name);
}
const narrow=r.layouts['narrow-disclosure'];
assert.deepEqual([narrow.width,narrow.height,narrow.rootFont],[320,568,'32px']);
assert.equal(narrow.fields.find(t=>t.focus)?.text,'收起进度列表');
const buttons=narrow.fields.filter(t=>labels.includes(t.text));
if(id==='updated'){
  const item=r.firstItem;
  assert(item.inView&&item.fits&&item.onTop&&buttons[0].fullyInView);
  assert.equal(item.label,buttons[0].text);
  assert.deepEqual(item.box.map(Math.round),buttons[0].box);
  const [left,top,right,bottom]=item.box;
  assert(left>=0&&top>=0&&right<=narrow.width&&bottom<=narrow.height&&top<bottom&&left<right);
}else if(!folder)assert(buttons.every(t=>!t.fullyInView));
if(!folder)assert.equal(r.screens['empty-history'].sha256,r.screens['two-history'].sha256);
console.log(JSON.stringify({edition:id,manifest:r.manifest,engine:r.engine,checked:checked.length,focusReturns:stages.length,noOverflow:true,rawUnchanged:true,firstView},null,2));
}
