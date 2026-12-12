import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const [source, shop, ...exports] = process.argv.slice(2);
assert.ok(source && shop && exports.length);
const read = (dir, name) => readFile(resolve(dir, name));
const sha = value => createHash('sha256').update(value).digest('hex');
const moduleAt = (dir, name) => import(pathToFileURL(resolve(dir, name)));
const ui = await Promise.all(exports.map(name => readFile(name)));
assert.ok(ui.every(b => b.equals(ui[0])));
const draft = JSON.parse(ui[0]);
const { intro, scenes, shops } = await moduleAt(shop,'copy.mjs');
const { id, mode, questions, results, ties, nearScoreGap, versions, revision, ...metadata } = draft;
assert.deepEqual([id, mode, ties, nearScoreGap, revision], ['night-shop','weighted','all-highest',0,1]);
const { nearScoreGap: gap, ...facts } = intro;
assert.equal(gap, 0);
assert.deepEqual(metadata, { ...facts, format: 1, storage:'session-only', scope:'draft-only', rights:'pending',
  publication:'pending', assetSource:'mindquiz-local', source:null });
assert.equal(questions.length, 7);
assert.deepEqual(results, shops);
assert.deepEqual(questions.map(q => [q.question,...q.options.map(o => o.text)]), scenes);
// Independent semantic classification by motif, in question order, before checking the author's mapping.
const themes = {
  r1: ['夜班面馆', ['搪瓷杯','红薯','煮','菜单','汤锅','芝麻','热汤']],
  r2: ['失物照相馆', ['相框','合影','拍糊','影子','快门','照片','小相片']],
  r3: ['借风书店', ['旧书','小说','半页','故事','书从','借书卡','摊开的书']],
  r4: ['补星修伞铺', ['零件','书包带','掉了一颗','零件','线头','纽扣','旧伞']],
};
const keys = Object.keys(themes);
assert.deepEqual(Object.keys(results), keys);
for (const k of keys) assert.equal(results[k].name, themes[k][0]);
const layout = questions.map((q,i) => {
  assert.equal(q.id,'q'+(i+1));
  const row = q.options.map((o,j) => {
    const hits = keys.filter(k => o.text.includes(themes[k][1][i]));
    assert.equal(hits.length,1,o.text);
    assert.equal(o.id,q.id+'-o'+(j+1));
    assert.deepEqual(o.scores,{[hits[0]]:1});
    return hits[0];
  });
  assert.deepEqual([...row].sort(),keys);
  return row;
});
const axes = {
  content:{ ...metadata, questions:questions.map(({id,question,options}) =>
    ({id,question,options:options.map(({id,text}) => ({id,text}))})) },
  scoring:{ties,nearScoreGap,keys,questions:questions.map(({id,options}) =>
    ({id,options:options.map(({id,scores}) => ({id,scores}))})) },
  report:Object.entries(results)
};
for (const [axis,value] of Object.entries(axes)) {
  const json = JSON.stringify({id,mode,axis,value},(_,x) => x && typeof x==='object' && !Array.isArray(x)
    ? Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0)) : x);
  assert.equal(versions[axis],id+'-workbench-'+axis+'-'+sha(json));
}
const { candidateTopic } = await moduleAt(source,'js/productArt.js');
const ledger = [...JSON.parse(await read(source,'docs/evidence/p02-r02/assets.json')).assets,
  ...JSON.parse(await read(source,'docs/evidence/p03-r01/assets.json')).images];
const assets = {};
for (const key of [intro.theme,...keys.map(k=>results[k].asset)]) {
  const path = relative(source,fileURLToPath(candidateTopic(key).cover));
  const digest=sha(await read(source,path));
  assert.equal(ledger.find(r => r.path===path)?.sha256,digest);
  assets[path]=digest;
}
const { TestEngine } = await moduleAt(source,'js/tests.js');
const { buildCandidateReport } = await moduleAt(source,'js/productContent.js');
const { toTest } = await moduleAt(source,'scripts/content-workbench/contract.js');
const test = toTest(draft);
const symbols = 'ABCD';
const make = f => Object.fromEntries(keys.map(k=>[k,f(k)]));
const histogram = {};
const fixed = {};
const first = make(()=>0), shown = make(()=>0), sole = make(()=>0), position = make(k =>
  Array.from(symbols,(_,j) => layout.filter(row=>row[j]===k).length));
const byCount=[0,0,0,0,0], byWinnerScore={};
const minSupport=make(()=>({single:8,tied:8}));
const vector = indexes => {
  const hits = make(()=>[]);
  indexes.forEach((j,i) => hits[layout[i][j]].push(questions[i].options[j].id));
  const scores = keys.map(k => hits[k].length);
  const high = Math.max(...scores);
  const winners = keys.filter(k=>hits[k].length===high);
  return {hits,scores,high,winners};
};
function walk(indexes) {
  if(indexes.length < 7) {
    for(let j=0;j<4;j++) walk([...indexes,j]);
    return;
  }
  const { hits, scores, high, winners } = vector(indexes);
  const letters = indexes.map(j=>symbols[j]).join('');
  const engine = new TestEngine();
  engine.startTest(test);
  indexes.forEach((j,i)=>assert.equal(engine.selectAnswer(i,j),true));
  const result = engine.calculateResult();
  assert.deepEqual(keys.map(k=>result.allScores.find(r=>r.key===k).score),scores,letters);
  const report = buildCandidateReport(test,result,engine.answers);
  assert.deepEqual(report.winners.map(r=>r.key),winners,letters);
  assert.deepEqual(report.near ?? [],[],letters);
  for(const r of report.winners) {
    assert.deepEqual(r.evidence.map(e=>e.optionId),hits[r.key].slice(0,2),letters);
    assert.equal(r.rationale,shops[r.key].rationale);
    assert.equal(r.action,shops[r.key].action);
    const kind=winners.length===1?'single':'tied';
    minSupport[r.key][kind]=Math.min(minSupport[r.key][kind],high);
    shown[r.key]++;
  }
  first[winners[0]]++;
  if(winners.length===1) sole[winners[0]]++;
  byCount[winners.length]++;
  byWinnerScore[high]=(byWinnerScore[high]||0)+1;
  const group=winners.join('+');
  histogram[group]=(histogram[group]||0)+1;
  if(new Set(indexes).size===1) fixed[letters]={scores,winners};
}
walk([]);
const total=byCount.reduce((a,b)=>a+b);
assert.equal(total,4**7);
const design = JSON.parse(await read(shop,'mapping.json'));
const rows = layout.map(row=>row.map(k=>k.slice(1)).join(''));
assert.deepEqual(design.rows,rows);
assert.deepEqual(design.keys,keys);
assert.deepEqual(design.order,keys.map(k=>themes[k][0]));
assert.deepEqual(design.counts,{...sole,two:byCount[2],three:byCount[3]});
for(const [v,s,w] of design.vectors) {
  const {scores,winners}=vector(Array.from(v,c=>symbols.indexOf(c)));
  assert.deepEqual([scores,winners],[s,w],v);
}
console.log(JSON.stringify({exportSHA256:sha(ui[0]),bytes:ui[0].length,identicalExports:ui.length,
  textSHA256:sha(await read(shop,'copy.mjs')),mapSHA256:sha(await read(shop,'mapping.json')),versions,assets,
  rows,designExamplesChecked:design.vectors.length,engineAndReportPaths:total,sole,two:byCount[2],three:byCount[3],
  four:byCount[4],histogram,shown,first,position,fixed,minSupport,byWinnerScore},null,2));
