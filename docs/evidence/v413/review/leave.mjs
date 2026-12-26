import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const [dist,out,engine] = process.argv.slice(2);
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const {startWorkbenchCandidate}=await import(pathToFileURL(resolve('scripts/build-workbench-candidate.mjs')));
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const log=data=>console.log(JSON.stringify(data));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const viewport={width:360,height:740};
log({engine,version:browser.version(),source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),viewport});
async function verify(id){
  const directory=resolve(dist,id);
  const manifest=hash(await readFile(resolve(directory,'internal-manifest.json')));
  const site=await startWorkbenchCandidate(directory);
  const page=await browser.newPage({viewport,locale:'zh-CN',reducedMotion:'reduce'});
  const dialogs=[], errors=[];
  let accept=false;
  page.on('dialog',async d=>{dialogs.push({type:d.type(),body:d.message(),accept});await (accept?d.accept():d.dismiss());});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(new URL(r.url()).origin!==site.origin||r.method()!=='GET')errors.push('unexpected request');});
  page.setDefaultTimeout(12000);
  const button=name=>page.locator('[data-action="'+name+'"]').first();
  const key=name=>page.keyboard.press(name);
  const state=()=>page.evaluate(()=>({
    question:document.querySelector('[data-quiz-current]').textContent,
    selected:document.querySelector('[aria-pressed=true][data-option-index]')?.dataset.optionIndex??null,
    answered:document.querySelector('[data-quiz-answered]').textContent,
    hint:document.querySelector('#candidate-question-hint').textContent
  }));
  try {
    await page.goto(site.url);
    await button('start-test').press('Enter');
    const first=await state();
    assert.equal(first.selected,null);
    assert.doesNotMatch(first.hint,/上一题/);
    assert.match(first.hint,/后退/);
    await key('1');
    await button('next-question').press('Enter');
    await key('2');
    const second=await state();
    assert.equal(second.answered,'2');
    assert.match(second.hint,/上一题/);
    await button('go-back').press('Enter');
    const restored=await state();
    assert.equal(restored.selected,'0');
    assert.equal(restored.hint,first.hint);
    await key('2');
    await button('next-question').press('Enter');
    assert.deepEqual(await state(),second);
    await key('Escape');
    assert.deepEqual(await state(),second);
    await key('Backspace');
    const corrected=await state();
    assert.equal(corrected.selected,'1');
    assert.equal(corrected.answered,'2');
    if(id==='rain-radio'){
      const file=engine+'-d-returned.png';
      const png=await page.screenshot({path:resolve(out,file),animations:'disabled'});
      log({file,sha256:hash(png)});
    }
    accept=true;
    await button('close-modal').first().press('Enter');
    await button('start-test').waitFor();
    assert.deepEqual(dialogs.map(d=>[d.type,d.accept]),[['confirm',false],['confirm',true]]);
    await button('start-test').press('Enter');
    assert.deepEqual(await state(),first);
    await key('2');
    await page.reload();
    await button('start-test').waitFor();
    await button('start-test').press('Enter');
    assert.deepEqual(await state(),first);
    assert.equal(dialogs.length,2);
    const storage=await page.evaluate(()=>[localStorage.length,sessionStorage.length]);
    assert.deepEqual(storage,[0,0]);assert.deepEqual(errors,[]);
    log({id,manifest,first,second,restored,corrected,dialogs,exit:'intro',midAnswerReload:'intro without dialog',storage,errors});
  }finally{await page.close();await site.close();}
}
try {for(const id of ['rain-radio','night-shop','resume-task']) await verify(id);}
finally{await browser.close();}
