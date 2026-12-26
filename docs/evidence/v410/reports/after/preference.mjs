// node preference.mjs <source> <five> <chromium|webkit> <output-dir> [--future]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [src, root, engine, output]=process.argv.slice(2);
const future=process.argv.includes('--future');
const commit=execFileSync('git',['-C',src,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const manifest=sha256(readFileSync(resolve(root,'artifact-manifest.json')));
const load=(dir,file)=>import(pathToFileURL(resolve(dir,file)));
const {startCandidateArtifact}=await load(src,'scripts/serve-candidate-artifact.mjs');
const {getCandidateTest,buildCandidateReport}=await load(root,'js/productContent.js');
const {TestEngine}=await load(root,'js/tests.js');
const quiz=getCandidateTest('happiness-source');
const v3=quiz.versions.report==='happiness-source-p02-r02-report-v3';
if(!v3)assert.equal(quiz.versions.report,'happiness-source-p02-r02-report-v2');
const keys=Object.keys(quiz.results);
const results=new Map();
const counts={single:0,tie:0,singlePreference:0,tiePreference:0,hiddenRecollection:0};
for(let i=0;i<4096;i++){
  const vector=i.toString(4).padStart(6,'0').split('').map(n=>Number(n)+1).join('');
  const picked=quiz.questions.map((q,j)=>q.options[Number(vector[j])-1]);
  const totals=keys.map(k=>picked.reduce((sum,o)=>sum+(o.scores[k]??0),0));
  const peak=Math.max(...totals);
  const leaders=keys.filter((k,j)=>totals[j]===peak);
  const scorer=new TestEngine();
  scorer.startTest(quiz);
  picked.forEach((o,j)=>assert.ok(scorer.selectAnswer(j,Number(vector[j])-1)));
  const report=buildCandidateReport(quiz,scorer.calculateResult(),scorer.answers);
  assert.deepEqual(report.winners.map(w=>w.key),leaders);
  const rows=[];
  for(const w of report.winners){
    const choices=picked.map((o,j)=>({n:j+1,p:o.scores[w.key]??0})).filter(r=>r.p>0).sort((a,b)=>b.p-a.p);
    const recalled=choices.filter(({n})=>[1,5,6].includes(n));
    const preference=recalled.length===0;
    if(!preference && choices.slice(0,2).every(row=>![1,5,6].includes(row.n)))counts.hiddenRecollection++;
    assert.equal(Boolean(w.preferenceOnly),v3&&preference,vector);
    assert.equal(w.basis.score,peak);
    assert.deepEqual(w.basis.contributions.map(c=>({n:c.questionNumber,p:c.weight})),choices);
    rows.push({key:w.key,choices,preference});
  }
  const type=leaders.length===1?'single':'tie';
  counts[type]++;
  const num=rows.filter(row=>row.preference).length;
  if(num)counts[type+'Preference']++;
  assert.ok(num<=1);
  results.set(vector,{leaders,peak,rows,picked});
}
assert.deepEqual(counts,{single:2856,tie:1240,singlePreference:24,tiePreference:67,hiddenRecollection:1378});
const browserLib=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await browserLib[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const site=await startCandidateArtifact({root});
mkdirSync(output,{recursive:true});
const errors=[],checks=[];
try{
  const page=await browser.newPage({locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.message));
  const press=loc=>loc.press('Enter');
  const frames=()=>page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(n=>n.loading!=='lazy').map(n=>n.decode()));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
  for(const [vector,width,height,scale] of [
    ['243212',1366,768,1], ['223212',320,568,1], ['213211',320,568,2],
    ['221312',390,844,1], ['112421',390,844,1], ['134121',390,844,1], ['114121',320,568,2],
  ]){
    if(!v3&&!['243212','223212','221312'].includes(vector))continue;
    const {leaders,peak,rows,picked}=results.get(vector);
    await page.setViewportSize({width,height});
    await page.goto(site.origin+'/candidate/tests/happiness-source/');
    if(scale!==1)await page.evaluate(scale=>{document.documentElement.style.fontSize=scale*100+'%';},scale);
    await press(page.locator('[data-action="start-test"]'));
    for(const [i,pos] of [...vector].entries()){
      const button=page.locator('[data-action="select-option"]').nth(Number(pos)-1);
      assert.equal(await button.getAttribute('data-option-id'),picked[i].id);
      await press(button);
      await press(page.locator('[data-action="next-question"]'));
    }
    await page.locator('[data-result-key]').first().waitFor();
    await frames();
    assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),leaders);
    const details=[];
    for(const {key,preference,choices} of rows){
      const article=page.locator('[data-result-key="'+key+'"]');
      const heading=article.locator('[data-result-heading]');
      if(leaders.length>1){
        await press(page.locator('[data-winner-key="'+key+'"]'));
        assert.ok(await heading.evaluate(el=>el===document.activeElement));
      }
      const marked=v3&&preference;
      const note=article.locator('.mq-preference-note');
      assert.equal(await note.count(),Number(marked));
      if(marked)assert.match(await note.innerText(),/分数都来自你想做的事或打动你的话/);
      const title=await article.locator('[data-report-block="example"] h4').innerText();
      assert.equal(title,marked?'想象一个你期待的片段':'回看一个近期片段');
      const example=await article.locator('[data-report-block="example"] p').innerText();
      assert.equal(example,quiz.results[key].example);
      if(future && marked) assert.match(example,/或想象下次/);
      const images=[];
      async function capture(target,label){
        await target.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await frames();
        const rect=await target.boundingBox();
        assert.ok(rect.x>=-1&&rect.x+rect.width<=width+1&&rect.y>=-1&&rect.y+rect.height<=height+1,JSON.stringify(rect));
        const file=[engine,vector,key,label].join('-')+'.png';
        await page.screenshot({path:resolve(output,file),animations:'disabled'});
        images.push(file);
      }
      if(preference||vector==='213211'&&key==='freedom'||future&&vector==='223212'){
        const target=article.locator('.mq-result-entry-head');
        await capture(scale===2?marked?note:heading:target,'reason');
        if(['243212','221312','112421'].includes(vector)||future&&vector==='134121'){
          await capture(article.locator('[data-report-block="example"]'),'example');
        }
      }
      await press(article.locator('.mq-breakdown summary'));
      const shown=await article.locator('.mq-breakdown li').allInnerTexts();
      assert.equal(shown.length,choices.length);
      for(const {n,p} of choices)assert.ok(shown.some(s=>s.includes('第 '+n+' 题')&&s.includes(picked[n-1].text)&&s.includes('+'+p)));
      if(vector==='213211'&&key==='freedom')await capture(article.locator('.mq-breakdown li').last(),'secondary');
      const overflow=await page.locator('#modal-content').evaluate(el=>el.scrollWidth-el.clientWidth);
      assert.ok(overflow<=1,'Unexpected horizontal overflow '+overflow);
      details.push({key,choices,marked,title,example,overflow,images});
    }
    checks.push({vector,width,height,scale,peak,details});
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({commit,manifest,engine,version:browser.version(),edition:quiz.versions.report,counts,checks},null,2));
}finally{await browser.close();await site.close();}
