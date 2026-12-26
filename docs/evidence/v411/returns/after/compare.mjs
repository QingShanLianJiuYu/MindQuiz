import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const [baseline,out] = process.argv.slice(2);
const read = async path => (await readFile(path,'utf8')).trim().split('\n').map(s=>JSON.parse(s));
const tests = ['large-text','small-touch','long-touch','small-key','long-key','desktop'];
for (const file of ['webkit','chromium','delay/webkit']){
  const expected=file.startsWith('delay')?tests.slice(0,1):tests;
  const old=await read(join(baseline,file+'.jsonl'));
  const entries=await read(join(out,file+'.jsonl'));
  assert.deepEqual(entries.at(-1),{total:expected.length,failed:0});
  assert.deepEqual(entries.filter(x=>x.viewport).map(x=>x.name),expected);
  for(const name of expected){
    const [box,focus,download]=entries.filter(x=>x.name===name);
    const [before,,oldDownload]=old.filter(x=>x.name===name);
    assert.deepEqual(box.viewport,before.viewport);
    assert.equal(box.mode,before.mode);
    assert.equal(box.font,before.font);
    assert.equal(box.count,before.count);
    assert.equal(focus.unintendedDownloads,0);
    assert.equal(focus.focus,'save-progress');
    assert.equal(download.downloads,1);
    assert.deepEqual(download.errors,[]);
    for(const prop of ['bytes','sha256','file'])assert.equal(download[prop],oldDownload[prop]);
    if(box.mode==='keyboard'){
      const held=Array(4).fill(['save-progress',true,true]);
      assert.deepEqual(focus.firstKeys.slice(-5),[['return-progress',false,false],...held]);
      assert.deepEqual(download.finalKeys,[['save-progress',false,false],...held]);
    }
    for(const metric of [box.fieldRect,box.corrected,box.ready,focus.after]){
      assert.equal(metric.overflow,0);
      assert.equal(metric.hit,true);
      assert.equal(metric.fits,true);
    }
    assert.ok(box.corrected.lines<=2);
    console.log(JSON.stringify({file,name,previousLines:before.corrected.lines,lines:box.corrected.lines,
      previousFieldTop:before.fieldRect.box[1],fieldTop:box.fieldRect.box[1],
      fieldVisible:box.fieldRect.hit&&box.fieldRect.fits,returnVisible:box.corrected.hit&&box.corrected.fits,
      returnedToSave:true,verifiedDownloadBytes:download.bytes}));
  }
}
