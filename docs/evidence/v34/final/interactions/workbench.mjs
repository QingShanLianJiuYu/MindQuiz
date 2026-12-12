import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const [variant,engine='chromium']=process.argv.slice(2);
const folder=resolve(variant,'source');
const {startContentInspector}=await import(folder+'/scripts/serve-content-inspector.mjs');

const api=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const site=await startContentInspector({profile:'v32',directory:resolve(variant,'c')});
const browser=await api[engine].launch();
const portrait={width:375,height:667}, landscape={width:667,height:375};
try {
  for(const scope of ['workbench']){
    const page=await browser.newPage({viewport:portrait,hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce',locale:'zh-CN'});
    page.setDefaultTimeout(6000);
    const action=name=>page.locator('[data-action="'+name+'"]');
    const choice=index=>page.locator('[data-option-index="'+index+'"]');
    await page.addInitScript(()=>{
      const add=MediaQueryList.prototype.addEventListener;
      const scroll=Element.prototype.scrollIntoView;
      window.seen={listeners:0,scrolls:[],events:[]};
      MediaQueryList.prototype.addEventListener=function(...args) {
        if(this.media==='(orientation: landscape)' && args[0]==='change') window.seen.listeners++;
        return add.apply(this,args);
      };
      Element.prototype.scrollIntoView=function(...args){
        if(this.matches('.mq-option')){
          const r=this.getBoundingClientRect();
          window.seen.scrolls.push({ keyboard:this.matches(':focus-visible'), outside: r.top<0||r.bottom>innerHeight, top:r.top,bottom:r.bottom,h:innerHeight,args });
        }
        return scroll.apply(this,args);
      };
      addEventListener('resize',()=>window.seen.events.push({time:performance.now(),name:'resize'}));
      matchMedia('(orientation: landscape)').onchange=()=>window.seen.events.push({time:performance.now(),name:'orientation'});
    });
    if(engine==='chromium') { const cdp=await page.context().newCDPSession(page); await cdp.send('Page.setFontSizes',{fontSizes:{standard:32}}); }
    await page.goto(site.origin+'/content-workbench/');
    page.on('dialog',d=>d.accept());
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.locator('#source').selectOption('spirit-animal');
    await page.locator('#revise').press('Enter');
    for(let i=0;i<4;i++) {
      await page.locator('#preview').press('Enter');
      await action('start-test').press('Enter');
      await choice(2).press('Enter');
      await page.keyboard.press('Tab');
      await page.locator('#pause-preview').press('Enter');
      assert.equal(await page.locator('#session').isVisible(),false);
      await page.locator('#resume-preview').press('Enter');
      assert.equal(await choice(2).getAttribute('aria-pressed'),'true');
      await page.keyboard.press('Escape');
      await page.locator('#preview').waitFor();
      assert.equal(await page.locator('#player .mq-option').count(),0);
    }
    await page.locator('#preview').press('Enter');
    if(engine==='webkit') await page.evaluate(()=>document.documentElement.style.setProperty('font-size','200%','important'));
    await page.evaluate(()=>document.fonts.ready);
    const seen=()=>page.evaluate(()=>window.seen);
    const view=async size=>{
       await page.setViewportSize(size);
       await page.waitForFunction(({width,height})=>innerWidth===width&&innerHeight===height,size);
       await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    };
    await action('start-test').press('Enter');
    await view(landscape);
    await view(portrait);
    assert.equal((await seen()).scrolls.length,0,'No answer scroll when a heading is focused');
    for(let i=0;i<3;i++){
      await choice(0).press('Enter');
      await action('next-question').press('Enter');
      await action('go-back').press('Enter');
    }
    assert.equal((await seen()).listeners,1);
    await choice(3).tap();
    assert.equal(await choice(3).evaluate(n=>n.matches(':focus-visible')),false);
    await view(landscape);
    await view(portrait);
    assert.equal((await seen()).scrolls.length,0,'No automatic scroll after touch');
    await choice(2).press('Enter');
    await page.keyboard.press('Tab');
    assert.equal(await choice(3).evaluate(n=>n.matches(':focus-visible')),true);
    await view({width:375,height:520});
    await view(portrait);
    assert.equal((await seen()).scrolls.length,0,'No same-orientation repositioning');
    await view(landscape);
    await view(portrait);
    assert.equal(await choice(2).getAttribute('aria-pressed'),'true');
    assert.equal(await choice(3).evaluate(n=>n.matches(':focus-visible')),true);
    const last=await choice(3).elementHandle();
    const full=()=>last.evaluate(n=>{const b=n.getBoundingClientRect();return b.top>=0 && b.bottom<=innerHeight && document.activeElement===n});
    assert.ok(await full());
    await view(landscape);
    assert.ok(await full());
    await page.keyboard.press('Space');
    assert.equal(await choice(3).getAttribute('aria-pressed'),'true');
    assert.ok(await full());
    await page.keyboard.press('Escape');
    await page.locator('#preview').waitFor();
    const beforeExit=await seen();
    await view(portrait);
    assert.ok(await page.locator('#preview').evaluate(n=>n===document.activeElement));
    const stats=await seen();
    assert.deepEqual(errors,[]);
    assert.deepEqual(stats.scrolls,beforeExit.scrolls);
    assert.equal(stats.listeners,1);
    assert.ok(stats.scrolls.length<=3);
    for (const item of stats.scrolls) {
      assert.equal(item.keyboard,true);
      assert.equal(item.outside,true);
      assert.deepEqual(item.args,[{block:'nearest',inline:'nearest',behavior:'instant'}]);
    }
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    console.log(JSON.stringify({variant,scope,engine,...stats}));
    await page.close();
  }
}finally{await browser.close();await site.close();}
