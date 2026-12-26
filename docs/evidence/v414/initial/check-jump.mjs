import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const [dir='jump']=process.argv.slice(2);
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const summ=[];
for(const engine of ['chromium','webkit']){
  const [prior,current]=['v3','v4'].map((v,i)=>{
    const stamp=read(i?'working.json':'previous.json');
    const row=read(resolve(dir,v+'-'+engine+'.json'));
    assert.deepEqual([row.v,row.engine,row.manifest,row.screen,row.letters,row.errors],[v,engine,stamp.manifest,'344134','DCAABD',[]]);
    assert.deepEqual(row.frames.map(f=>[f.width,f.height,f.percent]),[[320,568,100],[320,568,200],[390,844,100]]);
    for(const f of row.frames){
      assert.ok(f.headingFocused&&f.heading.top>=0&&f.heading.bottom<=f.height);
      assert.equal(f.file,[v,engine,f.width,f.percent].join('-')+'.png');
      const png=readFileSync(resolve(dir,f.file));
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[f.width,f.height]);
      assert.equal(!!f.note,!!i);
    }
    return row.frames;
  });
  for(const [i,f] of current.entries()){
    for(const name of ['action','evidence'])assert.ok(Math.abs((f[name].top-prior[i][name].top)-f.note.height)<1);
    summ.push({engine,viewport:[f.width,f.height],rootPercent:f.percent,noteHeight:f.note.height,scrollToSeeEndOfNote:Math.max(0,f.note.bottom-f.height),evidenceTop:[prior[i].evidence.top,f.evidence.top],actionTop:[prior[i].action.top,f.action.top]});
  }
}
console.log(JSON.stringify(summ,null,2));
