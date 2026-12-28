// Node v22+, no browser or storage. Read the five-item source or five-item artifact as $1.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = process.argv[2] ?? '.';
const read = name => import(pathToFileURL(resolve(root, 'js/'+name+'.js')));
const {getCandidateTest, buildCandidateReport}=await read('productContent');
const {renderCandidateResult}=await read('productView');
const {TestEngine}=await read('tests');
const t=getCandidateTest('happiness-source');
// Fixed question order. Letters A, B, C, D represent connection, progress,
// choice and rest. The +1 edge of H-02-A is the exception to A<->D, B<->C.
const order=['CADB','DBAC','BDCA','ACBD','DCBA','BACD'];
const categories=['relational','achievement','freedom','serenity'];
const scoreKey=letter=>categories['ABCD'.indexOf(letter)];
const recall=new Set([1,5,6]);
const pairs = {'112423':'serenity','112213':'serenity','221342':'achievement','221132':'achievement','434131':'relational','434332':'relational','134121':'relational','134232':'relational','121323':'achievement','121221':'achievement'};
const stats={sheets:0,counts:{},winners:0,primary:{},hidden:{},hiddenTied:0,hiddenSheets:0,bySource:{},hiddenChoices:{},matchedPairs:{},unchangedAction:{},missing:0};
const inc=(obj,key)=>obj[key]=(obj[key]||0)+1;
const clean=text=>text.replace(/<[^>]+>/g,' ').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
const witness=new Map();
for(let n=0;n<4096;n++){
  const indexes=[...n.toString(4).padStart(6,'0')].map(Number);
  const code=indexes.map(i=>i+1).join('');
  const scores=Object.fromEntries(categories.map(k=>[k,0]));
  const engine=new TestEngine(); engine.startTest(t);
  const selected=indexes.map((o,q)=>{
    const ch=order[q][o], key=scoreKey(ch), extra=scoreKey(q===1 && ch==='A'?'C':'DCBA'['ABCD'.indexOf(ch)]);
    const id='H-0'+(q+1)+'-'+ch;
    const item=t.questions[q].options[o];
    assert.equal(item.id,id);
    assert.deepEqual(item.scores,{[key]:3,[extra]:1});
    scores[key]+=3; scores[extra]++;
    assert(engine.selectAnswer(q,o));
    return {key,id,position:q+1,extra,text:item.text};
  });
  const expected=categories.filter(k=>scores[k]===Math.max(...Object.values(scores)));
  const result=engine.calculateResult();
  const report=buildCandidateReport(t,result,engine.answers);
  assert.deepEqual(report.winners.map(w=>w.key),expected);
  const view={dataset:{},querySelectorAll:()=>[]};
  renderCandidateResult(t,report,view);
  stats.sheets++; inc(stats.counts,expected.length);
  let any=false;
  for(const w of report.winners){
    const key=w.key;
    const html=view.innerHTML.split('data-result-key="'+key+'">')[1].split('</article>')[0];
    const open=html.split('<details')[0];
    const main=selected.filter(c=>c.key===key);
    const previous=main.filter(c=>recall.has(c.position));
    const heard=main.slice(0,2);
    const invisible=key!=='freedom' && previous.length && heard.every(c=>!recall.has(c.position));
    const flashes=open.includes('回看一个近期片段');
    const missingCite=invisible && !previous.some(c=>clean(open).includes(c.text));
    assert.equal(w.basis.score,scores[key]);
    assert.equal(w.basis.primary,main.length);
    assert.deepEqual(heard.map(c=>c.id),w.evidence.map(c=>c.optionId));
    assert.deepEqual([...open.matchAll(/data-option-id="([^"]+)"/g)].map(m=>m[1]),heard.map(c=>c.id));
    stats.winners++; inc(stats.primary,main.length);
    if (key!=='freedom') assert.equal(flashes,Boolean(previous.length));
    if (w.action === t.results[key].action) inc(stats.unchangedAction,key);
    if (invisible){
      any=true; inc(stats.hidden,key); stats.hiddenTied+=Number(expected.length>1);
      inc(stats.bySource,previous.map(c=>c.position).join('+'));
      inc(stats.hiddenChoices,main.slice(0,2).map(c=>c.position).join('+'));
      stats.missing+=Number(missingCite);
      for (const c of previous) assert(clean(html).includes(c.text));
    }
    if (key!=='freedom' && heard.every(c=>!recall.has(c.position))){
      const k=JSON.stringify([key,scores,main.length,heard.map(c=>c.id)]);
      const g=witness.get(k)??[0,0];
      g[+Boolean(previous.length)]++;
      witness.set(k,g);
    }
    if (pairs[code]===key) console.log(JSON.stringify({code,scores,key,primary:main.map(c=>c.position),visible:clean(open),missingCite}));
  }
  stats.hiddenSheets+=Number(any);
}
for (const [group,[wish,hidden]] of witness){
  if(!wish||!hidden) continue;
  const k=JSON.parse(group)[0]; const pair = stats.matchedPairs[k]??={wish:0,hidden:0};
  pair.wish+=wish; pair.hidden+=hidden;
}
console.log(JSON.stringify({version:t.versions.report,stats}));
