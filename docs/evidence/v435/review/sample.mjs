// Node 22, from the repository root: node docs/evidence/v435/review/sample.mjs FIVE
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const [root,mode,...extra] = process.argv.slice(2);
assert(root && !extra.length && (!mode || ['--before','--named'].includes(mode)), 'node pairs.mjs FIVE [--before|--named]');
const load = name => import(pathToFileURL(resolve(root,'js',name+'.js')));
const { getCandidateTest } = await load('productContent');
const hash = b=>createHash('sha256').update(b).digest('hex');
const meta = readFileSync(resolve(root,'artifact-manifest.json'));
const {files,testIds}=JSON.parse(meta);
for(const {path,sha256} of files.filter(f=>f.path.startsWith('js/'))) assert.equal(hash(readFileSync(resolve(root,path))),sha256);
console.log(JSON.stringify({manifest:hash(meta),mode:mode||'inspect',testIds}));
import {createRequire} from 'node:module';
const {chromium}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const server=await startCandidateArtifact({root:resolve(root)});
const browser=await chromium.launch({executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
try {
  for(const code of ['3421422313','344134','11111','112421','323214']) {
    const id=code.length===10?'spirit-animal':code.length===5?'meeting-role':'happiness-source';
    const test=getCandidateTest(id),keys=Object.keys(test.results);
    const selected=[...code].map((n,i)=>test.questions[i].options[n-1]);
    const scores=keys.map(k=>selected.reduce((s,o)=>s+(o.scores[k]||0),0));
    const winners=keys.filter((k,i)=>scores[i]===Math.max(...scores));
    if(code==='3421422313'){const aux=selected.filter(o=>o.scores.fox);assert.equal(aux.length,5);assert.ok(aux.every(o=>o.scores.fox<Math.max(...Object.values(o.scores))));assert.equal(scores[keys.indexOf('fox')],7);}
    const page=await browser.newPage({viewport:{width:375,height:812}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.name));
    await page.goto(server.origin+'/candidate/tests/'+id);
    const modal=page.locator('#modal-content');
    const act=k=>modal.locator('[data-action="'+k+'"]').press('Enter');
    await act('start-test');
    for(const [i,n] of [...code].entries()) {
      const el=modal.locator('[data-option-index="'+(n-1)+'"]');
      await el.press('Enter');
      assert.equal(await el.getAttribute('data-option-id'),selected[i].id);
      await act('next-question');
    }
    const cards=modal.locator('[data-result-key]');
    await modal.locator('[data-result-key="'+winners[0]+'"]').waitFor();
    assert.deepEqual(await cards.evaluateAll(els=>els.map(e=>e.dataset.resultKey)),winners);
    const notes=await modal.locator('.mq-score-note').allInnerTexts();
    if(code==='3421422313')assert.match(notes.join(''),/狐狸的 7 分全部来自 5 次辅分/);
    else if(code==='344134')assert.equal(await modal.locator('.mq-tie-score').innerText(),'2 个方向各得 8 分');
    else if(code==='11111')assert.deepEqual(scores,[1,1,1,1,1]);
    else assert.deepEqual(scores,[3,5,7,9]);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({code,id,scores,winners,notes,errors,...(code==='112421'||code==='323214'?{
      choices:selected.map(o=>[o.text,o.scores]),text:await cards.innerText(),copy:await modal.locator('[data-action=candidate-copy-action]').count()}: {})}));
    await page.close();
  }
} finally {await browser.close();await server.close();}
