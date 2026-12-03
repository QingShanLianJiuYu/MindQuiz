import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';

const workspace='/workspace/work/mq-v32/audit';
const { startInternalCandidate }=await import(workspace+'/source/scripts/serve-internal-candidate.mjs');
const { chromium }=createRequire('/workspace/scratch/mindquiz-dev/tools/package.json')('playwright');
const artifact=await startInternalCandidate(workspace+'/v31',{profile:'v31'});
const brokenImage='/assets/internal-candidate/twilight-station-story.webp';
const brokenModule='/js/productLogicSecondSet.js';
const requests=[];
const failures=new Set();
const proxy=createServer(async(request,response)=>{
  try{
    const path=new URL(request.url,artifact.origin).pathname;
    if(failures.has(path)){
      requests.push([path,503]);
      response.writeHead(503,{'Content-Type':'text/plain','Cache-Control':'no-store'});
      response.end('Synthetic cold preview resource unavailable');
      return;
    }
    const upstream=await fetch(artifact.origin+request.url,{method:request.method,redirect:'manual'});
    requests.push([path,upstream.status]);
    response.writeHead(upstream.status,Object.fromEntries(upstream.headers));
    response.end(Buffer.from(await upstream.arrayBuffer()));
  }catch(error){console.error(error);response.writeHead(502).end();}
});
proxy.listen(0,'127.0.0.1');
await once(proxy,'listening');
const origin=`http://127.0.0.1:${proxy.address().port}`;
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium'});
const context=await browser.newContext({viewport:{width:320,height:600},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
const page=await context.newPage();
page.setDefaultTimeout(6500);
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const shot=name=>page.screenshot({path:`${workspace}/screens/resource-${name}.png`,animations:'disabled'});
const action=(verb)=>page.locator(`#modal-content [data-action="${verb}"]`).first();
let failed=0;
async function run(name,operation){
  try{
    console.log(JSON.stringify({name,result:'pass',...(await operation())}));
  }catch(error){
    failed++;
    await shot(name+'-failed').catch(()=>{});
    console.log(JSON.stringify({name,result:'fail',error:error.stack,url:page.url(),errors}));
  }finally{failures.clear();}
}
try{
  await run('story-cover-503-fallback',async()=>{
    failures.add(brokenImage);
    await page.goto(origin+'/candidate/');
    const card=page.locator('[data-test-id="twilight-station-story"]');
    const fallback=card.locator('[data-art-unavailable]');
    await card.scrollIntoViewIfNeeded();
    await fallback.waitFor();
    assert.equal(await fallback.locator('img').count(),0);
    const cardSize=await card.boundingBox();
    await card.scrollIntoViewIfNeeded();
    await shot('cover-503');
    await card.tap();
    await action('start-test').waitFor();
    assert.match(await page.locator('#modal-content [data-quiz-heading]').innerText(),/黄昏车站/);
    assert.ok(requests.some(([path,status])=>path===brokenImage&&status===503));
    await action('start-test').tap();
    await page.locator('[data-option-id="TS-01-A"]').waitFor();
    failures.clear();
    await page.goto(origin+'/candidate/');
    const restored=page.locator('[data-test-id="twilight-station-story"] img');
    await restored.scrollIntoViewIfNeeded();
    await page.waitForFunction(path=>document.querySelector('[data-test-id="twilight-station-story"] img')?.currentSrc.endsWith(path),brokenImage);
    assert.equal(await restored.evaluate(async img=>{await img.decode(); return img.naturalWidth;}),780);
    assert.ok(requests.some(([path,status])=>path===brokenImage&&status===200));
    return {cover:brokenImage,fallbackSize:[cardSize.width,cardSize.height],titleAndStartKept:true,restoredNaturalWidth:780};
  });
  await run('logic-bank-503-retry',async()=>{
    failures.add(brokenModule);
    const path='/candidate/research/logic-challenge-set-2/';
    await page.goto(origin+path);
    const failedHeading=page.getByRole('heading',{name:'候选体验未能加载'});
    await failedHeading.waitFor();
    const retry=page.getByRole('link',{name:'刷新页面'});
    assert.ok(await retry.evaluate(link=>link.getBoundingClientRect().bottom<=innerHeight));
    assert.ok(await failedHeading.evaluate(node=>node===document.activeElement));
    await shot('logic-module-503');
    failures.clear();
    await retry.tap();
    await action('start-test').waitFor();
    assert.equal(new URL(page.url()).pathname,path);
    assert.match(await page.locator('[data-logic-set]').innerText(),/第二套/);
    assert.deepEqual(requests.filter(([item])=>item===brokenModule).map(([,status])=>status),[503,200]);
    await shot('logic-module-recovered');
    return {samePath:true,retryVisibleOnFirstScreen:true,focusedFailureHeading:true,http:[503,200]};
  });
  await run('same-coordinate-next-double-tap',async()=>{
    await page.goto(origin+'/candidate/tests/communication-style/');
    await action('start-test').tap();
    await action('select-option').tap();
    const next=action('next-question');
    await next.scrollIntoViewIfNeeded();
    const rect=await next.boundingBox();
    const x=rect.x+rect.width/2;
    const y=rect.y+rect.height/2;
    await page.touchscreen.tap(x,y);
    await page.touchscreen.tap(x,y);
    assert.equal(await page.locator('[data-quiz-current]').innerText(),'2');
    assert.equal(await page.locator('[data-quiz-answered]').innerText(),'1');
    assert.equal(await page.locator('#modal-content [aria-pressed="true"]').count(),0);
    await page.waitForTimeout(410);
    await action('next-question').tap();
    assert.match(await page.locator('#candidate-question-error').innerText(),/请先选择/);
    await shot('double-tap-no-stale-answer');
    return {question:2,answered:1,noAccidentalSelection:true,missingChoiceFeedback:true,spot:[Math.round(x),Math.round(y)]};
  });
  await run('unknown-detail-strict-404',async()=>{
    const response=await page.goto(origin+'/candidate/tests/rc17-unknown/');
    assert.equal(response.status(),404);
    assert.equal(await page.locator('#test-cards-grid .mq-test').count(),0);
    assert.equal(await page.locator('[data-action="start-test"]').count(),0);
    return {status:404};
  });
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  await new Promise((done,fail)=>proxy.close(error=>error?fail(error):done()));
  await artifact.close();
}
if(failed)process.exitCode=1;
