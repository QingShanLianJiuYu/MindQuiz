import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [source, staged, candidateModule] = process.argv.slice(2).map(arg=>resolve(arg));
const importSource = file => import(pathToFileURL(resolve(source,file)));
const { allTests } = await importSource('js/data.js');
const { TestEngine } = await importSource('js/tests.js');
const { routeBrowserAsset } = await importSource('tests/ci/browser-assets.mjs');
const require = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const { chromium }=require('playwright');
const id='mbti-simple';
const quiz=allTests.find(test=>test.id===id);
const engine = new TestEngine();
engine.startTest(quiz);
quiz.questions.forEach((_,position)=>engine.selectAnswer(position,0));
const result=engine.calculateResult();
assert.equal(result.matchPercent,81);

const files = new Set([
  'index.html','favicon.svg','css/style.css','js/api.js','js/auth.js','js/authModal.js',
  'js/components.js','js/confetti.js','js/data.js','js/history.js','js/main.js','js/payChannel.js',
  'js/paywall.js','js/share.js','js/tests.js','js/userCenter.js','js/whimsy.js',
]);
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.svg':'image/svg+xml' };
const sha = bytes=>createHash('sha256').update(bytes).digest('hex');
const print = row=>console.log(JSON.stringify(row));
async function start(withFix) {
  const server=createServer(async (request,response)=>{
    if (request.url==='/fixture.html') {
      response.writeHead(200,{'Content-Type':mime['.html']});
      return response.end('<!doctype html><html><body></body></html>');
    }
    const file=request.url==='/'?'index.html':request.url.slice(1);
    if(!files.has(file)) {response.writeHead(404);return response.end();}
    const bytes=await readFile(withFix&&file==='js/whimsy.js'?candidateModule:resolve(staged,file));
    response.writeHead(200,{'Content-Type':mime[extname(file)]});
    response.end(bytes);
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  return {origin:'http://127.0.0.1:'+server.address().port,
    close:()=>new Promise(done=>server.close(done))};
}
const [before,fixed]=await Promise.all([start(false),start(true)]);
const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});

async function deterministicFrames(site) {
  const page=await browser.newPage();
  await page.goto(site.origin+'/fixture.html');
  try {
    return await page.evaluate(async ()=>{
      const epoch=100;
      const duration=1800;
      Object.defineProperty(performance,'now',{value:()=>epoch});
      let pending=[];
      window.requestAnimationFrame=callback=>pending.push(callback);
      const { animateMatchPercent }=await import('/js/whimsy.js');
      const targets=[0,...Array.from({length:54},(_,index)=>45+index)];
      const times=[-10,0,...Array.from({length:179},(_,index)=>(index+1)*10),1800,1810];
      const results=[];
      for (const target of targets) {
        pending=[];
        document.body.innerHTML='<div class="match-ring"><span class="ring-value"></span></div>';
        const ring=document.querySelector('.match-ring');
        const value=document.querySelector('.ring-value');
        animateMatchPercent(value,target,duration);
        const rows=[];
        for (const time of times) {
          const scheduled=pending;
          pending=[];
          for (const callback of scheduled) callback(epoch+time);
          if (scheduled.length) rows.push([Number.parseInt(value.textContent),Number(ring.style.getPropertyValue('--percent'))]);
        }
        results.push({target,frames:rows.length,final:rows.at(-1)?.[0],
          min:Math.min(...rows.map(row=>row[0])),peak:Math.max(...rows.map(row=>row[0])),
          monotonic:rows.every((row,index)=>index===0||row[0]>=rows[index-1][0]),
          ringAgrees:rows.every(row=>row[0]===row[1]),
          settled:!ring.classList.contains('counting')&&pending.length===0});
      }
      return results;
    });
  } finally { await page.close(); }
}

async function actual(site,{width,height,touch,locked=false}) {
  const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,acceptDownloads:true});
  try {
    const page=await context.newPage();
    const errors=[];
    let paymentRequests=0;
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(locked=>{
      if(locked) localStorage.setItem('quiz_free_count','2');
      window.renderedValues=[];
      new MutationObserver(mutations=>{
        for(const mutation of mutations) {
          if(!mutation.target.classList?.contains('ring-value')) continue;
          const ring=mutation.target.closest('.match-ring');
          window.renderedValues.push({value:Number.parseInt(mutation.target.textContent,10),
            css:Number(ring.style.getPropertyValue('--percent')),animating:ring.classList.contains('counting')});
        }
      }).observe(document,{subtree:true,childList:true});
    },locked);
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.hostname==='localhost'&&url.port==='3001'&&url.pathname==='/api/user/me') {
        return route.fulfill({status:401,contentType:'application/json',
          headers:{'Access-Control-Allow-Origin':site.origin,'Access-Control-Allow-Credentials':'true'},
          body:JSON.stringify({code:401,message:'CI guest'})});
      }
      if(/\/api\/(payment|points|orders|recharge)/.test(url.pathname)) {
        paymentRequests++;
        return route.abort();
      }
      return routeBrowserAsset(route,site.origin);
    });
    await page.goto(site.origin+'/');
    const activate=control=>touch?control.tap():control.click();
    await activate(page.locator('.test-card[data-test-id="'+id+'"] .start-btn'));
    const modal=page.locator('#modal-content');
    await activate(modal.locator('button[data-action="start-test"]'));
    for(const question of quiz.questions) {
      await page.waitForFunction(prompt=>document.querySelector('#modal-content h3')?.textContent.trim()===prompt,question.question.trim());
      await activate(modal.locator('[data-action="select-option"][data-option-index="0"]'));
    }
    await modal.locator('.match-ring.counting').waitFor({state:'visible'});
    await modal.locator('.match-ring.counting').waitFor({state:'hidden'});
    assert.equal(await modal.locator('.ring-value').innerText(),'81%');
    assert.equal(await modal.locator('.match-ring').evaluate(ring=>ring.style.getPropertyValue('--percent')),'81');
    assert.ok((await modal.locator('.result-type').innerText()).includes(result.name));
    const rows=await page.evaluate(()=>window.renderedValues);
    assert.ok(rows.length>=5);
    assert.ok(rows.every(row=>row.value===row.css));
    const frames=rows.map(row=>row.value);
    assert.equal(frames.at(-1),81);
    const history=await page.evaluate(async()=> (await import('/js/history.js')).getCompletedTest('mbti-simple'));
    assert.ok(Number.isFinite(Date.parse(history.completedAt)));
    const {completedAt,...stableHistory}=history;
    assert.deepEqual(stableHistory,{testId:id,resultKey:result.key,resultEmoji:result.emoji,resultName:result.name});
    let png=null;
    let paywall=null;
    if (locked) {
      assert.equal(await modal.locator('[data-action="generate-share"]').count(),0);
      paywall=await modal.locator('.paywall-unlock-btn, .paywall-secondary-btn').allTextContents();
      assert.ok(paywall.some(label=>label.includes('注册立得 100 积分')));
      assert.ok(paywall.some(label=>label.includes('直接付费解锁 ¥0.5')));
    } else {
      assert.equal(await modal.locator('.paywall-cta-card').count(),0);
      await activate(modal.locator('[data-action="generate-share"]'));
      const event=page.waitForEvent('download');
      await activate(modal.locator('#share-card-area').getByRole('button',{name:'保存图片'}));
      const download=await event;
      const bytes=await readFile(await download.path());
      assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10]);
      png={length:bytes.length,sha256:sha(bytes)};
    }
    assert.equal(await page.evaluate(()=>localStorage.getItem('quiz_free_count')),locked?'2':'1');
    assert.deepEqual(errors,[]);
    assert.equal(paymentRequests,0);
    return {viewport:`${width}x${height}`,touch,locked,frames,stableHistory,png,paywall,paymentRequests};
  } finally { await context.close(); }
}

try {
  const [beforeFrames,fixedFrames]=await Promise.all([deterministicFrames(before),deterministicFrames(fixed)]);
  const legacy81=beforeFrames.find(row=>row.target===81);
  assert.ok(legacy81.peak>100);
  assert.equal(legacy81.final,81);
  for (const row of fixedFrames) {
    assert.ok(row.frames>=180 && row.monotonic && row.ringAgrees && row.settled);
    assert.equal(row.min,0);
    assert.equal(row.peak,row.target);
    assert.equal(row.final,row.target);
  }
  print({kind:'deterministic-dom-raf',sourceTargetCount:fixedFrames.length,totalFrames:fixedFrames.reduce((sum,row)=>sum+row.frames,0),
    targets:'0 and 45 through 98 inclusive',earlyAndLateFrames:true,legacy81,after81:fixedFrames.find(row=>row.target===81),allFixedPass:true});
  for (const options of [
    {width:1440,height:900,touch:false},
    {width:390,height:844,touch:true},
    {width:390,height:844,touch:true,locked:true},
  ]) {
    const [old,next]=await Promise.all([actual(before,options),actual(fixed,options)]);
    assert.ok(Math.max(...old.frames)>100, JSON.stringify(old.frames));
    assert.ok(next.frames.every((value,index)=> value>=0&&value<=81&&(index===0||value>=next.frames[index-1])));
    assert.deepEqual(next.stableHistory,old.stableHistory);
    assert.deepEqual(next.png,old.png);
    assert.deepEqual(next.paywall,old.paywall);
    print({kind:'actual-mbti-simple',viewport:old.viewport,touch:old.touch,locked:old.locked,
      beforeFrames:old.frames,fixedFrames:next.frames,beforePeak:Math.max(...old.frames),fixedPeak:Math.max(...next.frames),
      final:81,pngIdentical:Boolean(next.png),png:next.png,paywallPreviewCompared:Boolean(next.paywall),
      historyPreserved:true,noPaymentRequests:true});
  }
} finally {
  await browser.close();
  await Promise.all([before.close(),fixed.close()]);
}
