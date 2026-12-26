import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [root,out] = process.argv.slice(2);
const source=path=>import(pathToFileURL(resolve(path)));
const {startCandidateArtifact}=await source('scripts/serve-candidate-artifact.mjs');
const {getCandidateTest}=await source(resolve(root,'js/productContent.js'));
const {chromium,webkit}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium;
const server=await startCandidateArtifact({root});
await mkdir(out,{recursive:true});
const browser=await engine.launch({executablePath:engine===webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE});
const fixtures=[
 ['meeting-role','11111'], ['communication-style','111112'], ['ei-person','1114331'],
 ['happiness-source','214323'], ['spirit-animal','3421422313'], ['spirit-animal','3443422143'],
 ['meeting-role','14253'], ['happiness-source','212323'], ['happiness-source','232323'], ['spirit-animal','1222223241'],
];
const manifest=createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex');
console.log(JSON.stringify({engine:engine.name(),version:browser.version(),manifest}));
async function run([id,answers]){
  const test=getCandidateTest(id);
  const selected=[...answers].map((a,i)=>test.questions[i].options[+a-1]);
  const keys=Object.keys(test.results);
  const scores=Object.fromEntries(keys.map(key=>[key,selected.reduce((sum,o)=>sum+(o.scores[key]||0),0)]));
  const max=Math.max(...Object.values(scores));
  const top=keys.filter(k=>scores[k]===max);
  const counted=['meeting-role','ei-person'].includes(id);
  const near=top.length===1 && counted?keys.filter(k=>scores[k]===max-1):[];
  const p=await browser.newPage({viewport:{width:320,height:568},locale:'zh-CN',reducedMotion:'reduce'});
  const act=name=>p.locator('[data-action="'+name+'"]');
  const makeShot=async suffix=>p.screenshot({path:resolve(out,engine.name()+'-'+id+'-'+answers+'-'+suffix+'.png')});
  p.setDefaultTimeout(15000);
  async function focus(locator){
    const [inside,focused,top,bottom]=await locator.evaluate(n=>{
      const r=n.getBoundingClientRect();
      return [r.top>=-1&&r.bottom<=window.innerHeight+1,n===document.activeElement,r.top,r.bottom];
    });
    assert.ok(focused&&inside,JSON.stringify({id,answers,focused,top,bottom}));
  }
  let rows=0,signals=0;
  try{
    await p.goto(server.url+'tests/'+id);
    await act('start-test').press('Enter');
    for (const a of answers) {
      await p.keyboard.press(a);
      assert.equal(await p.locator('[data-option-index][aria-pressed=true]').getAttribute('data-option-index'),String(+a-1));
      await act('next-question').press('Enter');
    }
    await act('candidate-share').waitFor();
    await p.evaluate(()=>{document.documentElement.style.fontSize='200%';});
    assert.deepEqual(await p.locator('[data-result-key]').evaluateAll(ns=>ns.map(n=>n.dataset.resultKey)),top);
    assert.deepEqual(await p.locator('[data-near-key]').evaluateAll(ns=>ns.map(n=>n.dataset.nearKey)),near);
    if(top.length>1){
      assert.equal(await p.locator('.mq-tie-score').textContent(),top.length+' 个方向各得 '+max+' 分');
      assert.deepEqual(await p.locator('[data-winner-key]').evaluateAll(ns=>ns.map(n=>n.dataset.winnerKey)),top);
    }
    for (const k of [...top,...near]) {
      const winner=top.includes(k);
      const item=p.locator(winner?'[data-result-key="'+k+'"]':'[data-near-key="'+k+'"]');
      if(winner&&top.length>1){
        await p.locator('[data-winner-key="'+k+'"]').press('Enter');
        await focus(item.locator('[data-result-heading]'));
      }
      if(winner) {
        const note=await item.locator('.mq-score-note').textContent();
        assert.ok(note.includes(scores[k]+' 分'));
        if (counted) assert.doesNotMatch(note,/主分|辅分/);
        const context=item.locator('.mq-context > summary');
        if(top.length>1) {
          await p.keyboard.press('Tab');
          await focus(context);
          await p.keyboard.press('Enter');
        } else await context.press('Enter');
        assert.equal(await item.locator('.mq-context[open]').count(),1);
        await p.keyboard.press('Tab');
        await focus(item.locator('.mq-breakdown > summary'));
        await p.keyboard.press('Enter');
      } else await item.locator('.mq-breakdown > summary').press('Enter');
      assert.equal(await item.locator('.mq-breakdown[open]').count(),1);
      const data=await item.evaluate(n=>({
        evidence:[...n.querySelectorAll('li[data-option-id]')].map(li=>[li.dataset.optionId,li.querySelector('strong').textContent,li.querySelector('.mq-weight').textContent]),
        full:[...n.querySelectorAll('.mq-breakdown li')].map(li=>[li.querySelector('small').textContent,li.querySelector('span').textContent,li.querySelector('b').textContent,li.textContent]),
        overflow:[document.documentElement,document.querySelector('#modal-content'),n,...n.querySelectorAll('li')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth]),
      }));
      assert.deepEqual(data.overflow,[]);
      const options=selected.filter(o=>o.scores[k]>0);
      assert.equal(data.evidence.length,Math.min(2,options.length));
      const weight=o=>counted?'+1 分':(Math.max(...Object.values(o.scores))===o.scores[k]?'主分':'辅分')+' +'+o.scores[k];
      for(const [opt,txt,w] of data.evidence){
        const o=options.find(o=>o.id===opt);
        assert.equal(txt,o.text);
        assert.equal(w,'第 '+(selected.indexOf(o)+1)+' 题 · '+weight(o));
        signals++;
      }
      assert.equal(data.full.length,options.length);
      for(const o of options){
        const [,txt,w,explanation]=data.full.find(([num])=>num==='第 '+(selected.indexOf(o)+1)+' 题');
        assert.equal(txt,o.text);
        assert.equal(w,weight(o));
        if((o.id==='H-02-A'&&k==='freedom') || (o.id==='A-06-B'&&k==='fox')) assert.match(explanation,/这是题库预设的关联/);
        rows++;
      }
      if (['fox','freedom','amiable','handoff'].includes(k)) await makeShot(k);
      if(winner&&top.length>1){
        await p.keyboard.press('Tab');
        const back=item.locator('[data-action=candidate-report-top]');
        await focus(back);
        await p.keyboard.press('Enter');
        await focus(p.locator('[data-quiz-heading]'));
      }
    }
    console.log(JSON.stringify({id,answers,max,top,near,rows,signals,result:'pass'}));
  } catch(error) {await makeShot('failed'); throw error;} finally{await p.close();}
}
try {for (const row of fixtures) await run(row);} finally{await browser.close(); await server.close();}
