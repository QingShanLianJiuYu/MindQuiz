// Run from a clean review directory: node meaning.mjs <source> <five> [chromium|webkit].
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

const [source, five, engine = 'chromium'] = process.argv.slice(2);
const commit = execFileSync('git',['-C', source, 'rev-parse','HEAD'], {encoding:'utf8'}).trim();
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = sha256(readFileSync(resolve(five, 'artifact-manifest.json')));
const {startCandidateArtifact} = await import(pathToFileURL(resolve(source,'scripts/serve-candidate-artifact.mjs')));
const {getCandidateTest} = await import(pathToFileURL(resolve(five,'js/productContent.js')));
const checks=[
  ['spirit-animal','1222223241','wolf',8],
  ['spirit-animal','3421422313','fox',7],
  ['communication-style','431341','analytical',9],
  ['happiness-source','243212','freedom',9],
  ['happiness-source','232323','freedom',8],
  ['ei-person','4231243','mixed',7],
  ['meeting-role','31425','verification',5],
  ['meeting-role','11111','verification',1],
];
// Aggregate by screen order. We only count a unique winner if every point
// it earns comes from wishes/hypotheticals H-02, H-03 and H-04.
const h = getCandidateTest('happiness-source');
const keys = Object.keys(h.results);
const hypothetical = Object.fromEntries(keys.map(key => [key, 0]));
let n = 0;
function visit(index, scores, earlier){
  if (index === h.questions.length) {
    n++;
    const winners = keys.filter(k=>scores[k] === Math.max(...Object.values(scores)));
    if (winners.length === 1 && !earlier.has(winners[0])) hypothetical[winners[0]]++;
    return;
  }
  const q = h.questions[index];
  for(const option of q.options){
    const recalled = new Set(earlier);
    const next = {...scores};
    for (const [key, points] of Object.entries(option.scores)){
      next[key] += points;
      if (points && ['H-01','H-05','H-06'].includes(q.id)) recalled.add(key);
    }
    visit(index+1, next, recalled);
  }
}
visit(0, Object.fromEntries(keys.map(key=>[key,0])), new Set());
const playwright = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser = await playwright[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const site = await startCandidateArtifact({root:five});
const results=[];
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(9000);
  const enter=async locator=>locator.press('Enter');
  for (const [id, vector, result, total] of checks){
    const q=getCandidateTest(id);
    const chosen=[];
    await page.goto(site.origin+'/candidate/tests/'+id+'/');
    await enter(page.locator('[data-action="start-test"]'));
    for (const [i,pos] of [...vector].entries()) {
      const button=page.locator('[data-action="select-option"]').nth(Number(pos)-1);
      const o=q.questions[i].options[Number(pos)-1];
      assert.equal(await button.getAttribute('data-option-id'),o.id);
      await enter(button);
      await enter(page.locator('[data-action="next-question"]'));
      if(o.scores[result]) chosen.push({id:o.id, item:i+1, text:o.text, points:o.scores[result]});
    }
    assert.equal(chosen.reduce((acc,o)=>acc+o.points,0),total);
    const article=page.locator('[data-result-key="'+result+'"]');
    await article.waitFor();
    const names=await page.locator('[data-result-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey));
    if(vector !== '11111') assert.deepEqual(names,[result]);
    else assert.equal(names.length,5);
    const score=await article.locator('.mq-score-note').innerText();
    assert.ok(score.includes(total+' 分'));
    await enter(article.locator('.mq-context > summary'));
    await enter(article.locator('.mq-breakdown > summary'));
    const rows=await article.locator('.mq-breakdown li').allInnerTexts();
    assert.equal(rows.length,chosen.length);
    for(const o of chosen) assert.ok(rows.some(text=>text.includes('第 '+o.item+' 题') && text.includes(o.text) && text.includes('+'+o.points)));
    const blocks={};
    for(const field of ['example','action','strength','limitation']){
      const block=article.locator('[data-report-block="'+field+'"] p');
      assert.ok(await block.isVisible());
      blocks[field]=await block.innerText();
      assert.equal(blocks[field],q.results[result][field]);
    }
    results.push({id,vector,result,score,contributions:chosen.map(x=>[x.id,x.points]),...blocks});
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({commit,manifest,engine,version:browser.version(),viewport:[390,844],allHappinessVectors:n,onlyH02H03H04:hypothetical,results},null,2));
} finally {
  await browser.close();
  await site.close();
}
