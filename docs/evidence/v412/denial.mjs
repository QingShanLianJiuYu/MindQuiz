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

try {
  log('build',{commit,manifest,engine,version:browser.version()});
  await complete(other,'meeting-role','11111');
  await page.goto(url);
  await key(page,'candidate-history');
  await page.locator('[data-history-practice]').last().press('Enter');
  const historyKey='mindquiz.p02-r01.history';
  const read=tab=>tab.evaluate(name=>localStorage.getItem(name),historyKey);
  const old=await read(other);
  await page.evaluate(name=>{
    const read=Storage.prototype.getItem;
    Storage.prototype.getItem=function(k){
      if(this!==localStorage||k!==name) return read.call(this,k);
      Storage.prototype.getItem=read;
      throw new DOMException('One history read denied','SecurityError');
    };
  }, historyKey);
  other.once('dialog',d=>d.accept());
  await complete(other,'meeting-role','31425');
  const latest=await read(other);
  assert.notEqual(latest,old);
  assert.match(latest,/核实信息/);
  await page.getByText('暂时无法读取摘要，请返回本机历史后重试。',{exact:true}).waitFor();
  await page.bringToFront();
  const denied=await snapshot(page,'denied');
  assert.ok(denied.inside && denied.active==='H2');
  assert.doesNotMatch(await page.locator('#modal-content').innerText(),/落实交接|核实信息/);
  for (const [i,stroke] of ['Tab','Shift+Tab','Tab'].entries()) {
    await page.keyboard.press(stroke);
    const next=await snapshot(page,'denied-tab'+(i+1));
    assert.equal(next.name,'返回本机历史');
    assert.ok(next.inside && next.top>=0 && next.bottom<=844);
    assert.equal(next.shellScroll,denied.shellScroll);
  }
  await page.keyboard.press('Enter');
  await page.locator('#test-modal').waitFor({state:'hidden'});
  assert.equal((await snapshot(page,'closed')).name,'本机历史');
  await page.keyboard.press('Tab');
  assert.equal((await snapshot(page,'recover')).name,'重新读取本机历史');
  await page.keyboard.press('Enter');
  await action(page,'candidate-history').filter({hasText:'核实信息'}).waitFor();
  assert.equal(await read(page),latest);
  assert.deepEqual(errors,[]);
  log('retry',{current:true,unchanged:true,errors});
}finally{await browser.close();await site.close();}
