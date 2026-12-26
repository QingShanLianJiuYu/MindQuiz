import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
const [source,five,engine]=process.argv.slice(2);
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
context.setDefaultTimeout(6500);
const page=await context.newPage(), other=await context.newPage();
const action=(tab,id)=>tab.locator('[data-action="'+id+'"]');
const key=(tab,id)=>action(tab,id).first().press('Enter');
async function snapshot(tab,name){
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
  await tab.screenshot({path:engine+'-'+name+'.png',animations:'disabled'});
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
async function inspect(width,height,fontScale,name) {
  await page.setViewportSize({width,height});
  await page.evaluate(scale=>document.documentElement.style.fontSize=scale+'%',fontScale);
  const confirmation=page.locator('[data-action=candidate-remove-confirm]');
  const trigger=name==='all'?action(page,'candidate-clear-history'):action(page,'candidate-remove-one').last();
  await trigger.press('Enter');
  await confirmation.waitFor();
  for(const step of ['cancel','confirm']){
    if(step==='confirm')await page.keyboard.press('Tab');
    const data=await page.evaluate(()=>{
      const bounds=el=>{const {x,y,width,height,bottom}=el.getBoundingClientRect();return {text:el.textContent.trim(),y,bottom,height};};
      return {
        active:bounds(document.activeElement),
        question:bounds(document.querySelector('#mq-remove-question')),
        warning:bounds(document.querySelector('#mq-remove-effect')),
        row:bounds(document.querySelector('.mq-remove-panel')),
      };
    });
    log(name,{width,height,fontScale,step,...data});
    await page.screenshot({path:[engine,'delete',width,fontScale,name,step].join('-')+'.png',animations:'disabled'});
  }
  await page.keyboard.press('Escape');
  await confirmation.waitFor({state:'detached'});
}
try{
  log('build',{commit,manifest,engine,version:browser.version()});
  await complete(other,'meeting-role','11111');
  await complete(other,'happiness-source','243212');
  await page.goto(url);
  for(const params of [[390,844,100],[320,568,200],[568,320,200],[667,375,200],[844,390,200]]){
    await inspect(...params,'one');
    await inspect(...params,'all');
  }
  log('errors',{errors});
  assert.deepEqual(errors,[]);
}finally{await browser.close();await site.close();}
