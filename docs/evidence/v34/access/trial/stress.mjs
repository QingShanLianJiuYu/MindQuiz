import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile,mkdir } from 'node:fs/promises';
import { resolve,join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [source, root, engine, destination, ...options] = process.argv.slice(2);
const load=f=>import(pathToFileURL(resolve(source,'scripts',f+'.mjs')));
const sha=async f=>createHash('sha256').update(await readFile(resolve(root,f))).digest('hex');
const startA=(await load('serve-candidate-artifact')).startCandidateArtifact;
const startD=(await load('build-workbench-candidate')).startWorkbenchCandidate;
const a=await startA({root:resolve(root,'a')});
const d=await startD(resolve(root,'shop'));
const api=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')[engine];
const browser=await api.launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const log=x=>console.log(JSON.stringify({engine,...x}));
log({version:browser.version(),node:process.version,a:await sha('a/artifact-manifest.json'),d:await sha('shop/internal-manifest.json')});
await mkdir(destination,{recursive:true});
const step=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
async function run(shop,kind) {
  const touch=kind.startsWith('touch-'), scale=200;
  const height=shop&&kind!=='held'?522:568;
  const label=(shop?'shop':'animal')+'-'+kind;
  const site=shop?d:a;
  const page=await browser.newPage({viewport:{width:320,height},reducedMotion:'reduce',isMobile:touch,hasTouch:touch});
  page.setDefaultTimeout(8000);
  const errors=[],downloads=[],offsite=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('download',it=>downloads.push(it.suggestedFilename()));
  page.on('request',request=>{
    if(new URL(request.url()).origin!==site.origin || request.method()!=='GET')offsite.push(request.url());
  });
  const action=name=>page.locator('[data-action="'+name+'"]');
  const go=action('candidate-report-actions');
  const destinationAction=action(shop?'restart-test':'candidate-share');
  const heading=page.locator('[data-quiz-heading]');
  const snap=part=>page.screenshot({path:join(destination,label+'-'+part+'.png'),animations:'disabled'});
  const read=loc=>loc.evaluate(el=>{
    const b=el.getBoundingClientRect();
    const s=document.querySelector('#modal-content') || document.scrollingElement;
    const round=x=>Math.round(x*10)/10;
    const x=b.left+b.width/2,y=b.top+b.height/2;
    const hit=[b.top+2,y,b.bottom-2].every(h=>el.contains(document.elementFromPoint(x,h)));
    return {text:el.innerText.slice(0,55),focused:el===document.activeElement,visible:hit&&b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,
      x:round(x),y:round(y),top:round(b.top),bottom:round(b.bottom),scroll:round(s.scrollTop),overflow:s.scrollWidth>s.clientWidth,
      ring:el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle!=='none'};
  });
  const focus=async(loc,key)=>{
    await step(page);
    const result=await read(loc);
    log({label,event:key,result});
    await snap(key);
    assert.ok(result.focused,key+' missing focus');
    assert.ok(result.visible,key+' not fully visible');
    assert.equal(result.overflow,false,key+' horizontal overflow');
    return result;
  };
  const activate=loc=>touch?loc.tap():loc.press('Enter');
  const activateFocused=async pos=>{
    if(touch)await page.touchscreen.tap(pos.x,pos.y);
    else await page.keyboard.press('Enter');
  };
  const state=()=>page.evaluate(()=>({
    href:location.href,
    local:Object.entries(localStorage),session:Object.entries(sessionStorage),
    articles:[...document.querySelectorAll('.mq-result-entry')].map(n=>n.outerHTML),
    buttons:[...document.querySelectorAll('[data-action]')].map(n=>n.dataset.action)
  }));
  try{
    await page.goto(shop?site.url:site.url+'tests/spirit-animal');
    await action('start-test').waitFor();
    await page.evaluate(scale=>{document.documentElement.style.fontSize=scale+'%'},scale);
    await activate(action('start-test'));
    const answers=shop?'AAAAAAA':'AAAAAAAACB';
    for(const [i,c] of [...answers].entries()){
      assert.equal(await page.locator('[data-quiz-current]').innerText(),String(i+1));
      await activate(page.locator('[data-option-index="'+'ABCD'.indexOf(c)+'"]'));
      await activate(action('next-question'));
    }
    await go.waitFor();
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.mq-result-art img')].map(img=>img.decode()));});
    await step(page);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).fontSize),scale===200?'32px':'16px');
    const keys=shop?['r1','r2','r4']:['owl','dolphin','lion'];
    assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(ns=>ns.map(n=>n.dataset.resultKey)),keys);
    assert.equal(await go.innerText(),shop?'跳到重新测试':'跳到分享与保存');
    assert.equal(await action('candidate-report-top').count(),3);
    assert.equal(await action('candidate-report-jump').count(),3);
    assert.equal(await action('candidate-share').count(),shop?0:1);
    assert.equal(await action('candidate-save').count(),shop?0:1);
    const before=await state();
    assert.deepEqual(before.local,[]);
    assert.deepEqual(before.session,[]);
    const summary=await focus(heading,'header');
    const first=await read(go);
    assert.equal(first.visible,true,'shortcut does not fit first screen');
    const far=await read(destinationAction);
    log({label,event:'distance',summary,first,far,answers,keys});
    if(options.includes('--all')){
      for(const [i,key] of keys.entries()){
        await activate(action('candidate-report-jump').nth(i));
        await focus(page.locator('[data-result-key="'+key+'"] [data-result-heading]'),'winner-'+key);
        await activate(action('candidate-report-top').nth(i));
        await focus(heading,'returned-'+key);
      }
    }
    const hitKey=shop?'restart-test':kind.endsWith('save')?'candidate-save':'candidate-share';
    const events=[];
    page.on('console',message=>{
      if (message.text().startsWith('TRACE:')) events.push(JSON.parse(message.text().slice(6)));
    });
    await page.evaluate(()=>{
      for(const name of ['click','keydown'])window.addEventListener(name,event=>{
        console.log('TRACE:'+JSON.stringify([name,event.timeStamp,event.target.closest('[data-action]')?.dataset.action||null,event.repeat||false]));
      },true);
    });
    if(kind==='held'){
      await page.keyboard.press('Tab');
      await page.keyboard.down('Enter');
      await page.keyboard.down('Enter');
      await page.keyboard.up('Enter');
    }else{
      const y=Math.round(first.y+(kind.endsWith('share')?-20:8));
      const tap=()=>touch?page.touchscreen.tap(first.x,y):page.mouse.click(first.x,y);
      await tap();
      await tap();
    }
    await page.waitForTimeout(420);
    const actual=await page.evaluate(()=>({
      local:Object.keys(localStorage),session:Object.keys(sessionStorage),
      preview:!!document.querySelector('.mq-share-preview canvas'),
      restarted:!!document.querySelector('[data-quiz-current]'),
      target:document.activeElement?.dataset?.action
    }));
    log({label,event:'repeat',height,hitKey,events,actual,downloads,offsite});
    assert.deepEqual(actual.local,[]);
    assert.deepEqual(actual.session,[]);
    assert.equal(actual.preview,false);
    assert.equal(actual.restarted,false);
    if(kind!=='held'){
      assert.equal(events[0][2],'candidate-report-actions');
      assert.equal(events[1][2],hitKey);
      assert.ok(events[1][1]-events[0][1] <= 350);
    }else{
      assert.ok(events.some(([name,time,action,repeat])=>name==='keydown'&&repeat&&action===hitKey));
    }
    const located=await focus(destinationAction,'target');
    if(kind==='held')assert.ok(located.ring,'no keyboard ring');
    assert.ok(located.scroll>2000);
    assert.equal(await page.locator('[data-quiz-current],.mq-share-preview canvas').count(),0);
    assert.deepEqual(await state(),before);
    assert.deepEqual(downloads,[]);
    assert.deepEqual(offsite,[]);
    assert.deepEqual(errors,[]);
    log({label,event:'jump-only',unchanged:true,delta:located.scroll-first.scroll});
    await activateFocused(located);
    if(shop){
      await page.locator('[data-quiz-current]').waitFor();
      assert.equal(await page.locator('[data-quiz-current]').innerText(),'1');
      assert.equal(await page.locator('[data-quiz-answered]').innerText(),'0');
    }else{
      await page.locator('.mq-share-preview canvas[data-card-variant=invite]').waitFor();
    }
    await focus(heading,'destination');
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    assert.deepEqual(errors,[]);
    assert.deepEqual(downloads,[]);
    assert.deepEqual(offsite,[]);
    log({label,event:'passed'});
  }catch(err){
    log({label,event:'failed',message:err.message,errors,downloads,offsite,active:await read(page.locator(':focus')).catch(()=>null)});
    await snap('failure').catch(()=>{});
    process.exitCode=1;
  }finally{await page.close()}
}
try{
  for(const pointer of ['touch','mouse']){
    await Promise.all([run(false,pointer+'-save'),run(false,pointer+'-share'),run(true,pointer+'-restart')]);
  }
  await Promise.all([run(false,'held'),run(true,'held')]);
}finally{await browser.close();await a.close();await d.close()}
