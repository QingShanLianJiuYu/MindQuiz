import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root, engine, ...extra] = process.argv.slice(2);
assert.ok(root && ['chromium','webkit'].includes(engine) && !extra.length,
  'Usage: node check.mjs <directory with source/ and a/> <chromium|webkit>');
const req = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const directory = resolve(root,'a');
const { startCandidateArtifact } = await import(pathToFileURL(resolve(root,'source/scripts/serve-candidate-artifact.mjs')));
const site = await startCandidateArtifact({ root: directory });
const key = 'mindquiz.p02-r01.history';
const digest = bytes => bytes === null ? null : createHash('sha256').update(bytes).digest('hex');
const log = row => console.log(JSON.stringify(row));
let browser;
try {
  assert.equal(new URL(site.origin).hostname, '127.0.0.1');
  const { getCandidateTest } = await import(pathToFileURL(resolve(directory,'js/productContent.js')));
  function example(id, direction, second) {
    const test = getCandidateTest(id);
    return {
      testId:id, testName:test.name, version:test.versions,
      winners:[{ key:direction, name:test.results[direction].name }],
      completedAt:'2026-12-01T12:00:0'+second+'.000Z'
    };
  }
  const fox = example('spirit-animal','fox',1);
  const dolphin = example('spirit-animal','dolphin',2);
  const direct = example('communication-style','direct',3);
  const initial = JSON.stringify([fox]);
  const scenarios = [
    ['clean',initial,0],
    ['append',JSON.stringify([fox,direct]),0],
    ['replace',JSON.stringify([dolphin]),0],
    ['broken-json',JSON.stringify([fox,direct]).slice(0,-6),0],
    ['mixed-invalid',JSON.stringify([fox,{testId:direct.testId,version:direct.version}]),0],
    ['read-once',initial,1],
    ['read-denied',initial,-1],
  ];
  browser = await req('playwright')[engine].launch();
  log({engine,version:browser.version(),playwright:req('playwright/package.json').version,node:process.version,
    scope:'a',manifest:digest(await readFile(resolve(directory,'artifact-manifest.json'))),initial:digest(initial)});
  let failed = 0;
  for (const [scenario, raw, denials] of scenarios) {
    const page = await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(8000);
    const problems = [];
    page.on('pageerror',e=>problems.push(e.name));
    page.on('dialog',async dialog=>{problems.push(dialog.type());await dialog.dismiss()});
    page.on('download',()=>problems.push('download'));
    try {
      await page.route('**/*',route=>{
        const r = route.request();
        if (new URL(r.url()).origin===site.origin && r.method()==='GET') return route.continue();
        problems.push('external-or-write');
        return route.abort();
      });
      await page.addInitScript(({origin,key,initial})=>{
        if (location.origin!==origin || window!==window.top) return;
        const get=Storage.prototype.getItem, set=Storage.prototype.setItem;
        set.call(localStorage,key,initial);
        set.call(localStorage,'qa-other','unrelated');
        set.call(sessionStorage,'qa-other','tab');
        let faults = 0;
        const stats = {events:0,attempts:0,denials:0,writes:[],order:[]};
        addEventListener('storage',()=>stats.events++);
        Storage.prototype.getItem = function(name) {
          if (this===localStorage && name===key) {
            stats.attempts++;
            if (faults!==0) {
              if (faults>0) faults--;
              stats.denials++;
              stats.order.push('deny');
              throw new DOMException('Synthetic read refusal','SecurityError');
            }
            stats.order.push('read');
          }
          return get.call(this,name);
        };
        for (const method of ['setItem','removeItem','clear']) {
          const fn=Storage.prototype[method];
          Storage.prototype[method]=function(...args) {
            stats.writes.push(this===localStorage && args[0]===key ? method : 'other:'+method);
            stats.order.push(method);
            return fn.apply(this,args);
          };
        }
        // Replace the local bytes in this document. Browsers do not dispatch
        // a storage event to the writing document. The app's DOM stays stale.
        window.qaArm = (raw,count)=>{
          if (get.call(localStorage,key)!==initial || stats.writes.length) throw new Error('unexpected initial data');
          stats.attempts=0;
          stats.order.length=0;
          if (raw!==initial) set.call(localStorage,key,raw);
          faults=count;
          return get.call(localStorage,key);
        };
        // Read back through the original getter, even during simulated denial.
        window.qaInspect = ()=>({
          ...stats,raw:get.call(localStorage,key),local:localStorage.length,session:sessionStorage.length,
          sentinels:get.call(localStorage,'qa-other')==='unrelated' && get.call(sessionStorage,'qa-other')==='tab'
        });
      },{origin:site.origin,key,initial});
      await page.goto(site.origin+'/candidate/');
      const list = page.locator('#history-container');
      const rows = list.locator('[data-action="candidate-history"]');
      const clear = list.locator('[data-action="candidate-clear-history"]');
      await clear.waitFor();
      const expected = [fox.testName+' · '+fox.winners[0].name];
      assert.deepEqual(await rows.allInnerTexts(),expected);
      assert.equal(await page.evaluate(([raw,count])=>window.qaArm(raw,count),[raw,denials]),raw);
      assert.deepEqual(await rows.allInnerTexts(),expected,'History changed before the click');
      assert.equal(await clear.isEnabled(),true);
      await clear.click();
      await page.waitForFunction(()=>{
        const button = document.querySelector('[data-action="candidate-clear-history"]');
        const status = document.querySelector('#history-container [role="status"]');
        return !button || (!button.disabled && !!status?.innerText.trim());
      },null,{timeout:3000}).catch(()=>{});
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      const {raw:after,...stats}=await page.evaluate(()=>window.qaInspect());
      const status = (await list.locator('[role="status"]').allInnerTexts()).join('');
      const afterLabels = await rows.allInnerTexts();
      const unchanged = raw===after;
      const clean = scenario==='clean';
      const protectedState = clean
        ? after===null && stats.writes.join(',')==='removeItem' && !afterLabels.length && status.includes('已清除')
        : unchanged && !stats.writes.length && !status.includes('已清除');
      const faultsSeen = !denials || stats.denials>0;
      const passed = protectedState && faultsSeen && !stats.events && stats.sentinels &&
        stats.session===1 && stats.local===(clean?1:2) && !problems.length;
      log({scenario,before:digest(raw),after:digest(after),unchanged,afterLabels,status,...stats,problems,passed});
      if (!passed) failed++;
    }catch(e){
      failed++;
      log({scenario,passed:false,error:e.message.slice(0,250),line:e.stack.match(/check\.mjs:(\d+)/)?.[1]});
    }finally{
      await page.close();
    }
  }
  log({scenarios:scenarios.length,failed});
  if (failed) process.exitCode=1;
}finally{
  await browser?.close();
  await site.close();
}
