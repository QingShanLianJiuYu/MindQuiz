// Node 22. Input is an unpacked five-test build. No browser, network or disk writes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root,flag,...extra] = process.argv.slice(2);
assert.ok(root && [undefined,'--openings'].includes(flag) && !extra.length,
          'node enumerate.mjs FIVE [--openings]');
const checks = flag ? await import('./openings.mjs') : null;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = readFileSync(resolve(root,'artifact-manifest.json'));
const {files,testIds} = JSON.parse(manifest);
assert.equal(testIds.length,5);
for (const row of files) {
  const data = readFileSync(resolve(root,row.path));
  assert.equal(data.length,row.bytes);
  assert.equal(hash(data),row.sha256,row.path);
}
function load(name) {
  assert.ok(files.some(f=>f.path==='js/'+name+'.js'));
  return import(pathToFileURL(resolve(root,'js/'+name+'.js')));
}
const {getCandidateTest,buildCandidateReport} = await load('productContent');
const {TestEngine} = await load('tests');
const {renderCandidateResult} = await load('productView');
const view=checks && (await load("productReportPresentation")).createCandidateReportPresentation;
const t = getCandidateTest('communication-style');
if(checks) assert.equal(t.versions.report,'communication-style-p02-r02-report-v4');
const keys = ['direct','analytical','expressive','amiable'];
assert.deepEqual(Object.keys(t.results),keys);
assert.equal(t.questions.length,6);
const options = {};
for(const q of t.questions){
  assert.equal(q.options.length,4);
  for(const o of q.options){
    assert.deepEqual(Object.values(o.scores).sort(),[1,3]);
    options[o.id] = {key:keys.find(k=>o.scores[k]===3),auxKey:keys.find(k=>o.scores[k]===1),text:o.text,first:0,second:0,
                     hidden:0,secondaryShown:0,secondaryHidden:0};
  }
}
const pairs=[
 ['direct','121141','444314'],['analytical','111141','234312'],
 ['expressive','141141','212212'],['amiable','132221','241113']
];
const selected = new Set([...pairs.flatMap(([,a,b])=>[a,b]),'111112','111114','111311','111124','112111','211123','211124','211134']);
const samples={}, singlePrimary=[], histogram={}, patterns={}, directFirst={}, secondaryLabels={};
const sheetTies = [0,0,0,0,0], byTies={}, byKey={};
const newStats = ()=>({entries:0,primaryOnly:0,secondaryOnly:0,singlePrimary:0,
  shownPrimary:0,shownSecondary:0,morePrimary:0,hiddenPrimary:0,hiddenSecondary:0});
const totals=newStats(), scoreboard=createHash('sha256');
const readings=Object.fromEntries(keys.map(k=>[k,{actions:new Set(),examples:new Set(),shown:new Set(),contributions:new Set()}]));
const inc = (obj,k)=>obj[k]=(obj[k]||0)+1;
const attributes = (html,name)=>[...html.matchAll(new RegExp('data-'+name+'="([^"]+)"','g'))].map(m=>m[1]);
const decode = s=>s.replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');

for(let n=0;n<4096;n++){
  const indices=[...n.toString(4).padStart(6,'0')].map(Number);
  const code=indices.map(i=>i+1).join('');
  const answers=indices.map((index,i)=>t.questions[i].options[index]);
  const scores=keys.map(k=>answers.reduce((sum,o)=>sum+(o.scores[k]||0),0));
  assert.equal(scores.reduce((a,b)=>a+b,0),24);
  const top=keys.filter((k,i)=>scores[i]===Math.max(...scores));
  const e=new TestEngine();
  e.startTest(t);
  indices.forEach((index,i)=>assert.ok(e.selectAnswer(i,index)));
  const result=e.calculateResult();
  assert.deepEqual(result.allScores.map(x=>[x.key,x.score]),
    keys.map((k,i)=>[k,scores[i]]).sort((a,b)=>b[1]-a[1]),code);
  const report=buildCandidateReport(t,result,e.answers);
  assert.deepEqual(report.winners.map(w=>w.key),top,code);
  assert.equal(report.near,undefined);
  const shell={dataset:{},querySelectorAll:()=>[]};
  if(checks) checks.render(view,t,report,shell,code,answers);
  else renderCandidateResult(t,report,shell);
  const html=shell.innerHTML;
  assert.deepEqual(attributes(html,'result-key'),top);
  assert.deepEqual(attributes(html,'winner-key'),top.length>1?top:[]);
  sheetTies[top.length]++;
  inc(patterns,top.join('+'));
  if(top.includes('direct'))inc(directFirst,answers[0].id);
  const entries=[],claimed=new Set();
  for(const w of report.winners){
    const k=w.key;
    // Build full contribution list from selected options; do not trust report order.
    const rows=answers.flatMap((o,i)=>o.scores[k]?[{
      questionId:t.questions[i].id,optionId:o.id,text:o.text,weight:o.scores[k],
      primary:o.scores[k]===3,questionNumber:i+1
    }]:[]).sort((a,b)=>b.weight-a.weight||a.questionNumber-b.questionNumber);
    const ids=rows.map(r=>r.optionId), primary=rows.filter(r=>r.primary).map(r=>r.optionId);
    const aux=rows.filter(r=>!r.primary).map(r=>r.optionId);
    const shown=ids.slice(0,2), hidden=ids.slice(2), P=primary.length, S=aux.length;
    assert.equal(w.basis.score,3*P+S);
    assert.equal(w.basis.score,scores[keys.indexOf(k)]);
    assert.equal(w.basis.primary,P);
    assert.deepEqual(w.basis.contributions,rows,code);
    assert.deepEqual(w.evidence,rows.slice(0,2).map(({primary,questionNumber,...row})=>row),code);
    const article=html.split('data-result-key="'+k+'"')[1].split('</article>')[0];
    assert.deepEqual(attributes(article,'option-id'),shown);
    for(const r of rows.slice(0,2)){
      const line=decode(article.split('data-option-id="'+r.optionId+'"')[1].split('</li>')[0]);
      assert.ok(line.includes('<strong>'+r.text+'</strong>'));
      assert.ok(line.includes('第 '+r.questionNumber+' 题 · '+(r.primary?'主分':'辅分')+' +'+r.weight));
    }
    checks?.examine({t,w,rows,code,answers,top,claimed,article,decode});
    const block=kind=>decode(article.split('data-report-block="'+kind+'"')[1].split(/<p(?: [^>]*)?>/)[1].split('</p>')[0]);
    const example=block('example'),action=block('action');
    assert.deepEqual([example,action],[w.example,w.action]);
    if(t.versions.report.endsWith('-v3')){
      assert.deepEqual([example,action],[t.results[k].example,t.results[k].action]);
    }
    readings[k].actions.add(action);readings[k].examples.add(example);
    readings[k].shown.add(shown.join('/'));readings[k].contributions.add(ids.join('/'));
    for(const stat of [totals,byKey[k]??=newStats(),byTies[top.length]??=newStats()]){
      stat.entries++;
      stat.primaryOnly+=Number(!S);stat.secondaryOnly+=Number(!P);
      stat.singlePrimary+=Number(P===1);stat.morePrimary+=Number(P>2);
      stat.shownPrimary+=Math.min(P,2);stat.shownSecondary+=Math.min(S,Math.max(2-P,0));
      stat.hiddenPrimary+=Math.max(0,P-2);stat.hiddenSecondary+=Math.max(0,S-Math.max(2-P,0));
    }
    inc(histogram,P+'+'+S);
    rows.forEach(({primary,optionId},i)=>{
      const row=options[optionId];
      if(primary) {
        assert.equal(row.key,k);
        row[i===0?'first':i===1?'second':'hidden']++;
        if(i<2) row.witness??=code;
      } else {
        assert.equal(row.auxKey,k);
        row[i<2?'secondaryShown':'secondaryHidden']++;
        if (i<2) inc(secondaryLabels,optionId+' -> '+k);
      }
    });
    if(P===1)singlePrimary.push({code,key:k,shown});
    entries.push({key:k,primary,aux,shown,hidden,example,action});
  }
  scoreboard.update(JSON.stringify([code,scores,entries.map(({key,primary,aux,shown})=>[key,primary,aux,shown])])+'\n');
  if(selected.has(code))samples[code]={scores,top,entries};
}
const comparisons=pairs.map(([key,a,b])=>{
  assert.deepEqual(samples[a].scores,samples[b].scores);
  const [x,y]=[a,b].map(code=>{
    assert.deepEqual(samples[code].top,[key]);
    return samples[code].entries[0];
  });
  const overlap=[...x.primary,...x.aux].filter(k=>[...y.primary,...y.aux].includes(k));
  assert.deepEqual(overlap,[]);
  return {key,a,b,scores:samples[a].scores,overlap,sameExample:x.example===y.example,sameAction:x.action===y.action};
});
for(const k of keys){
  for(const [name,set] of Object.entries(readings[k]))byKey[k]['distinct_'+name]=set.size;
}
const result={manifest:hash(manifest),checkedFiles:files.length,versions:t.versions,
  grid:hash(JSON.stringify(t.questions)),scoreAndEvidence:scoreboard.digest('hex'),
  scoreOrder:keys,sheets:sheetTies.reduce((a,b)=>a+b),sheetsByWinners:sheetTies.slice(1),
  patterns,totals,byTies,byKey,primaryPlusSecondary:histogram,directFirst,comparisons,
  singlePrimary,secondaryLabels,options:Object.fromEntries(Object.entries(options).sort(([a],[b])=>a.localeCompare(b,'en'))),samples};
assert.equal(result.sheets,4096);
assert.equal(totals.entries,sheetTies.reduce((s,n,i)=>s+n*i,0));
if(checks) {
  const old=JSON.parse(readFileSync(new URL('./baseline.json',import.meta.url)));
  for(const k of ['grid','scoreAndEvidence','totals','patterns','byTies','options','singlePrimary'])
    assert.deepEqual(result[k],old[k],k);
  assert.ok(result.comparisons.every(p=>!p.sameAction && !p.sameExample));
  result.openings=checks.finish(options);
}
console.log(JSON.stringify(result,null,2));
