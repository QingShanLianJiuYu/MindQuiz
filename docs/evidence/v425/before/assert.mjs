// Validate the archive without Playwright, or check one freshly replayed directory.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve, join} from 'node:path';
const replay=process.argv[2];
const dir=replay?resolve(replay):fileURLToPath(new URL('.',import.meta.url));
const read=name=>readFileSync(join(dir,name));
const record=JSON.parse(read('results.json'));
const ids=['spirit-animal','communication-style','happiness-source','ei-person','meeting-role'];
assert.equal(record.manifest,'b569ef62470c69a4257b054ac14c96a272795475b97da7d7317afb993e22315d');
assert(record.complete&&record.onePage&&!record.incomplete);
assert.deepEqual(record.viewport,[390,844]);
assert.deepEqual(record.errors,[]);
assert.equal(record.externalRequests,0);
assert.deepEqual(record.emptyStorage,{});
const {empty,two}=record.observations;
assert.deepEqual(empty,two);
assert.equal(empty.initialFocus.tag,'BODY');
assert.equal(empty.historyFocus.tag,'BODY');
assert(!empty.introVisible&&!empty.resumeVisible);
assert.deepEqual(empty.cards.map(t=>t.id),ids);
assert.deepEqual(empty.tabs.map(t=>t.test??t.href),['#tests-section','#candidate-home','#tests-section','#history-section','#candidate-privacy',...ids]);
assert.deepEqual(empty.controls.map(n=>n.action),[...Array(5).fill(null),...Array(5).fill('open-intro')]);
assert.match(empty.historyText,/当前地址还没有摘要。/);
assert.match(empty.historyAfterNavigation,/续答进度单独保存。/);
assert.equal(empty.historyText,empty.historyAfterNavigation);
assert(record.unchangedThroughHistory&&record.unchangedThroughScan&&record.rawUnchangedAfterResume);
assert.deepEqual(record.scan.map(t=>t.id),ids);
assert.deepEqual(record.scan.map(t=>t.afterReturn.test),ids);
assert(record.scan.every(t=>t.focus.id==='test-modal-title'));
assert.deepEqual(record.scan.filter(t=>t.canResume).map(t=>[t.id,t.activation,t.progress]),[
  ['ei-person',7,'已答 1 / 7 题 · 回到第 2 题'],
  ['meeting-role',9,'已答 2 / 5 题 · 回到第 3 题']
]);
assert.deepEqual(record.saved.map(t=>t.id),ids.slice(-2));
assert.deepEqual(record.direct.map(t=>t.id),ids.slice(-2));
for(const [i,save] of record.saved.entries()){
  const id=save.id;
  assert.match(save.receipt,/本机已保存进度/);
  assert.match(save.help,/从介绍页继续/);
  assert.match(save.exit,/在测试介绍页继续/);
  assert.equal(save.afterExitFocus.test,id);
  const original=save.storage[id];
  for(const current of [original,record.afterReloadStorage[id],record.storageAfterResume[id]]){
    assert(current.contentAndScoringMatch&&current.answersMatch&&current.unexpired);
    assert(current.remainingSeconds>0&&current.remainingSeconds<=86400);
    assert.equal(current.answered,i+1);
    assert.equal(current.returnTo,i+2);
    assert.equal(current.rawSha256,original.rawSha256);
  }
  const resume=record.direct[i];
  assert.equal(resume.activations,2);
  assert.equal(resume.answered,i+1);
  assert.equal(resume.current,i+2);
  assert(resume.enabled);
  assert.equal(resume.active.id,'test-modal-title');
  assert.equal(resume.afterExitFocus.test,id);
}
const screens=replay?Object.keys(record.screens):['two-home','two-history','intro-ei-person','intro-meeting-role'];
for(const name of screens){
  const bytes=read(name+'.png'),info=record.screens[name];
  assert.equal(createHash('sha256').update(bytes).digest('hex'),info.sha256);
  assert.equal(bytes.readUInt32BE(16),info.width);
  assert.equal(bytes.readUInt32BE(20),info.height);
}
if(!replay){
  const pixels=JSON.parse(read('pixel-check.json'));
  assert.equal(record.screens['empty-history'].sha256,record.screens['two-history'].sha256);
  assert.equal(pixels.history.differentPixels,0);
  assert.equal(pixels.home.differentPixels,49);
  assert.deepEqual(pixels.home.inclusiveBoundsXYXY,[254,38,302,38]);
}
console.log(JSON.stringify({mode:replay?'replay':'archive',engine:record.engine,manifest:record.manifest,sameContentAndFocus:true,screens:screens.length,discoveries:[7,9],directActionsPerTest:2,rawUnchanged:true}));
