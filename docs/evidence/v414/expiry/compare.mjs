import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const inventory=JSON.parse(await readFile('checksums.json','utf8'));
const states=['before','after'];
const cases={
  retention:['local-exit','sleep-exit','normal','reopen','old-intro','renewed','exit-open','edit'],
  guards:['discard','other-delete','other-expired','other-edit','new-writer','edit-opt-in','prompt-expiry'],
};
const affected=['local-exit','sleep-exit','edit-opt-in','prompt-expiry'];
let comparison={};
for (const engine of ['chromium','webkit']) {
  comparison[engine]={};
  for(const state of states){
    const before=state==='before';
    const inputs={};
    for(const [suite,names] of Object.entries(cases)){
      const path=(before?'':'after/')+engine+((suite==='retention'&&before)?'':'-'+suite)+'.jsonl';
      const rows=(await readFile(path,'utf8')).trim().split('\n').map(x=>JSON.parse(x));
      assert.equal(rows[0].manifest,inventory[state].artifact['artifact-manifest.json']);
      assert.equal(rows[0].engine,engine);
      const tested=rows.filter(x=>['pass','fail'].includes(x.event));
      assert.deepEqual(tested.map(x=>x.mode),names);
      for(const row of tested){
        const failed=before&&affected.includes(row.mode);
        assert.equal(row.event,failed?'fail':'pass');
        if(failed) assert.deepEqual(row.errors,[]);
        if(affected.includes(row.mode)){
          const tap=suite==='guards';
          const data=rows.find(x=>tap?x.event==='tap'&&x.mode===row.mode:x.event===row.mode);
          const {enabled,stored,message}=tap?data:data.retry1;
          assert.equal(enabled,!before);
          assert.equal(stored,!before);
          if(before)assert.match(message,/已在别处更改/);
          else{
            assert.match(tap?data.warning:data.prompt,/本机进度已过期/);
            assert.match(message,/已保存进度/);
          }
        }
        inputs[row.mode]=row.event;
      }
    }
    const pass=Object.values(inputs).filter(x=>x==='pass').length;
    comparison[engine][state]={pass,fail:Object.keys(inputs).length-pass,tests:inputs};
  }
}
console.log(JSON.stringify(comparison,null,2));
