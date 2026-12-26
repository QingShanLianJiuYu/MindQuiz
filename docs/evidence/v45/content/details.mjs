import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const [source, five, evidence, engine='chromium'] = process.argv.slice(2);
const {startCandidateArtifact}=await import(pathToFileURL(resolve(source,'scripts/serve-candidate-artifact.mjs')));
const {getCandidateTest}=await import(pathToFileURL(resolve(five,'js/productContent.js')));
const entry=JSON.parse(readFileSync(evidence));
const digest=createHash('sha256').update(readFileSync(resolve(five,'artifact-manifest.json'))).digest('hex');
const playwright=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await playwright[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const site=await startCandidateArtifact({root:five});
const checks=[];
try {
  for(const {id,fixed} of entry.rows){
    const test=getCandidateTest(id);
    const page=await browser.newPage({viewport:{width:320,height:568},locale:'zh-CN',reducedMotion:'reduce'});
    page.setDefaultTimeout(13000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const enter=locator=>locator.press('Enter');
    for(const {vector,detail,near} of fixed){
      await page.goto(site.origin+'/candidate/tests/'+id);
      await page.evaluate(()=>{document.documentElement.style.fontSize='200%'});
      await enter(page.locator('[data-action="start-test"]'));
      const options=[];
      for(const [i,num] of [...vector].entries()){
        const button=page.locator('[data-action="select-option"]').nth(Number(num)-1);
        const id=await button.getAttribute('data-option-id');
        const option=test.questions[i].options[Number(num)-1];
        assert.equal(id,option.id);
        options.push(option);
        await enter(button);
        await enter(page.locator('[data-action="next-question"]'));
      }
      await page.locator('.mq-result-entry').first().waitFor();
      assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),detail.map(e=>e.key));
      assert.deepEqual(await page.locator('[data-near-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.nearKey)),near);
      let items=0;
      for(const [mode,keys] of [['result',detail.map(e=>e.key)],['near',near]]) for(const key of keys){
        const box=page.locator('[data-'+mode+'-key="'+key+'"]');
        const summary=box.locator('details.mq-breakdown summary');
        await enter(summary);
        const rows=box.locator('.mq-breakdown li');
        await rows.first().waitFor();
        const expected=options.map((o,i)=>({q:i+1,text:o.text,w:o.scores[key]})).filter(o=>o.w>0).sort((a,b)=>b.w-a.w);
        const shown=await rows.evaluateAll(nodes=>nodes.map(n=>({q:n.querySelector('small').innerText,text:n.querySelector('span').innerText,w:n.querySelector('b').innerText})));
        assert.equal(shown.length,expected.length);
        for(const [i,row] of expected.entries()){
          assert.equal(shown[i].q,'第 '+row.q+' 题');
          assert.equal(shown[i].text,row.text);
          assert.match(shown[i].w,new RegExp('\\+'+row.w+'( 分)?$'));
        }
        items+=shown.length;
        assert.ok((await box.innerText()).includes(test.results[key].action));
      }
      const overflow=await page.locator('#modal-content').evaluate(el=>el.scrollWidth-el.clientWidth);
      assert.ok(overflow<=1,JSON.stringify({vector,overflow}));
      checks.push({id, vector, winners:detail.length, near:near.length, items,overflow});
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log(JSON.stringify({engine,version:browser.version(),manifest:digest,viewport:[320,568],textScale:2,key:'Enter',checks},null,2));
} finally {await browser.close();await site.close()}
