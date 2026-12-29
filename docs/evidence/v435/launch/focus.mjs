// Optional, only for the mixed-action report. Mock all clipboard access before loading the app.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {writeFile} from 'node:fs/promises';
const [scope,url,out,entryHash]=process.argv.slice(2);
assert.ok(['five','v32'].includes(scope));
assert.match(url,/^http:\/\/127\.0\.0\.1:\d+\/candidate\/$/);
const {chromium}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await chromium.launch({executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
try {
  const page=await browser.newPage({viewport:{width:320,height:568},serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  const errors=[];
  await page.route('**/*',route=>{
    if (new URL(route.request().url()).origin===new URL(url).origin) return route.continue();
    errors.push('external');
    return route.abort();
  });
  page.on('pageerror',e=>errors.push(e.name));
  await page.addInitScript(()=>{
    const writes=[],denied=[];
    const mock={async writeText(text){writes.push(text);}};
    for(const key of ['read','readText','write']) Object.defineProperty(mock,key,{get(){denied.push(key);throw new Error(key);}});
    Object.defineProperty(navigator,'clipboard',{value:mock});
    window.addEventListener('copy',e=>{e.preventDefault();denied.push('copy');},true);
    window.checkMock=()=>({writes,denied,active:navigator.clipboard===mock,
      clean:localStorage.length===0 && sessionStorage.length===0});
  });
  const asset=page.waitForResponse(new URL('/js/candidate-entry.js',url).href);
  await page.goto(url+'tests/happiness-source');
  assert.equal(sha(await (await asset).body()),entryHash);
  const state=()=>page.evaluate(()=>window.checkMock());
  const clean={writes:[],denied:[],active:true,clean:true};
  assert.deepEqual(await state(),clean);
  const modal=page.locator('#modal-content');
  const button=name=>modal.locator('[data-action="'+name+'"]');
  await button('start-test').press('Enter');
  for(const [i,value] of [...'112213'].entries()) {
    const row=modal.locator('[data-option-index="'+(Number(value)-1)+'"]');
    await row.press('Enter');
    assert.equal(await row.getAttribute('data-option-id'),'H-0'+(i+1)+'-'+'CDDCDC'[i]);
    await button('next-question').press('Enter');
  }
  const jump=button('candidate-find-action'),copy=button('candidate-copy-action');
  await jump.waitFor();
  assert.equal(await jump.count(),1);
  assert.equal(await jump.getAttribute('data-winner-key'),'freedom');
  assert.equal(await copy.count(),1);
  assert.equal(await copy.evaluate(el=>el.closest('[data-result-key]').dataset.resultKey),'freedom');
  const memory=modal.locator('[data-result-key=serenity] [data-recall-source]');
  const clue=await memory.innerText();
  assert.match(clue,/第 5 题 · 主分 \+3/);
  assert.match(clue,/从容做完之后还能停下来休息/);
  const line=modal.locator('[data-result-key=freedom] .mq-action-note > p');
  const text=await line.innerText();
  assert.ok(text.trim().length>0);
  await page.evaluate(async()=>{document.documentElement.style.fontSize='200%';await document.fonts.ready;});
  await jump.focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  assert.ok(await line.evaluate(el=>el===document.activeElement));
  assert.deepEqual(await state(),clean);
  const screenshot=await page.screenshot({path:resolve(out,'jump.png')});
  await copy.press('Enter');
  await page.getByText('已复制',{exact:true}).waitFor();
  assert.deepEqual(await state(),{...clean,writes:[text]});
  assert.deepEqual(errors,[]);
  const receipt={scope,entryHash,version:browser.version(),sample:'112213',recallQuestion:5,
    destination:'freedom',heldWrites:0,explicitMockWrites:1,storageEmpty:true,screen:sha(screenshot),errors};
  await writeFile(resolve(out,'result.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
} finally {await browser.close();}
