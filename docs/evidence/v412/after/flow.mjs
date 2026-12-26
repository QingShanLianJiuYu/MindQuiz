import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
const [source,five,engine,mode='inspect']=process.argv.slice(2);
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const log=(item,detail)=>console.log(JSON.stringify({item,...detail}));
const commit=execFileSync('git',['-C',source,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const manifest=sha256(readFileSync(resolve(five,'artifact-manifest.json')));
const {startCandidateArtifact}=await import(pathToFileURL(resolve(source,'scripts/serve-candidate-artifact.mjs')));
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const site=await startCandidateArtifact({root:resolve(five)});
const url=site.origin+'/candidate/';
const context=await browser.newContext({locale:'zh-CN',viewport:{width:390,height:844},reducedMotion:'reduce'});
const errors=[];
context.on('page',tab=>tab.on('pageerror',e=>errors.push(e.message)));
context.setDefaultTimeout(45000);
const page=await context.newPage(), other=await context.newPage();
const action=(tab,id)=>tab.locator('[data-action="'+id+'"]');
const key=(tab,id)=>action(tab,id).first().press('Enter');
async function snapshot(tab,name){
  await tab.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  });
  const data=await tab.evaluate(()=>{
    const el=document.activeElement, box=el.getBoundingClientRect();
    const modal=document.querySelector('#test-modal');
    return {
      active:el.tagName, name:el===document.body?'body':el.textContent.trim().slice(0,65), focused:document.hasFocus(),
      inside:modal.contains(el),visible:!modal.classList.contains('hidden'), top:box.top, bottom:box.bottom,
      shellScroll:scrollY, modalScroll:document.querySelector('#modal-content').scrollTop,
    };
  });
  log(name,data);
  if (!name.includes('-tab')||/(tab1|tab6)$/.test(name)) await tab.screenshot({path:engine+'-'+name+'.png',animations:'disabled'});
  return data;
}
async function complete(tab,id,vector){
  await tab.goto(url+'tests/'+id);
  await key(tab,'start-test');
  for(const digit of vector){
    await action(tab,'select-option').nth(digit-1).press('Enter');
    await key(tab,'next-question');
  }
  await tab.locator('[data-result-key]').first().waitFor();
  await key(tab,'candidate-save');
  await tab.getByText(/已保存结果摘要到本机历史/).waitFor();
}
try{
  log('build',{commit,manifest,engine,version:browser.version(),mode});
  for(const flow of ['clear','replace']){
    if(flow==='replace'){
      await page.close();
    }
    const reader=flow==='clear'?page:await context.newPage();
    await complete(other,'meeting-role','11111');
    await other.goto(url);
    await reader.goto(url);
    await key(reader,'candidate-history');
    await reader.locator('[data-history-practice]').last().press('Enter');
    if(flow==='clear'){
      await key(other,'candidate-clear-history');
      await key(other,'candidate-remove-confirm');
      await other.getByText(/已清除本机历史中的全部/).waitFor();
    }else{
      other.once('dialog',d=>d.accept());
      await complete(other,'meeting-role','31425');
    }
    const expected=flow==='clear'?'这条摘要已在其他页面清除':'这条摘要已在其他页面更新';
    await reader.getByText(expected).waitFor();
    await reader.bringToFront();
    await reader.locator('#test-modal.modal-active').waitFor();
    const changed=await snapshot(reader,flow+'-revoked');
    assert.ok(changed.inside && changed.visible);
    assert.equal(changed.name,expected);
    assert.ok(!(await reader.locator('#modal-content').innerText()).includes('核实信息'));
    assert.equal(await reader.locator('[data-history-practice]').count(),0);
    const returnText='返回本机历史';
    for(let i=1;i<=6;i++){
      await reader.keyboard.press('Tab');
      const state=await snapshot(reader,flow+'-tab'+i);
      if(mode==='red'){
        assert.ok(!state.inside && state.visible);
        if(i===1)assert.equal(state.name,'跳到测试');
      }
      if(mode==='green'){
        assert.ok(state.inside&&state.visible);
        assert.equal(state.name,returnText);
      }
    }
    const hasHiddenCard=await reader.evaluate(()=>document.activeElement.matches('button.mq-test'));
    if(mode==='red')assert.ok(hasHiddenCard);
    if(hasHiddenCard){
      await reader.keyboard.press('Enter');
      await action(reader,'start-test').first().waitFor();
      await reader.locator('#test-modal.modal-active').waitFor();
      const landing=await snapshot(reader,flow+'-hidden-launch');
      assert.equal(landing.name,'你的灵魂动物是什么？');
    }else if(mode==='green'){
      await reader.keyboard.press('Shift+Tab');
      assert.equal((await snapshot(reader,flow+'-reverse')).name,returnText);
      await reader.keyboard.press('Enter');
      await reader.locator('#test-modal').waitFor({state:'hidden'});
      await snapshot(reader,flow+'-return');
    }
  }
  log('errors',{errors});
  assert.deepEqual(errors,[]);
}finally{await browser.close();await site.close();}
