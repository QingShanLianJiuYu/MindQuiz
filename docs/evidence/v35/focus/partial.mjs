import {strict as assert} from 'node:assert';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const [variant,engine,mode,count,tag]=process.argv.slice(2);
const dir=resolve('../../v34',variant);
const root=resolve(dir,'a');
const digest=createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex');
const {startCandidateArtifact}=await import(pathToFileURL(resolve(dir,'source/scripts/serve-candidate-artifact.mjs')));
const require=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const browser=await require('playwright')[engine].launch();
const site=await startCandidateArtifact({root});
const emit=row=>console.log(JSON.stringify(row));
let errors=0,denied=0;
async function inspect(page){
  return page.evaluate(()=>{
    const f=document.activeElement,r=f.getBoundingClientRect();
    const panel=document.querySelector('#modal-content');
    const view=panel.querySelector('.mq-report-heading')?'report':panel.querySelector('.mq-intro-main')?'intro':
      panel.querySelector('.mq-history-reader')?'summary':'directory';
    return {view,path:location.pathname,focus:f.dataset.testId||f.dataset.action||f.id||f.tagName,
      visible:r.top>=0&&r.bottom<=innerHeight&&r.width>0&&r.height>0,
      actions:[...new Set([...panel.querySelectorAll('[data-action]')].map(x=>x.dataset.action))],
      report:!!panel.querySelector('[data-result-key]'),evidence:!!panel.querySelector('.mq-evidence-list'),
      notice:!!panel.querySelector('[role="status"]'),storage:[localStorage.length,sessionStorage.length]};
  });
}
async function tabTo(page,selector) {
  for(let i=0;i<22;i++) {
    if(await page.evaluate(s=>document.activeElement.matches(s),selector)) return i;
    await page.keyboard.press('Tab');
  }
  throw Error('Cannot reach '+selector);
}
let firstFailure=0,firstSuccess=0;
async function run(i){
  const context=await browser.newContext({viewport:{width:375,height:812},locale:'zh-CN',serviceWorkers:'block'});
  const page=await context.newPage();
  await context.route('**/*',route=>{
    const req=route.request();
    if(req.method()==='GET' && new URL(req.url()).origin===site.origin) return route.continue();
    denied++;
    return route.abort();
  });
  page.on('pageerror',()=>errors++);
  page.setDefaultTimeout(6000);
  const action=name=>page.locator('#modal-content [data-action="'+name+'"]');
  const opener='.mq-test[data-test-id=meeting-role]';
  const shot=name=>page.screenshot({path:tag+'-'+i+'-'+name+'.png'});
  const snap=stage=>page.evaluate(name=>window.snapshot(name),stage);
  try {
    await page.addInitScript(selector=>{
      const events=window.trace=[];
      window.snapshot=stage=>{
        const card=document.querySelector(selector);
        if(!card)return;
        const {x,y,width,height,bottom}=card.getBoundingClientRect();
        const panel=document.querySelector('#modal-content'),f=document.activeElement;
        const visible=Math.max(0,Math.min(bottom,innerHeight)-Math.max(0,y));
        const hit=yy=>document.elementFromPoint(x+width/2,yy)?.closest('button')===card;
        const row={stage,ms:Math.round(performance.now()),win:scrollY,page:document.scrollingElement.scrollHeight,modal:panel.scrollTop,
          open:!document.querySelector('#test-modal').classList.contains('hidden'),x,y,width,height,bottom,
          focus:f.dataset.testId||f.dataset.action||f.id||f.tagName,visible,full:y>=0&&bottom<=innerHeight,
          centerHit:hit(y+height/2),visibleHit:visible>0&&hit(Math.max(y,0)+visible/2)};
        events.push(row);return row;
      };
      window.addEventListener('focusin',e=>{if(e.target.matches(selector))window.snapshot('card-focus');},true);
      window.addEventListener('keydown',e=>{
        if(e.key!=='Enter')return;
        if(e.target.matches(selector))window.snapshot('catalog-enter');
        if(e.target.matches('[data-action="close-modal"]')){
          window.exitTime=performance.now();
          window.snapshot('exit-enter');
          for(const n of [20,160,340,370,500,850,1150])setTimeout(()=>window.snapshot('exit+'+n),n);
        }
        if(e.target.matches('[data-action="open-recommend"]'))window.snapshot('recommend-enter');
      },true);
      window.addEventListener('popstate',()=>window.snapshot('popstate'),true);
      window.addEventListener('scroll',()=>window.snapshot('win-scroll'),{passive:true});
    },opener);
    await page.goto(site.url);
    if(mode==='press')await page.locator(opener).press('Enter');
    else {
      await page.locator(opener).waitFor();
      await snap('catalog-before');
      if(mode==='tab'||mode==='partial')await tabTo(page,opener);
      else await page.locator(opener).focus();
      await snap('catalog-focused');
      if(mode==='partial') {
        await page.mouse.move(180,450);
        await page.mouse.wheel(0,-402);
        await page.waitForTimeout(350);
        await snap('scrolled-partial');
      }
      if(i===1)await shot('before');
      await page.keyboard.press('Enter');
    }
    await action('start-test').press('Enter');
    for(let j=0;j<5;j++){
      await page.locator('[data-option-id$="-A"]').press('Enter');
      await action('next-question').press('Enter');
    }
    await page.locator('[data-result-key=framing]').waitFor();
    const links=await page.locator('.mq-related [data-action=open-recommend]').evaluateAll(nodes=>nodes.map(n=>n.dataset.testId));
    assert.deepEqual(links,['spirit-animal','communication-style','happiness-source','ei-person']);
    const tabs=await tabTo(page,'.mq-related [data-action=open-recommend]');
    const trigger=await inspect(page);
    assert.equal(trigger.focus,links[0]);
    await page.keyboard.press('Enter');
    await action('start-test').waitFor();
    const next=await inspect(page);
    assert.equal(next.path,'/candidate/tests/'+links[0]);
    const returnTabs=await tabTo(page,'[data-action=close-modal]');
    const returnLabel=await action('close-modal').first().innerText();
    await page.keyboard.press('Enter');
    await page.waitForURL(site.url);
    await page.locator('#test-modal').waitFor({state:'hidden'});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const returned=await inspect(page);
    const early=await snap('probe');
    const capture=!returned.visible?!firstFailure++:!firstSuccess++;
    if(capture)await shot('probe');
    await page.waitForFunction(()=>window.trace.some(r=>r.stage==='exit+1150'));
    const late=await snap('settled');
    if(capture)await shot('settled');
    const trace=await page.evaluate(()=>window.trace);
    const hitY=late.visible>0?Math.max(late.y,0)+late.visible/2:0;
    let clickOpened=false;
    if(late.visibleHit) {
      await page.mouse.click(late.x+late.width/2,hitY);
      await action('start-test').waitFor();
      clickOpened=page.url()===site.url+'tests/meeting-role';
    }
    emit({i,tabs,returnTabs,returnLabel,returned,early,late,capture,clickOpened,trace});
  }finally{await context.close();}
}
try{
 emit({variant,engine,version:browser.version(),mode,count:Number(count),digest});
 for(let i=1;i<=Number(count);i++)await run(i);
 assert.deepEqual([errors,denied],[0,0]);
 emit({errors,denied});
}finally{await browser.close();await site.close();}
