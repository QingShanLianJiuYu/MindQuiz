// Run from the directory containing short.json, matrix.json, animal.json. Use output dir as sole argument.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=process.argv[2]||'before';
const json=name=>JSON.parse(readFileSync(name+'.json','utf8'));
const {manifest,commit,cases}=json('matrix');
const main=json('short'),animal=json('animal');
assert.ok(main.manifest===manifest&&animal.manifest===manifest&&main.commit===commit&&animal.commit===commit);
const tests={...main.tests,...animal.tests};
const sum=name=>Object.values(tests).reduce((a,t)=>a+t[name],0);
assert.equal(sum('answers'),1076277);
const screens=[];
for(const extension of ['','-paired']){
  const logs=['chromium','webkit'].map(engine=>{
    const entries=readFileSync(resolve(root,engine+extension+'.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
    const header=entries.shift(),footer=entries.pop();
    assert.equal(header.engine,engine);
    assert.equal(header.manifest,manifest);
    assert.equal(header.commit,commit);
    assert.deepEqual(footer,{errors:[]});
    assert.equal(entries.length,extension?2:9);
    for(const row of entries){
      const independent=cases.find(c=>c.screen===row.screen);
      assert.equal(independent.letters,row.letters);
      assert.deepEqual(independent.total,row.totals);
      assert.deepEqual(Object.keys(independent.matrix).sort(),row.leaders.slice().sort());
      assert.deepEqual(row.choices,[...row.letters].map((l,i)=>'H-0'+(i+1)+'-'+l));
      if(engine==='chromium')screens.push(row.screen);
      for(const detail of row.details){
        assert.equal(detail.overflow,0);
        const {recall,intent,state}=independent.matrix[detail.k];
        assert.equal(detail.rows.length,recall.length+intent.length);
        assert.equal(detail.title,state.startsWith('none/')?'想象一个你期待的片段':'回看一个近期片段');
        assert.equal(detail.lead.includes('分数都来自你想做的事'),state.startsWith('none/'));
        for(const file of detail.files){
          const data=readFileSync(resolve(root,file));
          assert.equal(data.readUInt32BE(16),row.width);
          assert.equal(data.readUInt32BE(20),row.height);
        }
        // Chromium and WebKit use different newlines for innerText around block elements.
        const linesOnly=v=>v.replace(/\n+/g,'\n').replace(/\n$/,'');
        detail.lead=linesOnly(detail.lead);
        detail.rows=detail.rows.map(linesOnly);
        detail.files=detail.files.map(n=>n.replace(engine+'-',''));
      }
    }
    return entries;
  });
  assert.deepEqual(...logs);
}
assert.equal(new Set(screens).size,11);
console.log(JSON.stringify({commit,manifest,answers:sum('answers'),highestEntries:sum('highestEntries'),nearEntries:sum('nearEntries'),matchingBrowserScreens:screens},null,2));
