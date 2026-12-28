// Node 22+. Use a trusted unpacked five-item build. No DOM, storage, clipboard or network.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const [root,mode,...extra] = process.argv.slice(2);
assert(root && !extra.length && (!mode || mode === '--before'), 'node matrix.mjs FIVE [--before]');
const file = name => resolve(root,name);
const hash = data => createHash('sha256').update(data).digest('hex');
const meta = readFileSync(file('artifact-manifest.json'));
const { files, testIds } = JSON.parse(meta);
assert.deepEqual(testIds,['spirit-animal','communication-style','happiness-source','ei-person','meeting-role']);
for(const row of files) {
  const data = readFileSync(file(row.path));
  assert.equal(row.bytes,data.length,row.path);
  assert.equal(row.sha256,hash(data),row.path);
}
const load = name => import(pathToFileURL(file('js/'+name+'.js')));
const { TestEngine } = await load('tests');
const { getCandidateTest,buildCandidateReport } = await load('productContent');
const { renderCandidateResult } = await load('productView');
const baseline = '历史只显示通用建议。本次建议可单独复制。';
const output = { node:process.version,manifest:hash(meta),verifiedFiles:files.length,
  method:'1-based displayed options. Full enumeration except animal. Only initial generated markup and copy buttons. No browser or clipboard.',tests:{} };
const bump = (o,k) => o[k]=(o[k]||0)+1;
const vectors = {
  'spirit-animal':['3421422313','1111111132','3443422143'],
  'communication-style':[], 'happiness-source':['112213','121221','344134'],
  'ei-person':['4141143'], 'meeting-role':['11111','14253']
};
const letters = ['DDDDDDDDDD','AAAAAADDBC','AAAADDCBCD','AAAAAAACCB','AAAAABABDC','AAAADBBBBB',
   'AAAAAACDBC','BAAAAAAAAA','AAAAAAAAAA','AAAAAAACDA','AAACAACADA','AAAAAAABAA'];
const digits = (n,base,width) => [...n.toString(base).padStart(width,'0')].map(d=>Number(d)+1).join('');
function* inputs(id,base,width) {
  if (id==='spirit-animal') {
    // CI fixed single roles, fox, three and nine ties. Extra deterministic stride, no statistical claim.
    const fixed = letters.map(code=>[...code].map(c=>'ABCD'.indexOf(c)+1).join(''));
    yield* new Set([...fixed,...vectors[id],...Array.from({length:512},(_,i)=>digits((7919*i+431)%(4**10),4,10))]);
  } else {
    for(let i=0;i<base**width;i++) yield digits(i,base,width);
  }
}
for(const id of testIds) {
  const t = getCandidateTest(id), keys = Object.keys(t.results), qs = t.questions;
  const width=qs.length, base=qs[0].options.length;
  assert(qs.every(q=>q.options.length===base));
  const animal=id==='spirit-animal', happiness=id==='happiness-source';
  const audit = output.tests[id] = {
    version:t.versions.report, optionGrid:hash(JSON.stringify(qs)), keyOrder:keys, total:base**width,
    coverage:animal?'sample':'all', checked:0,ties:0,winners:0,buttons:0,multipleButtons:0,
    mixed:0,mixedLastGeneric:0,withNear:0,nearEntries:0,nearButtons:0,nearAfterCopyable:0,
    hints:0,oldHint:0,oldHintAfterGenericOrNear:0, byWinnerAndButtonCount:{},
    ...(happiness ? {mixedByDirections:{}} : {}), samples:{}
  };
  const scored = new Map(), seen = new Set(), scenes = new Set(), first = {};
  for(const code of inputs(id,base,width)) {
    const engine=new TestEngine();
    engine.startTest(t);
    const choices=[...code].map((n,i)=>{
      assert(engine.selectAnswer(i,Number(n)-1),code);
      return qs[i].options[Number(n)-1];
    });
    const scores=keys.map(k=>choices.reduce((s,o)=>s+(o.scores[k]??0),0));
    const top=Math.max(...scores), expected=keys.filter((_,i)=>scores[i]===top);
    const close=keys.filter((_,i)=>expected.length===1 && scores[i]>0 && scores[i]<top &&
      top-scores[i]<=(t.nearScoreGap||0));
    const result=engine.calculateResult();
    assert.deepEqual(Object.fromEntries(result.allScores.map(a=>[a.key,a.score])),Object.fromEntries(keys.map((k,i)=>[k,scores[i]])),code);
    const report=buildCandidateReport(t,result,engine.answers);
    const winners=report.winners, near=report.near||[];
    assert.deepEqual(winners.map(a=>a.key),expected,code);
    assert.deepEqual(near.map(a=>a.key),close,code);
    const copyable=winners.filter(w=>{
      const custom=w.action!==t.results[w.key].action;
      assert.equal(Boolean(w.personalAction),custom,code);
      assert.equal(w.basis.score,top,code);
      seen.add(w.key);
      if (animal && w.sceneFrom) scenes.add(w.key+'/'+w.sceneFrom);
      if (happiness) {
        // v5 only changes the action for freedom with primary points or relational without a recalled primary.
        const primary=choices.map(o=>o.scores[w.key]===3);
        const recalled=[0,4,5].some(i=>primary[i]);
        assert.equal(custom,w.key==='freedom' ? primary.some(Boolean) :
          w.key==='relational' && !recalled && (primary.some(Boolean) || [0,4,5].every(i=>!choices[i].scores[w.key])),code);
      }
      return custom;
    });
    const view={dataset:{},querySelectorAll:()=>[]};
    renderCandidateResult(t,report,view);
    const html=view.innerHTML;
    const articles=[...html.matchAll(/<article [^>]*data-(result|near)-key="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
    assert.deepEqual(articles.map(m=>m[2]),[...expected,...close],code);
    const buttons=fragment=>(fragment.match(/data-action="candidate-copy-action"/g)||[]).length;
    const hasButton=[];
    for(const [,kind,key,body] of articles) {
      const count=buttons(body);
      if(kind==='near') audit.nearButtons+=count;
      assert.equal(count,Number(copyable.some(w=>w.key===key)),code);
      if(count) {
        hasButton.push(key);
        const w=copyable.find(a=>a.key===key);
        assert(body.includes('aria-label="复制这条建议 · '+w.name+'"'),code);
      }
    }
    assert.equal(buttons(html),hasButton.length,code);
    const hint=html.match(/<div class="mq-report-tools">\s*<p class="mq-hint">([\s\S]*?)<\/p>/)?.[1]||'';
    const n=winners.length,b=hasButton.length, mixed=b>0 && b<n;
    const genericTail=mixed && !hasButton.includes(expected.at(-1));
    const expectedLinks = mixed || near.length ? hasButton : [];
    const jumps = [...hint.matchAll(/data-action="candidate-find-action" data-winner-key="([^"]+)">([^<]+)</g)];
    if(mode==='--before') assert.equal(hint,b?baseline:'',code);
    else {
      assert.deepEqual(jumps.map(m=>m[1]),expectedLinks,code);
      assert.equal((html.match(/data-action="candidate-find-action"/g)||[]).length,jumps.length,code);
      if (!jumps.length) assert.equal(hint,b?baseline:'',code);
      for (const [,key,label] of jumps) {
        assert(label.includes(t.results[key].name),code);
        assert(hint.includes('历史只显示通用建议'),code);
        for(const k of [...expected,...close]) if(!hasButton.includes(k)) assert(!hint.includes(t.results[k].name),code);
      }
      audit.links=(audit.links||0)+jumps.length;
    }
    audit.checked++;
    audit.winners+=n; audit.buttons+=b;
    if(n>1) audit.ties++;
    if(b>1) audit.multipleButtons++;
    if(mixed) {
      audit.mixed++;
      if(genericTail) audit.mixedLastGeneric++;
      if(happiness) bump(audit.mixedByDirections,expected.map(k=>k+(hasButton.includes(k)?'*':'')).join('+'));
    }
    if(near.length) {
      audit.withNear++;
      audit.nearEntries+=near.length;
      if(b) audit.nearAfterCopyable++;
    }
    if(hint) audit.hints++;
    if(hint===baseline) {
      audit.oldHint++;
      if(genericTail||near.length) audit.oldHintAfterGenericOrNear++;
    }
    bump(audit.byWinnerAndButtonCount,n+'/'+b);
    if(!animal) {
      const k=scores.join(',');
      if(!scored.has(k)) scored.set(k,new Map());
      const byButtons=scored.get(k);
      const group=hasButton.join(',')||'-';
      if(!byButtons.has(group)) byButtons.set(group,{first:code,count:0});
      byButtons.get(group).count++;
    }
    const wanted = [b>1&&'multi',genericTail&&'genericTail',near.length&&'near',n>1&&!b&&'tieWithoutButtons',
      n>1&&mixed&&!genericTail&&'copyableTail'].filter(Boolean);
    const sample = {scores,top,winners:expected,buttons:hasButton,near:close,hint};
    for(const k of wanted) if(!first[k]) first[k]={code,...sample};
    if(vectors[id].includes(code)) audit.samples[code]=sample;
  }
  audit.first=first;
  audit.directionsSeen=seen.size;
  if(animal) audit.scenesSeen=scenes.size;
  else {
    const varied=[...scored].filter(([,m])=>m.size>1);
    audit.scoreGroups=scored.size;
    audit.scoreGroupsChangingButtons=varied.length;
    audit.sheetsInChangingGroups=varied.flatMap(([,m])=>[...m.values()]).reduce((s,row)=>s+row.count,0);
    if(varied.length) audit.changes=Object.fromEntries(varied.map(([k,m])=>[k,Object.fromEntries(m)]));
    assert.equal(audit.checked,audit.total);
  }
}
console.log(JSON.stringify(output,null,2));
