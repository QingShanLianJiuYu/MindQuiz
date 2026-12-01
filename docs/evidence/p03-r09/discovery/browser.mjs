import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scene } from './scene.mjs';
import { startWritingPreview } from './preview.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const {chromium}=requireBrowser('playwright');
const browser=await chromium.launch({headless:true,executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
const site=await startWritingPreview();
const [reader,attendant]=scene.perspectives;
const print=row=>console.log(JSON.stringify(row));
const shot=(page,filename)=>page.screenshot({path:fileURLToPath(new URL(filename+'.png',import.meta.url))});

function assertBodyIsolated(page) {
  return page.evaluate(async()=>({
    horizontal:document.documentElement.scrollWidth>innerWidth,
    local:Object.keys(localStorage),
    session:Object.keys(sessionStorage),
    idb:await indexedDB.databases(),
    cookies:document.cookie,
    inputs:document.querySelectorAll('input,textarea,form,[contenteditable]').length,
  })).then(actual=>assert.deepEqual(actual,{horizontal:false,local:[],session:[],idb:[],cookies:'',inputs:0}));
}

async function assertPerspective(widget,item) {
  assert.equal(await widget.locator('h3').innerText(),item.name);
  assert.equal(await widget.locator('dd').nth(0).innerText(),item.knows);
  assert.equal(await widget.locator('dd').nth(1).innerText(),item.unknown);
  assert.equal(await widget.locator('q').innerText(),item.opener);
}

try {
  for (const [width,height,touch] of [[1440,900,false],[390,844,true],[320,600,true]]) {
    const viewport={width,height};
    // Static route must work with browser JavaScript disabled.
    const staticPage=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,javaScriptEnabled:false});
    await staticPage.goto(site.origin+'/static/');
    assert.equal(await staticPage.locator('[data-perspective]:visible').count(),2);
    assert.equal(await staticPage.locator('[data-select-perspective]').count(),0);
    await assertPerspective(staticPage.locator('[data-perspective="reader"]'),reader);
    await assertPerspective(staticPage.locator('[data-perspective="attendant"]'),attendant);
    const staticBox=await staticPage.locator('[data-perspective="attendant"]').boundingBox();
    const staticNeedScrollForBoth=Math.max(0,Math.round(staticBox.y+staticBox.height-height));
    const staticBody=await staticPage.locator('[data-common-scene]').innerText();
    await assertBodyIsolated(staticPage);
    await shot(staticPage,width+'x'+height+'-static');
    await staticPage.close();

    const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
    const requests=[];
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>requests.push(request.url()));
    await page.goto(site.origin+'/switch/');
    await page.locator('[data-writing][data-enhanced]').waitFor();
    const beforeSelectionRequests=requests.length;
    assert.equal(await page.locator('[data-common-scene]').innerText(),staticBody);
    assert.equal(await page.locator('[data-perspective]:visible').count(),1);
    const readerPanel=page.locator('[data-perspective="reader"]');
    const attendantPanel=page.locator('[data-perspective="attendant"]');
    const readerButton=page.getByRole('button',{name:reader.name});
    const attendantButton=page.getByRole('button',{name:attendant.name});
    await assertPerspective(readerPanel,reader);
    await assertPerspective(attendantPanel,attendant);
    assert.equal(await attendantPanel.isVisible(),false);
    for(const button of [readerButton,attendantButton]) {
      const box=await button.boundingBox();
      assert.ok(box.width>=44&&box.height>=44);
    }
    if (touch) {
      await attendantButton.tap();
    } else {
      await page.keyboard.press('Tab');
      assert.equal(await readerButton.evaluate(node=>node===document.activeElement),true);
      await page.keyboard.press('Tab');
      assert.equal(await attendantButton.evaluate(node=>node===document.activeElement),true);
      assert.equal(await attendantButton.evaluate(node=>getComputedStyle(node).outlineWidth),'3px');
      await page.keyboard.press('Enter');
      assert.equal(await attendantButton.evaluate(node=>node===document.activeElement),true);
    }
    assert.equal(await attendantButton.getAttribute('aria-pressed'),'true');
    assert.equal(await readerButton.getAttribute('aria-pressed'),'false');
    assert.equal(await attendantPanel.isVisible(),true);
    assert.equal(await readerPanel.isVisible(),false);
    assert.equal(await page.getByRole('status').innerText(),`已显示${attendant.name}视角。`);
    assert.equal(await page.locator('[data-common-scene]').innerText(),staticBody);
    assert.equal(requests.length,beforeSelectionRequests);
    const switchBox=await attendantPanel.boundingBox();
    const switchNeedScrollForSecond=Math.max(0,Math.round(switchBox.y+switchBox.height-height));
    await assertBodyIsolated(page);
    await shot(page,width+'x'+height+'-switch');
    await page.reload();
    assert.equal(await readerButton.getAttribute('aria-pressed'),'true');
    assert.equal(await attendantPanel.isVisible(),false);
    await attendantButton.click();
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
    assert.equal(await readerButton.getAttribute('aria-pressed'),'true');
    assert.equal(await page.getByRole('status').innerText(),'');
    await assertBodyIsolated(page);
    assert.ok(requests.every(url=>new URL(url).origin===site.origin));
    assert.deepEqual(errors,[]);
    print({width,height,touch,nativeKeyboardTested:!touch,staticNoScript:true,sameScenarioAndPerspectiveCopy:true,
      initiallyVisibleStatic:2,initiallyVisibleSwitch:1,staticNeedScrollForBoth,switchNeedScrollForSecond,
      selectionStateAndFocus:true,reloadReset:true,emulatedPagehideReset:true,noPageErrors:true,noStoredOrOffOriginData:true});
    await page.close();
  }
  const fallback = await browser.newPage({
    viewport:{width:320,height:600},isMobile:true,hasTouch:true,javaScriptEnabled:false,
  });
  await fallback.goto(site.origin+'/switch/');
  assert.equal(await fallback.locator('[data-perspective]:visible').count(),2);
  assert.equal(await fallback.locator('[data-select-perspective]:visible').count(),0);
  await assertBodyIsolated(fallback);
  await fallback.close();
  print({kind:'javascript-disabled-switch-fallback',viewport:'320x600',bothPromptsRemainVisible:true});
} finally {
  await browser.close();
  await site.close();
}
