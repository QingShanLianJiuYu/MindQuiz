import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const requireBrowser = createRequire(resolve(process.env.QA_BROWSER_DIR || '/workspace/scratch/mindquiz-dev/tools', 'package.json'));
const { webkit } = requireBrowser('playwright');
const sourceOverride = process.env.MQ_WEBKIT_SOURCE_DIR;
const sha = sourceOverride ? process.env.MQ_WEBKIT_SOURCE_SHA : 'c5fdc5a3a1dad511e5e3fdef5180641b196d1435';
assert.match(sha || '', /^[a-f0-9]{40}$/, 'A source override requires the corresponding full commit SHA');
const modulePath = sourceOverride ? pathToFileURL(resolve(sourceOverride, 'scripts/serve-product-candidate.mjs')) :
  new URL('./source/scripts/serve-product-candidate.mjs', import.meta.url);
const patchSha256 = process.env.MQ_WEBKIT_PATCH_SHA256;
if (patchSha256) {
  assert.match(patchSha256, /^[a-f0-9]{64}$/);
  const controller = await readFile(new URL('../js/productPairPlanController.js', modulePath));
  assert.equal(createHash('sha256').update(controller).digest('hex'), patchSha256);
}
const { startProductCandidate } = await import(modulePath);
const site = await startProductCandidate({enableMemory:true, enablePairPlan:true});
const browser = await webkit.launch({headless:true, executablePath:webkit.executablePath()});
const viewports = [{width:768,height:1024},{width:320,height:600}];
const log = data => console.log(JSON.stringify({source:sha, sourceMode:patchSha256 ? 'archived base + local controller overlay' : 'archive',
  controllerOverlaySha256:patchSha256, webkit:browser.version(), ...data}));
const button = (page, action) => page.locator(`[data-action="${action}"]`).first();
const phase = (page, mode, value) => page.locator(`main[data-${mode}-stage="${value}"]`).waitFor();
const input = page => page.locator('main[data-pair-research] input[data-action="pair-answer"]');

async function ready(page, url) {
  await page.addInitScript(() => {
    window.__touchEdgeEvents = [];
    const observe = (event, when) => {
      const target = event.target;
      const radio = target.closest('input[data-action="pair-answer"]') ||
        target.closest('.mq-pair-option')?.querySelector('input[data-action="pair-answer"]');
      const root = target.closest('main[data-pair-research],main[data-memory-research]');
      if (!root) return;
      window.__touchEdgeEvents.push({
        kind: event.type, when, t: event.timeStamp,
        trusted: event.isTrusted, prevented: event.defaultPrevented,
        detail: event.detail, x: event.clientX,y:event.clientY,
        pointerType: event.pointerType, key: event.key,
        target: target.tagName,
        action: target.closest('[data-action]')?.dataset.action,
        optionId: radio?.dataset.optionId,
        digit: target.closest('[data-digit]')?.dataset.digit,
        phase: root.dataset.pairStage || root.dataset.memoryStage,
      });
    };
    for (const eventName of ['touchstart','pointerdown','click','change','keydown']) {
      document.addEventListener(eventName,event => observe(event,'capture'),true);
    }
    document.addEventListener('click',event => observe(event,'bubble'));
  });
  await page.route('**/*', route => route.request().method()==='GET' &&
    new URL(route.request().url()).origin===site.origin ? route.continue() : route.abort());
  assert.equal((await page.goto(url)).status(),200);
}

const events = page => page.evaluate(() => window.__touchEdgeEvents);
const clearEvents = page => page.evaluate(() => { window.__touchEdgeEvents.length = 0; });
const receivesPoint = (page,p) => page.evaluate(({x,y}) => {
  const target=document.elementFromPoint(x,y);
  const option=target?.closest('.mq-pair-option');
  return {
    viewport:[innerWidth,innerHeight],scrollY, target:target?.tagName,
    action:target?.closest('[data-action]')?.dataset.action,
    option:option?.querySelector('input')?.dataset.optionId || null,
  };
}, p);
const optionRects = page => page.locator('main[data-pair-research] .mq-pair-option').evaluateAll(labels => labels.map(label => {
  const box = label.getBoundingClientRect();
  return { x:box.x,y:box.y,width:box.width,height:box.height,id:label.querySelector('input')?.dataset.optionId };
}));
const center = box => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
const checked = page => input(page).evaluateAll(inputs => inputs.filter(input => input.checked).map(input => input.dataset.optionId));
function overlapPoint(consent, options, viewport) {
  for (const option of options) {
    const left = Math.max(consent.x, option.x, 0);
    const right = Math.min(consent.x + consent.width, option.x + option.width, viewport.width);
    const top = Math.max(consent.y, option.y, 0);
    const bottom = Math.min(consent.y + consent.height, option.y + option.height, viewport.height);
    if (right - left >= 5 && bottom - top >= 5) return {...center({x:left,y:top,width:right-left,height:bottom-top}), geometricOption:option.id };
  }
  return null;
}

async function enterConsent(page) {
  await ready(page,site.pairPlanUrl);
  await phase(page,'pair','intro');
  await button(page,'pair-begin').tap();
  await phase(page,'pair','handoff');
  await button(page,'pair-take-device').tap();
  await phase(page,'pair','consent');
  const consent=button(page,'pair-consent');
  await consent.scrollIntoViewIfNeeded();
  return consent.boundingBox();
}

async function pairTrial(context, viewport, point, label) {
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const result = { viewport, item:'pair-double-consent', trial:label };
  try {
    result.consentBox=await enterConsent(page);
    result.point=point || center(result.consentBox);
    result.hitBefore=await receivesPoint(page,result.point);
    assert.equal(result.hitBefore.action,'pair-consent');
    await clearEvents(page);
    const start=performance.now();
    await page.touchscreen.tap(result.point.x,result.point.y);
    await phase(page,'pair','answer');
    result.hitBetween=await receivesPoint(page,result.point);
    result.checkedAfterFirst=await checked(page);
    await page.touchscreen.tap(result.point.x,result.point.y);
    result.elapsedHarnessMs=Math.round(performance.now()-start);
    result.checkedAfterSecond=await checked(page);
    result.optionBoxes=await optionRects(page);
    result.doubleTapEvents=await events(page);
    result.clicks=result.doubleTapEvents.filter(e=>e.kind==='click' && e.when==='capture' && e.trusted);
    result.changes=result.doubleTapEvents.filter(e=>e.kind==='change' && e.trusted);
    if (result.clicks.length > 1) result.clickDeltaMs=Math.round(result.clicks[1].t-result.clicks[0].t);
    assert.deepEqual(result.checkedAfterFirst,[]);
    assert.deepEqual(result.checkedAfterSecond,[]);
    assert.equal(result.changes.length,0);
    assert.equal(result.doubleTapEvents.filter(e=>e.kind==='touchstart' && e.trusted).length,2);
    assert.equal(result.clicks.length,2);
    const alternate = result.optionBoxes.find(option => option.id !== result.hitBetween.option &&
      center(option).y > 0 && center(option).y < viewport.height);
    assert.ok(alternate, 'a distinct visible control can be chosen immediately');
    const alternatePoint = center(alternate);
    assert.ok(Math.hypot(alternatePoint.x - result.point.x, alternatePoint.y - result.point.y) > 6);
    result.deliberatePoint = alternatePoint;
    result.deliberateHit = await receivesPoint(page,alternatePoint);
    assert.equal(result.deliberateHit.option, alternate.id);
    await page.touchscreen.tap(alternatePoint.x, alternatePoint.y);
    result.deliberateChecked=await checked(page);
    const allEvents = await events(page);
    result.deliberateChanges=allEvents.filter(event=>event.kind==='change' && event.trusted);
    const deliberateClick = allEvents.find(event => event.kind==='click' && event.when==='capture' && event.trusted &&
      event.optionId === alternate.id && event.detail > 0);
    result.deliberateElapsedMs=Math.round(deliberateClick.t-result.clicks[1].t);
    assert.ok(result.deliberateElapsedMs < 400, 'distinct option was not tried during the rapid-tap window');
    assert.deepEqual(result.deliberateChecked,[alternate.id]);
    assert.equal(result.deliberateChanges.length,1);
    log({...result,result:'pass'});
  } catch (error) {
    log({...result,result:'fail',error:error.message,events:await events(page).catch(()=>[])});
    failures++;
  } finally { await page.close(); }
  return result;
}

async function delayedPairClick(context, viewport) {
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const result = {viewport,item:'pair-deliberate-same-location-after-delay'};
  try {
    const consent = await enterConsent(page);
    result.point=center(consent);
    await clearEvents(page);
    await page.touchscreen.tap(result.point.x,result.point.y);
    await phase(page,'pair','answer');
    result.hit=await receivesPoint(page,result.point);
    assert.ok(result.hit.option, 'the source location must now land on a radio label');
    await page.touchscreen.tap(result.point.x,result.point.y);
    result.checkedAfterFast=await checked(page);
    assert.deepEqual(result.checkedAfterFast,[]);
    await delay(430);
    await page.touchscreen.tap(result.point.x,result.point.y);
    result.checkedAfterDelay=await checked(page);
    result.events=await events(page);
    result.clicks=result.events.filter(event=>event.kind==='click' && event.when==='capture' && event.trusted && event.detail>0);
    result.changes=result.events.filter(event=>event.kind==='change' && event.trusted);
    assert.equal(result.clicks.length,3);
    result.deliberateDelayMs=Math.round(result.clicks[2].t-result.clicks[1].t);
    assert.ok(result.deliberateDelayMs >= 400);
    assert.deepEqual(result.checkedAfterDelay,[result.hit.option]);
    assert.equal(result.changes.length,1);
    log({...result,result:'pass'});
  } catch (error) {
    log({...result,result:'fail',error:error.message,events:await events(page).catch(()=>[])});
    failures++;
  } finally {await page.close();}
}

async function keyboardPairClick(context, viewport) {
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const result={viewport,item:'pair-deliberate-keyboard-radio'};
  try {
    const consent=await enterConsent(page);
    const point=center(consent);
    await page.touchscreen.tap(point.x,point.y);
    await phase(page,'pair','answer');
    await clearEvents(page);
    let target;
    for (let i=0; i<16; ++i) {
      await page.keyboard.press('Tab');
      target = await page.evaluate(() => document.activeElement.matches('input[data-action="pair-answer"]') &&
        document.activeElement.dataset.optionId || null);
      if(target) break;
    }
    assert.ok(target,'Tab reaches the input');
    result.focusTarget=target;
    await page.keyboard.press('Space');
    result.checked=await checked(page);
    result.events=await events(page);
    const space=result.events.find(event => event.kind==='keydown' && event.key===' ' && event.trusted && event.optionId===target);
    result.changes=result.events.filter(event=>event.kind==='change' && event.trusted);
    assert.ok(space);
    assert.deepEqual(result.checked,[target]);
    assert.equal(result.changes.length,1);
    log({...result,result:'pass'});
  } catch (error) {
    log({...result,result:'fail',error:error.message,events:await events(page).catch(()=>[])});
    failures++;
  } finally {await page.close();}
}

async function memoryTrial(context, viewport) {
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const result={viewport,item:'memory-intentional-digit-repeat'};
  const positions=() => page.locator('[data-memory-positions] [data-memory-value]').allTextContents()
    .then(entries=>entries.join('').replaceAll('·',''));
  try {
    await ready(page,site.memoryUrl);
    await phase(page,'memory','intro');
    await button(page,'memory-begin').tap();
    await phase(page,'memory','study');
    await button(page,'memory-cover').tap();
    await phase(page,'memory','recall');
    const one=page.locator('[data-digit="1"]');
    await one.scrollIntoViewIfNeeded();
    result.point=center(await one.boundingBox());
    result.hit=await receivesPoint(page,result.point);
    await clearEvents(page);
    result.before=await positions();
    result.afterEach=[];
    for (let step=0;step<3;step++) {
      await page.touchscreen.tap(result.point.x,result.point.y);
      result.afterEach.push(await positions());
    }
    result.events=await events(page);
    result.clicks=result.events.filter(e=>e.kind==='click' && e.when==='capture' && e.trusted && e.digit==='1');
    assert.equal(result.before,'');
    assert.deepEqual(result.afterEach,['1','11','111']);
    assert.equal(result.events.filter(e=>e.kind==='touchstart' && e.trusted).length,3);
    assert.equal(result.clicks.length,3);
    await button(page,'memory-submit').tap();
    await phase(page,'memory','feedback');
    result.positionFlags=await page.locator('[data-memory-position-match]').evaluateAll(rows=>rows.map(row=>row.dataset.memoryPositionMatch));
    assert.deepEqual(result.positionFlags,['false','false','false']);
    log({...result,result:'pass'});
  } catch (error) {
    log({...result,result:'fail',error:error.message,events:await events(page).catch(()=>[])});
    failures++;
  } finally { await page.close(); }
}

let failures=0;
try {
  for (const viewport of viewports) {
    const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    try {
      const main=await pairTrial(context,viewport,null,'consent-center');
      const intersection=main.consentBox&&main.optionBoxes ? overlapPoint(main.consentBox,main.optionBoxes,viewport) : null;
      if (intersection && intersection.geometricOption !== main.hitBetween?.option) await pairTrial(context,viewport,intersection,'consent-radio-intersection');
      else log({viewport,item:'pair-overlap-coverage',centerHitOption:main.hitBetween?.option??null,availableIntersection:intersection});
      if (viewport.width === 768) await delayedPairClick(context,viewport);
      await keyboardPairClick(context,viewport);
      await memoryTrial(context,viewport);
    } finally { await context.close(); }
  }
  log({phase:'summary',failures});
  if (failures) process.exitCode=1;
} finally {
  await browser.close();
  await site.close();
}
