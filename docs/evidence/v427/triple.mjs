import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source, ...extra] = process.argv.slice(2);
assert.ok(artifact && !extra.length, 'Usage: node tests/ci/product-history-remove-browser.mjs <artifact> [source]');
const root = resolve(artifact);
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const manifest = await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json'));
const scripts = source ? pathToFileURL(resolve(source, 'scripts') + '/') : new URL('../../scripts/', import.meta.url);
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = internal
  ? await (await import(new URL('serve-internal-candidate.mjs', scripts))).startInternalCandidate(root, { profile: 'v32' })
  : await (await import(new URL('serve-candidate-artifact.mjs', scripts))).startCandidateArtifact({ root });

const url = site.origin + '/candidate/#history-section';
const historyKey = 'mindquiz.p02-r01.history';
function summary(testId, testName, key, name) {
  return {
    testId, testName, winners: [{ key, name }],
    version: {
      content: testId + '-p02-r01-content-v1', scoring: 'p02-r01-weighted-highest-ties-v1',
      report: testId + '-p02-r02-report-v2',
    },
    completedAt: '2026-12-01T09:00:00.000Z',
  };
}
const direct = summary('communication-style', '你的沟通风格是什么？', 'direct', '先讲重点');
const fox = summary('spirit-animal', '你的灵魂动物是什么？', 'fox', '狐狸');
const initial = JSON.stringify([direct, fox], null, 2);
const keep = {
  'mindquiz.p02-r01.draft.spirit-animal': JSON.stringify({
    contentVersion: fox.version.content, scoringVersion: fox.version.scoring,
    questionId: 'A-02', choices: { 'A-01': 'A-01-B' }, expiresAt: Date.now() + 3600000,
  }),
  'unrelated.setting': 'keep this value',
};

const out=process.env.SHOTS, fixed=process.env.PROTECTED==='1';
const browser=await engine.launch({executablePath});
try {
  const localStorage=Object.entries({...keep,[historyKey]:initial}).map(([name,value])=>({name,value}));
  console.log(JSON.stringify({version:browser.version(),engine:engine.name(),digest:createHash('sha256').update(manifest).digest('hex')}));
  for(const [selector,size,x,y] of [['clear-history',100,131,762],['remove-one',200,293,753]]) for(const device of ['touch']) {
    const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce',hasTouch:true,storageState:{cookies:[],origins:[{origin:site.origin,localStorage}]}});
    const id=selector+'-'+device;
    await page.goto(url);
    const button=page.locator('[data-action="candidate-'+selector+'"]').first();
    await button.waitFor();await page.evaluate(()=>document.fonts.ready);
    await page.evaluate(size=>{
      document.documentElement.style.fontSize=size+'%';
      window.events=[];
      for (const type of ['pointerdown','click']) document.addEventListener(type,e=>events.push([type,e.target.closest('button')?.dataset.action,e.isTrusted,e.detail,e.pointerType,Math.round(e.timeStamp)]),true);
    },size);
    await button.evaluate(el=>{el.scrollIntoView({block:'end',behavior:'instant'});scrollBy({top:22,behavior:'instant'})});
    const before=await page.evaluate(([x,y])=>document.elementFromPoint(x,y).closest('button')?.dataset.action,[x,y]);
    assert.equal(before,'candidate-'+selector);
    if(device==='mouse')await page.screenshot({path:resolve(out,id+'-before.png')});
    if(device==='mouse')await page.mouse.dblclick(x,y,{delay:30});
    else {await page.touchscreen.tap(x,y);await page.waitForTimeout(205);await page.touchscreen.tap(x,y);await page.waitForTimeout(230);await page.touchscreen.tap(x,y)}
    await page.waitForTimeout(650);
    const result=await page.evaluate(([historyKey,initial,keep])=>({
      events,focus:document.activeElement?.dataset.action,unchanged:localStorage.getItem(historyKey)===initial,
      count:JSON.parse(localStorage.getItem(historyKey)||'[]').length,unrelated:Object.entries(keep).every(([k,v])=>localStorage.getItem(k)===v),
      confirm:!!document.querySelector('[data-action="candidate-remove-confirm"]'),
    }),[historyKey,initial,keep]);
    await page.screenshot({path:resolve(out,id+'-result.png')});
    console.log(JSON.stringify({id,size,x,y,...result}));
    assert.ok(result.unrelated);
    if(fixed){
      assert.ok(result.unchanged&&result.confirm);
      assert.equal(result.focus,'candidate-remove-cancel');
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),historyKey),initial);
      await button.press('Enter');
      await page.locator('[data-action="candidate-remove-confirm"]').press('Enter');
      await page.waitForFunction(([k,count])=>JSON.parse(localStorage.getItem(k)||'[]').length===count,[historyKey,selector==='clear-history'?0:1]);
    }
    await page.close();
  }
}finally {await browser.close();await site.close();}
