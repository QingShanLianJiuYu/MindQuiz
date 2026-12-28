// Node 22+. Recheck named examples quickly after the matrix. No real browser or clipboard.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const [root,mode,...extra] = process.argv.slice(2);
assert(root && !extra.length && (!mode || ['--before','--named'].includes(mode)), 'node pairs.mjs FIVE [--before|--named]');
const load = name => import(pathToFileURL(resolve(root,'js',name+'.js')));
const { getCandidateTest,buildCandidateReport } = await load('productContent');
const { TestEngine } = await load('tests');
const { renderCandidateResult } = await load('productView');
const hash = b=>createHash('sha256').update(b).digest('hex');
const meta = readFileSync(resolve(root,'artifact-manifest.json'));
const {files,testIds}=JSON.parse(meta);
for(const {path,sha256} of files.filter(f=>f.path.startsWith('js/'))) assert.equal(hash(readFileSync(resolve(root,path))),sha256);
const old='历史只显示通用建议。本次建议可单独复制。';
console.log(JSON.stringify({manifest:hash(meta),mode:mode||'inspect',testIds}));
const cases={
  'happiness-source':[
    ['111122',[7,5,7,5],['freedom']],['114121',[7,5,7,5],['relational','freedom']],
    ['111112',[8,4,4,8],[]],['114111',[8,4,4,8],['relational']],
    ['112213',[3,3,9,9],['freedom']],['121221',[0,12,12,0],['freedom']]
  ],
  'ei-person':[['1111112',[2,3,1,1],['familiar'],['solo']]],
  'meeting-role':[['11112',[1,1,1,0,2],['handoff'],['framing','alternatives','verification']]]
};
for(const [id,rows] of Object.entries(cases)) {
  const test=getCandidateTest(id), keys=Object.keys(test.results);
  for(const [code,scores,buttons,near=[]] of rows) {
    const e=new TestEngine();
    e.startTest(test);
    const selected=[...code].map((n,i)=>{assert(e.selectAnswer(i,n-1));return test.questions[i].options[n-1];});
    assert.deepEqual(keys.map(k=>selected.reduce((s,o)=>s+(o.scores[k]||0),0)),scores,code);
    const report=buildCandidateReport(test,e.calculateResult(),e.answers);
    const winners=keys.filter((k,i)=>scores[i]===Math.max(...scores));
    assert.deepEqual(report.winners.map(w=>w.key),winners);
    assert.deepEqual(report.near?.map(w=>w.key)||[],near);
    const view={dataset:{},querySelectorAll:()=>[]};
    renderCandidateResult(test,report,view);
    const html=view.innerHTML;
    const hint=html.match(/<div class="mq-report-tools">\s*<p class="mq-hint">([\s\S]*?)<\/p>/)?.[1]||'';
    const labels=[...html.matchAll(/data-action="candidate-copy-action" aria-label="复制这条建议 · ([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(labels,buttons.map(k=>test.results[k].name),code);
    if(mode==='--before') assert.equal(hint,buttons.length?old:'',code);
    if(mode==='--named' && buttons.length && (buttons.length<winners.length||near.length)) {
      for(const k of [...winners,...near]) assert.equal(hint.includes(test.results[k].name),buttons.includes(k),code);
      assert.match(hint,/通用建议/);
    }
    if (!buttons.length) assert.equal(hint,'',code);
    const changes=id==='happiness-source' ? [2,5].map(i=>[i+1,selected[i].text,selected[i].scores]) : undefined;
    console.log(JSON.stringify({id,code,changes,scores:Object.fromEntries(keys.map((k,i)=>[k,scores[i]])),
      actions:[...report.winners,...report.near||[]].map(w=>[w.name,w.action]),near,labels,hint}));
  }
}
