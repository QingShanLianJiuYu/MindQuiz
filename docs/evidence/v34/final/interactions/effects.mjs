import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const [variant,engine='chromium']=process.argv.slice(2);
const folder=resolve(variant,'source');
const {startCandidateArtifact}=await import(folder+'/scripts/serve-candidate-artifact.mjs');
const {startWorkbenchCandidate}=await import(folder+'/scripts/build-workbench-candidate.mjs');
const api=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const sites={a:await startCandidateArtifact({root:resolve(variant,'a')}),shop:await startWorkbenchCandidate(resolve(variant,'shop'))};
const browser=await api[engine].launch();
const portrait={width:375,height:667}, landscape={width:667,height:375};
try {
  for(const scope of ['a','shop']){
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
    await page.goto(scope==='a'?sites.a.url+'tests/spirit-animal':sites.shop.url);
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
    const stats=await seen();
    assert.equal(stats.listeners,1);
    assert.ok(stats.scrolls.length<=2);
    for (const item of stats.scrolls) {
      assert.equal(item.keyboard,true);
      assert.equal(item.outside,true);
      assert.deepEqual(item.args,[{block:'nearest',inline:'nearest',behavior:'instant'}]);
    }
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    console.log(JSON.stringify({variant,scope,engine,...stats}));
    await page.close();
  }
}finally{await browser.close();await sites.a.close();await sites.shop.close();}
