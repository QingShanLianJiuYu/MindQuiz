// Foreground RC15 process, fresh isolated Chromium context and synthetic answers only.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const [url,dir,out,engine,profiles]=process.argv.slice(2);
assert.match(url,/^http:\/\/127\.0\.0\.1:\d+\/candidate\/$/);
const digest=x=>createHash('sha256').update(x).digest('hex');
const json=async f=>JSON.parse(await readFile(f));
const log=row=>console.log(JSON.stringify(row));
const receipt=await json(join(dir,'receipt.json'));
const pinned=await json(profiles);
assert.equal(receipt.source.commit,pinned.commit);
assert.equal(receipt.source.checkoutDirty,false);
assert.ok(['five','v32'].includes(receipt.profile));
const fixed=pinned.profiles.find(p=>p.name===receipt.profile);
const manifest=await readFile(join(dir,'artifact',receipt.manifestFile));
assert.equal(digest(manifest),fixed.manifest_sha256);
assert.equal(digest(manifest),receipt.manifestSha256);
assert.deepEqual(receipt.testIds,fixed.catalog);
const files=new Map(JSON.parse(manifest).files.map(row=>[row.path,row.sha256]));
await mkdir(out);
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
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

assert.equal(engine,'chromium');
const origin=new URL(url).origin;
const errors=[];
const localStorage=Object.entries({...keep,[historyKey]:initial}).map(([name,value])=>({name,value}));
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
try{
 let count=0,baseline;
 for(const [name,size] of [['clear-history',100],['remove-one',200]])for(const device of ['mouse','touch']) {
 const context=await browser.newContext({viewport:{width:375,height:812},hasTouch:true,locale:'zh-CN',reducedMotion:'reduce',
   storageState:{cookies:[],origins:[{origin,localStorage}]}});
 const page=await context.newPage();
 page.setDefaultTimeout(90000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{const u=new URL(r.url());if(u.origin!==origin||r.status()!==200)errors.push([u.pathname,r.status()]);});
 const paths=['js/candidate-entry.js','js/productStorage.js','js/productHistory.js','js/productTeamContent.js',
  'js/productContent.js','js/productView.js','js/productReportPresentation.js','js/quizModal.js','css/product-candidate.css'];
 const checks=paths.map(async path=>{
   const r=await page.waitForResponse(origin+'/'+path);
   assert.equal(r.status(),200);
   assert.equal(r.headers()['cache-control'],'no-store');
   const actual=digest(await r.body());
   assert.equal(actual,files.get(path),path);
   return [path,actual];
 });

 const [resources]=await Promise.all([Promise.all(checks),page.goto(url+'#history-section')]);
 const matched=Object.fromEntries(resources);
 if (!baseline) {
   baseline=matched;
   log({source:pinned.commit,profile:receipt.profile,digest:digest(manifest),engine,version:browser.version(),matched});
 } else assert.deepEqual(matched,baseline);
 const section=page.locator('#history-section');
 const action=n=>section.locator('[data-action="candidate-'+n+'"]');
 const button=action(name).first(),confirm=action('remove-confirm');
 const storage=()=>page.evaluate(()=>({...window.localStorage}));
 const initialState={...keep,[historyKey]:initial};
 await action('history').filter({hasText:'狐狸'}).waitFor();
 assert.equal(await action('history').count(),2);
 assert.deepEqual(await storage(),initialState);
    // Measure where the real prompt scrolls, then close it before using the mouse.
    const before = await button.evaluate(async (node, size) => {
      document.documentElement.style.fontSize = size + '%';
      await document.fonts.ready;
      node.scrollIntoView({ block: 'end', behavior: 'instant' });
      return node.getBoundingClientRect().toJSON();
    }, size);
    await button.press('Enter');
    const after = await confirm.evaluate(node => node.getBoundingClientRect().toJSON());
    await page.keyboard.press('Escape');
    const left = Math.max(before.left, after.left);
    const right = Math.min(before.right, after.right);
    assert.ok(right - left > 2, JSON.stringify({ name, before, after }));
    const x = Math.round((left + right) / 2);
    const y = Math.round(after.top + after.height / 2);
    await button.evaluate((node, y) => {
      const r = node.getBoundingClientRect();
      scrollBy({ top: r.top + r.height / 2 - y, behavior: 'instant' });
      window.removalClicks = [];
      document.addEventListener('click', function record(event) {
        if (event.isTrusted) window.removalClicks.push(event.target.closest('button')?.dataset.action);
        if (window.removalClicks.length === 2) document.removeEventListener('click', record, true);
      }, true);
    }, y);

    assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.dataset.action,[x,y]),'candidate-'+name);
    if(device==='mouse')await page.mouse.dblclick(x,y,{delay:30});
    else {await page.touchscreen.tap(x,y);await page.touchscreen.tap(x,y);}
    const clicks=await page.evaluate(()=>window.removalClicks);
    assert.deepEqual(clicks,['candidate-'+name,'candidate-remove-confirm']);
    assert.ok(await confirm.isVisible());
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'candidate-remove-cancel');
    assert.deepEqual(await storage(),initialState);
    const file=name+'-'+device+'.png';
    const bytes=await page.screenshot({path:join(out,file),animations:'disabled'});
    assert.deepEqual(await storage(),initialState);
    await page.keyboard.press('Enter');
    await confirm.waitFor({state:'hidden'});
    assert.deepEqual(await storage(),initialState);
    await button.press('Enter');
    if(device==='mouse')await confirm.press('Enter');
    else await confirm.click();
    await confirm.waitFor({state:'hidden'});
    assert.deepEqual(await storage(),name==='clear-history'?keep:{...keep,[historyKey]:JSON.stringify([fox])});
    log({name,device,size,x,y,clicks,file,sha256:digest(bytes),focusedCancel:true,enterCancelled:true,unchanged:true,
      deliberate:device==='mouse'?'Enter':'click',remaining:name==='clear-history'?0:1,draftIntact:true});
    count++;
    await context.close();
 }
 assert.equal(count,4);
 assert.deepEqual(errors,[]);
 log({result:'pass',cases:count,errors});
} finally {await browser.close();}
