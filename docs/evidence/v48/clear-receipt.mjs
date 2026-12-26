import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const [root,out,engine='chromium',mode='red']=process.argv.slice(2);
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const playwright=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const site=await startCandidateArtifact({root:resolve(root)});
const digest=file=>createHash('sha256').update(readFileSync(resolve(root,file))).digest('hex');
const log=entry=>console.log(JSON.stringify(entry));
mkdirSync(out,{recursive:true});
let browser;
try{
  browser=await playwright[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
  log({engine,version:browser.version(),source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
    manifest:digest('artifact-manifest.json'),history:digest('js/productHistory.js')});
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',locale:'zh-CN'});
  ctx.setDefaultTimeout(16000);
  const errors=[],key='mindquiz.p02-r01.history';
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort());
  const first=await ctx.newPage(),second=await ctx.newPage();
  for(const page of [first,second])page.on('pageerror',e=>errors.push(e.message));
  const action=(p,name)=>p.locator('[data-action="'+name+'"]').first();
  const press=async(p,name)=>action(p,name).press('Enter');
  const raw=page=>page.evaluate(k=>localStorage.getItem(k),key);
  const shot=async (page,name)=>page.screenshot({path:join(out,engine+'-'+name+'.png'),animations:'disabled'});
  const receipt=()=>first.evaluate(()=>({
    label:document.querySelector('[data-action="candidate-save"]').innerText,
    disabled:document.querySelector('[data-action="candidate-save"]').disabled,
    notice:document.querySelector('.mq-report-tools [role=status]')?.innerText,
    history:document.querySelector('#history-container [role=status]')?.textContent,
    expanded:document.querySelector('details.mq-breakdown').open,
    failures:window.failedHistoryRead??0,
  }));
  await Promise.all([first.goto(site.url+'tests/meeting-role/'),second.goto(site.url)]);
  await press(first,'start-test');
  for(const n of '14253'){
    await first.keyboard.press(n);await press(first,'next-question');
  }
  await first.locator('[data-result-key="framing"] .mq-breakdown summary').press('Enter');
  for(const once of [false,true]){
    await press(first,'candidate-save');
    await first.locator('.mq-report-tools [role=status]').filter({hasText:'已保存结果摘要'}).waitFor();
    await action(second,'candidate-history').waitFor();
    assert.ok(await raw(first));
    assert.equal(await raw(first),await raw(second));
    const saved=await receipt();
    assert.ok(saved.expanded&&saved.disabled);
    await first.evaluate(({key,once})=>{
      window.seenClear=false;
      window.addEventListener('storage',event=>{
        if(event.key===key&&event.newValue===null)window.seenClear=event.isTrusted;
      },{once:true});
      // Simulate one refused read only. The clear, storage event and storage contents are real.
      if(!once)return;
      const real=Storage.prototype.getItem;
      Storage.prototype.getItem=function(name){
        if(this!==localStorage||name!==key)return real.call(this,name);
        Storage.prototype.getItem=real;
        window.failedHistoryRead=1;
        throw new DOMException('One simulated history read denial','SecurityError');
      };
    },{key,once});
    await press(second,'candidate-clear-history');
    await press(second,'candidate-remove-confirm');
    await second.locator('#history-container [role=status]').filter({hasText:/已清除/}).waitFor();
    await first.waitForFunction(()=>window.seenClear);
    await first.bringToFront();
    await first.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
    assert.equal(await first.evaluate(()=>window.failedHistoryRead??0),once?1:0);
    assert.equal(await raw(first),null);
    assert.equal(await raw(second),null);
    await action(first,'candidate-save').scrollIntoViewIfNeeded();
    const after=await receipt();
    log({mode:once?'one-read-denied':'normal',vector:'14253',saved,after,storeEmptyOnBoth:true,clearEventTrusted:true});
    assert.equal(after.failures,once?1:0);
    assert.ok(after.expanded);
    if(!once){assert.equal(after.disabled,false);continue}
    await shot(first,'post-clear');
    await press(first,'candidate-share');
    await press(first,'candidate-share-back');
    const returned=await receipt();
    log({returned,errors});
    assert.equal(await raw(first),null);
    assert.deepEqual(errors,[]);
    if(mode==='red'){
      assert.ok(after.disabled&&returned.disabled);
      assert.match(after.notice,/已保存结果摘要/);
      assert.match(returned.notice,/已保存结果摘要/);
    }else{
      assert.ok(!after.disabled&&!returned.disabled);
      assert.doesNotMatch(after.notice??'',/已保存结果摘要/);
      await press(first,'candidate-save');
      await first.locator('.mq-report-tools [role=status]').filter({hasText:'已保存结果摘要'}).waitFor();
      await action(second,'candidate-history').waitFor();
      assert.equal(JSON.parse(await raw(first))[0].winners[0].key,'framing');
      log({explicitRetry:true});
    }
  }
}finally{await browser?.close();await site.close()}
