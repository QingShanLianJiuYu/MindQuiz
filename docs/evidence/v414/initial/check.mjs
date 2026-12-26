// Node 22. Arguments are the archived e49c9ff browser logs directory and a v4 run.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const [priorDir,liveDir='live']=process.argv.slice(2);
const read=(root,file)=>readFileSync(resolve(root,file),'utf8');
const before=JSON.parse(read('.','previous.json')),after=JSON.parse(read('.','working.json'));
const out={old:before.manifest,current:after.manifest,checks:[]};
const lines=s=>s.replace(/\n+/g,'\n').replace(/\n$/,'');
for(const row of [before,after])for(const [file,hash] of Object.entries(row.source))if(file in row.five)assert.equal(row.five[file],hash);
const allEngines=[];
for(const engine of ['chromium','webkit']){
  const load=(root,suffix,stamp)=>{
    const records=read(root,engine+suffix+'.jsonl').trim().split('\n').map(JSON.parse);
    const header=records.shift();
    assert.equal(header.engine,engine);
    assert.equal(header.manifest,stamp.manifest);
    assert.equal(header.base??header.commit,stamp.base);
    assert.deepEqual(records.pop(),{errors:[]});
    return records;
  };
  const prior=[...load(priorDir,'',before),...load(priorDir,'-paired',before)];
  const live=load(liveDir,'',after);
  assert.equal(live.length,11);
  assert.equal(new Set(live.map(a=>a.screen)).size,11);
  const stats={engine,matched:0,secondaryRecall:0,preferenceOnly:0,primaryRecall:0,tieChecks:0,notes:[]};
  const stable=[];
  for(const row of live){
    const old=prior.find(o=>o.screen===row.screen);
    for(const key of ['letters','choices','width','height','totals','leaders'])assert.deepEqual(row[key],old[key]);
    if(row.details.length>1)stats.tieChecks++;
    for(const d of row.details){
      const oldDetail=old.details.find(o=>o.k===d.k);
      for(const key of ['signals','example','action','rows'])assert.deepEqual(d[key],oldDetail[key]);
      const readAsLines=lines(oldDetail.lead);
      const state=d.recall==='none'?'preferenceOnly':d.recall==='secondary'?'secondaryRecall':'primaryRecall';
      stats.matched++;stats[state]++;
      const oldTitle=state==='preferenceOnly'?'想象一个你期待的片段':'回看一个近期片段';
      assert.equal(oldDetail.title,oldTitle);
      if(state==='secondaryRecall'){
        assert.equal(d.preference,'main');
        assert.equal(d.title,'想象一个你期待的片段');
        assert.equal(lines(d.lead),readAsLines+'\n'+d.notice);
        assert.match(d.notice,/主分来自/);
        assert.match(d.notice,/回忆题.*辅分/);
        assert.doesNotMatch(d.notice,/分数都来自/);
        stats.notes.push({screen:row.screen,key:d.k,length:d.notice.length,metrics:d.sizes.map(m=>[...m.viewport,m.font,m.note.lines,m.note.height])});
      }else{
        assert.equal(d.title,oldTitle);
        assert.equal(lines(d.lead),readAsLines);
      }
      assert.equal(d.sizes.length,2);
      assert.deepEqual(d.sizes[1].viewport,[320,568]);
      for(const [i,m] of d.sizes.entries()){
        assert.equal(m.font,i?'32px':'16px');
        assert.ok(m.horizontal<=1);
        if(m.note)assert.ok(m.note.overflow<=1&&m.note.height<=m.viewport[1]);
        if(row.details.length>1)assert.ok(m.headingFocused&&m.heading.y>=0&&m.heading.y+m.heading.height<=m.viewport[1]);
      }
      for(const file of d.files){
        const png=readFileSync(resolve(liveDir,file));
        assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],file.includes('-large-')?[320,568]:[row.width,row.height]);
      }
      stable.push([row.screen,d.k,state,d.title,d.notice,lines(d.lead),d.signals,d.rows.map(lines),d.example,d.action]);
    }
  }
  assert.deepEqual([stats.matched,stats.secondaryRecall,stats.preferenceOnly,stats.primaryRecall,stats.tieChecks],[14,8,1,5,3]);
  out.checks.push(stats);
  allEngines.push(stable);
}
assert.deepEqual(...allEngines);
console.log(JSON.stringify(out,null,2));
