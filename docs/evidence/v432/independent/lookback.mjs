// node lookback.mjs OLD NEW. Source trees or standalone candidates. No browser or storage.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {createHash} from 'node:crypto';
const [base,next]=process.argv.slice(2);
const api=async root=>{
  const read=name=>import(pathToFileURL(resolve(root,'js',name+'.js')));
  const {getCandidateTest,buildCandidateReport}=await read('productContent');
  const {TestEngine}=await read('tests');
  const {renderCandidateResult}=await read('productView');
  const t=getCandidateTest('happiness-source');
  const view=createHash('sha256').update(await readFile(resolve(root,'js/productView.js'))).digest('hex');
  function run(indexes,edition=5){
    const test={...t,versions:{...t.versions,report:'happiness-source-p02-r02-report-v'+edition}};
    const engine=new TestEngine();
    engine.startTest(test);
    for (const [i,num] of indexes.entries()) assert(engine.selectAnswer(i,num));
    const result=engine.calculateResult();
    const report=buildCandidateReport(test,result,engine.answers);
    const slot={dataset:{},querySelectorAll:()=>[]};
    const serialized=JSON.stringify(report);
    renderCandidateResult(test,report,slot);
    assert.equal(JSON.stringify(report),serialized);
    return {report:serialized,winners:report.winners,html:slot.innerHTML};
  }
  return {run,t,view};
};
const a=await api(base),b=await api(next);
assert.deepEqual(a.t,b.t);
assert.equal(a.t.versions.report,'happiness-source-p02-r02-report-v5');
const order=['CADB','DBAC','BDCA','ACBD','DCBA','BACD'];
const keys=['relational','achievement','freedom','serenity'];
const fixed={
  relational:['和他人一起完成一件事的过程','和熟悉的人自在相处'],
  achievement:['让卡住的事情有一点进展','一件事情有了进展'],
  serenity:['从容做完之后还能停下来休息','安静地休息了一会儿'],
};
const stats={sheets:0,winners:0,untouched:0,cited:0,tied:0,wish:0,secondary:0,otherSources:0,
  alreadyVisible:0,editionChecks:0,byTheme:{},byQuestion:{},both:0};
const inc=(bucket,key)=>bucket[key]=(bucket[key]??0)+1;
const show=(row)=>console.log(JSON.stringify(row));
const selected=new Set(['134121','134122','134123','134124','134142','234142','111331','121323','121221','112423','112213','134232','143113','311414','344134']);
show({oldView:a.view,newView:b.view});
for(let n=0;n<4096;n++){
  const idx=[...n.toString(4).padStart(6,'0')].map(Number);
  const code=idx.map(i=>i+1).join('');
  const pts=[0,0,0,0];
  const primary=idx.map((i,q)=>{
    const k='ABCD'.indexOf(order[q][i]),other=q===1 && k===0?2:3-k;
    pts[k]+=3; pts[other]+=1;
    return k;
  });
  const old=a.run(idx),cur=b.run(idx);
  assert.equal(old.report,cur.report);
  stats.sheets++;
  assert.deepEqual(cur.winners.map(w=>w.key),keys.filter((_,j)=>pts[j]===Math.max(...pts)));
  let remainder=cur.html;
  const shown=[];
  for(const w of cur.winners){
    const k=keys.indexOf(w.key);
    stats.winners++;
    const main=primary.flatMap((x,i)=>x===k?[i+1]:[]);
    const firstRecall=main.find(i=>i===1||i>4);
    const visible=main.slice(0,2);
    const expected=k!==2 && firstRecall && !visible.includes(firstRecall)?firstRecall:0;
    const body=cur.html.split('data-result-key="'+w.key+'">')[1].split('</article>')[0];
    const block=body.split('data-report-block="example">')[1].split('</section>')[0];
    const citations=[...block.matchAll(/<span class="mq-hint" data-recall-source>([^<]*<br>[^<]*)<\/span>/g)];
    assert.equal(citations.length,expected?1:0,code);
    assert.equal(body.split('data-recall-source').length-1,citations.length);
    if(!firstRecall) {
      assert(Boolean(w.secondaryRecall)!==Boolean(w.preferenceOnly));
      assert(block.includes('想象一个你期待的片段'));
      if(w.secondaryRecall)stats.secondary++;
      else stats.wish++;
    }
    if(k!==2) assert.equal(block.includes('回看一个近期片段'),!!firstRecall);
    if(k===2 && body.includes('data-decision-source'))stats.otherSources++;
    if(k!==2 && firstRecall && !expected)stats.alreadyVisible++;
    if(expected){
      const answer=fixed[w.key][expected-5];
      const citation='第 '+expected+' 题 · 主分 +3<br>你选了「'+answer+'」。';
      assert.equal(citations[0][1],citation);
      assert.equal(body.split('<details')[0].split(answer).length-1,1);
      assert.equal(body.split('<details')[0].split('data-option-id=').length-1,2);
      assert(body.match(/<details class="mq-breakdown">[\s\S]*/)[0].includes(answer));
      remainder=remainder.replace(citations[0][0],'');
      stats.cited++;
      if(cur.winners.length>1)stats.tied++;
      inc(stats.byTheme,w.key);inc(stats.byQuestion,expected);
      if(main.includes(5)&&main.includes(6))stats.both++;
    }
    shown.push({key:w.key,main,visible,kind:w.secondaryRecall?'secondary':w.preferenceOnly?'wish':k===2?'exploration':'recall',cue:citations[0]?.[1]??null});
  }
  if(old.html===cur.html)stats.untouched++;
  assert.equal(old.html,remainder,code);
  if(selected.has(code)){
    show({code,pts,shown});
    for(let version=1;version<=4;version++){
      const oldVersion=a.run(idx,version),newVersion=b.run(idx,version);
      assert.equal(oldVersion.report,newVersion.report);
      assert.equal(oldVersion.html,newVersion.html);
      assert.doesNotMatch(newVersion.html,/data-recall-source/);
      stats.editionChecks++;
    }
  }
}
assert.equal(stats.cited,624);
assert.equal(stats.untouched,3472);
show(stats);
