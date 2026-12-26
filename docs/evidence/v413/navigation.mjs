import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [build, out, engine, expected] = process.argv.slice(2);
assert.ok(['before', 'after'].includes(expected));
const pw = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const {startWorkbenchCandidate} = await import(pathToFileURL(resolve('scripts/build-workbench-candidate.mjs')));
const browser = await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const git = (...args) => execFileSync('git',args,{encoding:'utf8'}).trim();
const log = data => console.log(JSON.stringify(data));
await mkdir(out,{recursive:true});
log({engine,version:browser.version(),commit:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),expected});
async function journey(id) {
  const dir=resolve(build,id);
  const bytes=await readFile(resolve(dir,'internal-manifest.json'));
  const manifest=createHash('sha256').update(bytes).digest('hex');
  const site=await startWorkbenchCandidate(dir);
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,locale:'zh-CN',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror', err=>errors.push(err.message));
  page.setDefaultTimeout(15000);
  const button=name=>page.locator('[data-action="'+name+'"]').first();
  const active=()=>page.locator('[data-option-index][aria-pressed=true]').getAttribute('data-option-index',{timeout:1000});
  const hint=()=>page.locator('#candidate-question-hint').innerText();
  const chosen=()=>page.locator('[data-option-index][aria-pressed=true]').count();
  const q=()=>page.locator('[data-quiz-current]').innerText();
  const snap=async stage=>{
    if(id==='rain-radio') await page.screenshot({path:resolve(out,engine+'-'+stage+'.png'),animations:'disabled'});
  };
  try {
    // A local blank document provides a previous entry without any external request.
    await page.goto('data:text/html,<p>previous</p>');
    await page.goto(site.url);
    await button('start-test').press('Enter');
    const first=await hint();
    await page.keyboard.press('2');
    assert.equal(await active(),'1');
    await button('next-question').press('Enter');
    assert.equal(await q(),'2');
    const second=await hint();
    assert.equal(await page.locator('.mq-options').getAttribute('aria-describedby'),'candidate-question-hint');
    await snap('question');
    await button('go-back').tap();
    assert.equal(await q(),'1');
    assert.equal(await active(),'1');
    await button('next-question').tap();
    await page.locator('[data-quiz-heading]').evaluate(el=>{
      el.focus();
      el.dispatchEvent(new KeyboardEvent('keydown',{key:'1',keyCode:229,bubbles:true,cancelable:true}));
    });
    const candidateKey=await chosen();
    await page.keyboard.press('2');
    await page.locator('[data-quiz-heading]').evaluate(el=>{
      const e=new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true});
      e.preventDefault();
      el.dispatchEvent(e);
    });
    const consumedAt=await q();
    if(consumedAt==='1')await button('next-question').press('Enter');
    assert.equal(await active(),'1');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await q(),'1');
    await button('next-question').press('Enter');
    assert.equal(await active(),'1');
    await page.goBack();
    assert.ok(page.url().startsWith('data:text/html,'));
    await page.goForward();
    await button('start-test').waitFor();
    await snap('restored');
    await button('start-test').press('Enter');
    assert.equal(await q(),'1');
    assert.equal(await chosen(),0);
    const stores=await page.evaluate(()=>[localStorage.length,sessionStorage.length]);
    assert.deepEqual(stores,[0,0]); assert.deepEqual(errors,[]);
    log({id,manifest,first,second,candidateKey,consumedAt,backKept:true,reopenEmpty:true,stores,errors});
    if(expected==='before'){
      assert.match(second,/返回修改/);
      assert.equal(candidateKey,1);assert.equal(consumedAt,'1');
    }else{
      assert.match(second,/上一题/);assert.match(second,/后退/);
      assert.equal(candidateKey,0);assert.equal(consumedAt,'2');
    }
  }finally{await page.close();await site.close();}
}
try{for(const id of ['rain-radio','night-shop','resume-task'])await journey(id);}
finally{await browser.close();}
