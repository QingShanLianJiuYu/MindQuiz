import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decisionChecklist as data } from './source/js/productDecisionChecklistContent.js';
import { startDecisionExperiment } from './preview.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium } = requireBrowser('playwright');
const site=await startDecisionExperiment();
const browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
const print=row=>console.log(JSON.stringify(row));
const shot=(page,name)=>page.screenshot({path:fileURLToPath(new URL(name+'.png',import.meta.url))});

async function findNativeTab(page,control) {
  for(let steps=0;steps<8;steps++) {
    if(await control.evaluate(node=>node===document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail('Element was not reached via native Tab');
}

async function content(page) {
  const read = selector=>page.locator(selector).textContent();
  return {
    name:(await read('main .mq-category')).trim(),
    scenario:await read('[data-scenario]'),
    title:await read('h1'),
    alternatives:await page.locator('[data-alternatives] li').allTextContents(),
    question:await read('#experiment-question'),
    options:await page.locator('[data-case]').evaluateAll(items=>items.map(item=>({
      id:item.dataset.case, text:item.querySelector('[data-case-label]').textContent,
      why:item.querySelector('[data-decision-why]').textContent,
      check:item.querySelector('[data-decision-check]').textContent,
      stop:item.querySelector('[data-decision-stop]').textContent,
    }))),
  };
}

const expected={
  name:data.name, title:data.scenario.title, scenario:data.scenario.text,
  alternatives:data.scenario.alternatives.map(item=>item.text),
  question:data.question,options:data.options,
};
function isolation(page) {
  return page.evaluate(async()=>({
    local:Object.keys(localStorage),session:Object.keys(sessionStorage),idb:await indexedDB.databases(),
    cookies:document.cookie,inputFields:document.querySelectorAll('form,input,textarea,[contenteditable]').length,
    noOverflow:document.documentElement.scrollWidth===innerWidth,
  })).then(observed=>assert.deepEqual(observed,{local:[],session:[],idb:[],cookies:'',inputFields:0,noOverflow:true}));
}
function scrollForStop(page,id) {
  return page.locator(`[data-case="${id}"] [data-decision-stop]`).evaluate(node=>
    Math.max(0,Math.ceil(node.getBoundingClientRect().bottom+scrollY-innerHeight)));
}

try {
  const route=await fetch(site.origin+'/candidate/research/decision-checklist/');
  assert.equal(route.status,404);
  for(const [width,height,touch] of [[1440,900,false],[320,600,true]]) {
    const viewport={width,height};
    const staticPage=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,javaScriptEnabled:false});
    const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
    const requests=[];
    const errors=[];
    page.on('request',request=>requests.push([request.method(),request.url()]));
    page.on('pageerror',error=>errors.push(error.message));
    await staticPage.goto(site.origin+'/static/');
    await page.goto(site.origin+'/filter/');
    await page.locator('[data-active]').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await staticPage.evaluate(()=>document.fonts.ready);
    assert.deepEqual(await content(staticPage),expected);
    assert.deepEqual(await content(page),expected);
    assert.equal(await staticPage.locator('[data-case]:visible').count(),4);
    assert.equal(await page.locator('[data-case]:visible').count(),0);
    assert.deepEqual(await page.locator('[data-choice]').allTextContents(),data.options.map(option=>option.text));
    assert.equal(await staticPage.locator('script').count(),0);
    assert.equal(await page.locator('main [data-choice]').count(),4);
    await isolation(staticPage);
    await isolation(page);
    const loadRequests=requests.length;
    await shot(staticPage,width+'x'+height+'-static-top');
    await shot(page,width+'x'+height+'-filter-start');
    const geometry=[];
    for(const option of data.options) {
      const button=page.getByRole('button',{name:option.text,exact:true});
      const bounds=await button.boundingBox();
      assert.ok(bounds.width>=44&&bounds.height>=44);
      if(touch) await button.tap();
      else {
        await findNativeTab(page,button);
        assert.equal(await button.evaluate(node=>getComputedStyle(node).outlineWidth),'3px');
        await page.keyboard.press('Enter');
        assert.equal(await button.evaluate(node=>node===document.activeElement),true);
      }
      const card=page.locator('[data-case]:visible');
      assert.equal(await card.count(),1);
      assert.equal(await card.getAttribute('data-case'),option.id);
      assert.equal(await card.getByRole('heading',{name:option.text}).count(),1);
      for(const key of ['why','check','stop']) {
        assert.equal(await card.locator('[data-decision-'+key+']').innerText(),option[key]);
      }
      assert.equal(await page.locator('[data-choice][aria-pressed="true"]').count(),1);
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      assert.equal(await page.getByRole('status').innerText(),`已显示${option.text}的核对建议。`);
      assert.equal(requests.length,loadRequests);
      geometry.push({id:option.id,staticScrollPxForFullStop:await scrollForStop(staticPage,option.id),
        filterScrollPxForFullStopAfterTapOrEnter:await scrollForStop(page,option.id)});
    }
    const selected=page.locator('[data-case]:visible');
    await selected.locator('[data-decision-stop]').scrollIntoViewIfNeeded();
    await shot(page,width+'x'+height+'-filter-stop');
    await page.reload();
    await page.locator('[data-active]').waitFor();
    assert.equal(await page.locator('[data-case]:visible').count(),0);
    const last=page.getByRole('button',{name:data.options.at(-1).text,exact:true});
    if(touch) await last.tap();
    else {
      await findNativeTab(page,last);
      await page.keyboard.press('Enter');
    }
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
    assert.equal(await page.locator('[data-case]:visible').count(),0);
    await isolation(page);
    assert.deepEqual(errors,[]);
    assert.ok(requests.every(([method,url])=>method==='GET'&&new URL(url).origin===site.origin));
    print({viewport:`${width}x${height}`,nativeKeyboard:!touch,nativeTouch:touch,verifiedSourceScalarFields:4+data.scenario.alternatives.length+data.options.length*5,
      contentParityAll4x3:true,staticAllFourWithoutScript:true,filterOneAfterSelection:true,
      reloadAndEmulatedPagehideClear:true,noStorageNoNetworkInteraction:true,unchangedExistingRoute:true,geometry});
    await Promise.all([staticPage.close(),page.close()]);
  }
  const blocked=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:600}});
  await blocked.goto(site.origin+'/filter/');
  assert.equal(await blocked.locator('[data-case]:visible').count(),4);
  assert.equal(await blocked.locator('button[data-choice]:visible').count(),0);
  print({kind:'filter-fallback',javascriptDisabled:true,staticAllOptionsAndActionsVisible:true});
  await blocked.close();
} finally {
  await browser.close();
  await site.close();
}
