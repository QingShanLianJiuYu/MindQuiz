import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const [directory,scope,tag]=process.argv.slice(2);
const path=resolve(directory,scope);
const mod=name=>import(pathToFileURL(resolve(directory,'source/scripts/'+name+'.mjs')));
const internal=scope==='c';
const site=internal?await (await mod('serve-internal-candidate')).startInternalCandidate(path,{profile:'v32'}):await (await mod('serve-candidate-artifact')).startCandidateArtifact({root:path});
const digest=createHash('sha256').update(await readFile(resolve(path,internal?'internal-manifest.json':'artifact-manifest.json'))).digest('hex');
const {webkit}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await webkit.launch();
const emit=o=>console.log(JSON.stringify(o));
const catalog=site.origin+'/candidate/';
const id='meeting-role';
const snapshot=card=>card.evaluate(node=>{
  const {x,y,width,height,bottom,right}=node.getBoundingClientRect();
  const f=document.activeElement;
  return {focus:f.dataset.testId||f.id||f.tagName,active:f===node,x,y,width,height,bottom,win:scrollY,
    full:x>=0&&right<=innerWidth&&y>=0&&bottom<=innerHeight,
    center:node.contains(document.elementFromPoint(x+width/2,y+height/2))};
});
let failures=0;
async function exercise(touch) {
  const mode=touch?'touch':'mouse';
  const ctx=await browser.newContext({viewport:{width:375,height:812},locale:'zh-CN',isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
  const page=await ctx.newPage();
  const errors=[];
  await page.route('**/*',route=>{
    const req=route.request();if(req.method()==='GET'&&new URL(req.url()).origin===site.origin)return route.continue();
    errors.push('request');return route.abort();
  });
  page.on('pageerror',()=>errors.push('pageerror'));
  page.setDefaultTimeout(6500);
  const activate=button=>touch?button.tap():button.click();
  const modal=page.locator('#modal-content');
  const action=name=>modal.locator('[data-action="'+name+'"]').first();
  const card=page.locator('.mq-test[data-test-id='+id+']');
  try {
    await page.goto(catalog);
    await card.scrollIntoViewIfNeeded();
    const before=await snapshot(card);
    await activate(card);
    await activate(action('start-test'));
    for(let i=0;i<5;i++){
      await activate(modal.locator('[data-option-id$="-A"]'));
      await activate(action('next-question'));
    }
    await modal.locator('[data-result-key=framing]').waitFor();
    const next=modal.locator('.mq-related [data-action=open-recommend]').first();
    const target=await next.getAttribute('data-test-id');
    await activate(next);
    await action('start-test').waitFor();
    await page.waitForURL(catalog+'tests/'+target);
    await activate(action('close-modal'));
    await page.waitForURL(catalog);
    await page.locator('#test-modal').waitFor({state:'hidden'});
    const early=await snapshot(card);
    await page.waitForTimeout(700);
    const late=await snapshot(card);
    await page.screenshot({path:tag+'-'+mode+'.png'});
    let reopened=false;
    if(late.center){
      const point=[late.x+late.width/2,late.y+late.height/2];
      if(touch)await page.touchscreen.tap(...point);else await page.mouse.click(...point);
      await action('start-test').waitFor();
      reopened=page.url()===catalog+'tests/'+id;
    }
    const passed=early.active&&early.full&&early.center&&late.active&&late.full&&late.center&&reopened;
    emit({mode,target,before,early,late,reopened,passed});
    if(!passed)failures++;
    assert.deepEqual(errors,[]);
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  } finally {await ctx.close();}
}
try{
  emit({scope,engine:'webkit',version:browser.version(),digest});
  for(const touch of [false,true])await exercise(touch);
  assert.equal(failures,0,'Expected to return keyboard focus to the opening card');
}finally{await browser.close();await site.close();}
