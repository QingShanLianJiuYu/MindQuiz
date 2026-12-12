import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile,mkdir } from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [experiment,browserName,mode,dir] = process.argv.slice(2);
await mkdir(dir,{recursive:true});
const script = f=>import(pathToFileURL(resolve(experiment,'source/scripts',f+'.mjs')));
const A=await (await script('serve-candidate-artifact')).startCandidateArtifact({root:resolve(experiment,'a')});
const D=await (await script('build-workbench-candidate')).startWorkbenchCandidate(resolve(experiment,'shop'));
const sha=async f=>createHash('sha256').update(await readFile(resolve(experiment,f))).digest('hex');
const engine=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')[browserName];
const browser=await engine.launch({executablePath:process.env['MQ_'+browserName.toUpperCase()+'_EXECUTABLE']});
const touch=mode==='touch', drag=touch&&browserName==='chromium';
const log=data=>console.log(JSON.stringify({engine:browserName,mode,...data}));
log({start:true,version:browser.version(),A:await sha('a/artifact-manifest.json'),D:await sha('shop/internal-manifest.json'),drag});
async function run(shop,scale) {
  const view=shop?'D':'A';
  const save=(event,fields)=>log({view,scale,event,...fields});
  const page=await browser.newPage({viewport:{width:320,height:568},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
  page.setDefaultTimeout(7000);
  const cdp=drag?await page.context().newCDPSession(page):null;
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const action=name=>'[data-action="'+name+'"]';
  const choose=loc=>touch?loc.tap():loc.press('Enter');
  const enter=selector=>choose(page.locator(selector));
  const last=shop?'r4':'lion';
  const lastButton=action('candidate-report-jump')+'[data-winner-key="'+last+'"]';
  const lastEntry='[data-result-key="'+last+'"] ';
  const back=lastEntry+action('candidate-report-top');
  const end=action(shop?'restart-test':'candidate-share');
  const title='[data-quiz-heading]';
  const wait=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const shot=stage=>page.screenshot({path:join(dir,view+'-'+scale+'-'+stage+'.png'),animations:'disabled'});
  async function read(selector) {
    return page.evaluate(sel=>{
      const active=document.activeElement;
      const n=sel?document.querySelector(sel):active;
      const box=n.getBoundingClientRect();
      const s=document.querySelector('#modal-content')||document.scrollingElement;
      const r=x=>Math.round(x*10)/10;
      const style=getComputedStyle(n);
      const x=box.left+box.width/2,y=box.top+box.height/2;
      const hit=[box.top+2,y,box.bottom-2].every(row=>n.contains(document.elementFromPoint(x,row)));
      return {text:(n.dataset.action||n.nodeName)+':'+(n.innerText||'').slice(0,11),top:r(box.top),bottom:r(box.bottom),
        x:r(x),y:r(y),scroll:s.scrollTop,visible:hit&&box.top>=0&&box.bottom<=innerHeight&&box.left>=0&&box.right<=innerWidth,
        focused:n===active,focusVisible:n.matches(':focus-visible'),outline:style.outlineStyle+'/'+style.outlineWidth};
    },selector);
  }
  async function mounted(stage,selector) {
    await wait();
    const target=await read(selector);
    save(stage,{target});
    await shot(stage);
    assert.ok(target.focused,stage+' did not focus');
    assert.ok(target.visible,stage+' outside viewport');
  }
  async function navigate(stage,selector) {
    const start=await read(selector);
    const steps=[];
    let lastState=start;
    try {
      if(touch) {
        while(!lastState.visible&&steps.length<70) {
          if(cdp) {
            const delta=Math.min(420,Math.max(90,lastState.bottom-481));
            const sign=lastState.top<0?-1:1;
            for(let n=0;n<=6;n++) {
              await cdp.send('Input.dispatchTouchEvent',{type:n?'touchMove':'touchStart',touchPoints:[{x:165,y:(sign>0?500:68)-sign*delta*n/6}]});
              await page.waitForTimeout(13);
            }
            await page.waitForTimeout(110);
            await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
          } else await page.locator(selector).scrollIntoViewIfNeeded();
          await wait();
          const next=await read(selector);
          steps.push(next.scroll);
          assert.notEqual(next.scroll,lastState.scroll,'No scroll progress');
          lastState=next;
        }
      } else {
        while(!lastState.focused&&steps.length<18) {
          await page.keyboard.press('Tab');
          await wait();
          const current=await read();
          steps.push(current);
          lastState=await read(selector);
        }
        assert.ok(lastState.focused,'Tab did not reach '+selector);
      }
      assert.ok(lastState.visible,'Control not fully visible');
    } finally {
      save(stage,{start,steps,stop:lastState,distance:lastState.scroll-start.scroll});
      await shot(stage);
    }
    if(touch) await page.touchscreen.tap(lastState.x,lastState.y);
    else await page.keyboard.press('Enter');
  }
  try {
    await page.goto(shop?D.url:A.url+'tests/spirit-animal');
    await page.locator(action('start-test')).waitFor();
    await page.evaluate(scale=>{if(scale===200)document.documentElement.style.fontSize='200%'},scale);
    await enter(action('start-test'));
    const answers=shop?'AAAAAAA':'AAAAAAAACB';
    for(const [i,c] of [...answers].entries()) {
      assert.equal(await page.locator('[data-quiz-current]').innerText(),String(i+1));
      await enter('[data-option-index="'+'ABCD'.indexOf(c)+'"]');
      await enter(action('next-question'));
    }
    await page.locator(lastButton).waitFor();
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.querySelectorAll('.mq-result-art img'),img=>img.decode()))});
    await wait();
    assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),shop?['r1','r2','r4']:['owl','dolphin','lion']);
    const metrics=await page.evaluate(()=>{
      const s=document.querySelector('#modal-content')||document.scrollingElement;
      return {width:innerWidth,height:innerHeight,font:getComputedStyle(document.documentElement).fontSize,scrollWidth:s.scrollWidth,scrollHeight:s.scrollHeight,maxScroll:s.scrollHeight-s.clientHeight};
    });
    save('geometry',{answers,metrics,target:await read(title),last:await read(lastButton),end:await read(end)});
    assert.equal(metrics.font,scale===200?'32px':'16px');
    await navigate('last',lastButton);
    await mounted('land',lastEntry+'[data-result-heading]');
    await navigate('back',back);
    await mounted('top',title);
    await navigate('action',end);
    if(shop) {
      await page.locator('[data-quiz-current]').waitFor();
      assert.equal(await page.locator('[data-quiz-current]').innerText(),'1');
    } else await page.locator('.mq-share-preview canvas[data-card-variant=invite]').waitFor();
    await mounted('destination',title);
    assert.deepEqual(errors,[]);
    save('pass',{});
  } catch(e) {
    save('error',{error:e.message,errors,active:await read().catch(()=>null)});
    await shot('failure').catch(()=>{});
    // Preserve the failed frame and its code. Probe operability independently.
    process.exitCode=1;
    if (!shop && e.message==='Control not fully visible' && (await read(end)).focused) {
      await page.keyboard.press('Enter');
      await page.locator('.mq-share-preview canvas[data-card-variant=invite]').waitFor();
      await mounted('after-enter',title);
      save('preview-opened',{errors});
    }
    if (shop && e.message==='destination outside viewport') {
      await page.keyboard.press('PageDown');
      await page.waitForTimeout(400);
      save('after-pagedown',{active:await read(title),errors});
      await shot('after-pagedown');
    }
  } finally {await page.close()}
}
try {
  for(const scale of [200]) await Promise.all([run(false,scale),run(true,scale)]);
} finally {await browser.close();await A.close();await D.close()}
