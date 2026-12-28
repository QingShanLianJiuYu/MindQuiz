import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [repo, target, ...extra] = process.argv.slice(2);
assert.ok(repo && target && !extra.length, 'node overlap.mjs <project source> <v32 artifact>');
assert.ok(process.env.QA_BROWSER_DIR);
const { startContentInspector } = await import(pathToFileURL(resolve(repo,'scripts/serve-content-inspector.mjs')));
const { chromium, webkit } = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const useWebkit = process.env.MQ_INTERNAL_WEBKIT === '1';
const engine = useWebkit ? webkit : chromium;
const executablePath = useWebkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const say = x => console.log(JSON.stringify(x));
const hero = '雨后书桌';
const summary = '虚构的周末计划，留作工作台进度回读。';
const guarded = p => p.evaluate(() => !window.dispatchEvent(new Event('beforeunload', {cancelable:true})));
const box = (p,id) => p.locator('#'+id).evaluate(el => {
  const r = el.getBoundingClientRect();
  return [r.x,r.y,r.right,r.bottom].map(v=>Math.round(v*10)/10);
});
function point(a,b) {
  const [l,t,r,s] = [Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
  if (r-l < 8 || s-t < 8) return null;
  return [Math.round((l+r)/2),Math.round((t+s)/2)];
}
async function run(browser,site,viewport,id,mode='measure',xy) {
  const acceptDownloads = !['denied','control'].includes(mode);
  const control = mode === 'control';
  const capture = async (name,p) => { if (control || mode === 'denied') await p.screenshot({path:'pair-'+mode+'-'+name+'.png'}); };
  const hasTouch = mode === 'touch';
  const context=await browser.newContext({viewport,acceptDownloads,hasTouch,reducedMotion:'reduce'});
  try {
    const p = await context.newPage();
    p.setDefaultTimeout(45000);
    const errors=[],prompts=[],downloads=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('dialog',async d=>{prompts.push(d.message()); await d.dismiss();});
    p.on('download',d=>downloads.push(d));
    await p.goto(site.origin+'/content-workbench/');
    await p.locator('main.desk').waitFor();
    await p.locator('#new-id').fill(id);
    await p.locator('#blank').click();
    await p.locator('[data-path=name]').fill(hero);
    await p.locator('[data-path=summary]').fill(summary);
    await p.locator('#validate').click();
    await p.locator('#feedback.error button').first().waitFor();
    await p.evaluate(async()=>{
      await document.fonts.ready;
      document.querySelector('#save-progress').scrollIntoView({block:'center',behavior:'instant'});
      window.authorClicks=[];
      document.addEventListener('click',e=>{
        if(e.isTrusted) window.authorClicks.push([e.target.id,e.clientX,e.clientY,e.detail,Math.round(e.timeStamp)]);
      },true);
    });
    const a = await box(p,'save-progress');
    const [x,y] = xy || point(a,a);
    const dest = () => p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[x,y]);
    assert.equal(await dest(),'save-progress');
    assert.equal(await guarded(p),true);
    const act = async n => {
      if(hasTouch) return p.touchscreen.tap(x,y);
      if(n===1) return p.mouse.click(x,y);
      await p.mouse.down({clickCount:2});
      await p.mouse.up({clickCount:2});
    };
    if(control) await capture('a-before',p);
    await act(1);
    if(!control && xy) {
      await new Promise(resolve=>setTimeout(resolve,90));
      await act(2);
      await p.locator('#editor:not([inert])').waitFor();
    } else await p.locator('#editor:not([inert]) #confirm-download').waitFor();
    if(!xy) await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))));
    const b = (control || !xy) ? await box(p,'confirm-download') : null;
    const overlap = b ? point(a,b) : xy;
    const row={mode,viewport,id,save:a,confirm:b,overlap};
    if(!xy){say(row);return overlap;}
    if(control) {
      assert.equal(await dest(),'confirm-download');
      assert.equal(await guarded(p),true);
    }
    const clicks=await p.evaluate(()=>window.authorClicks);
    const elapsed=clicks[1]?.[4]-clicks[0]?.[4];
    const status=await p.locator('#status').innerText();
    const afterGuard=await guarded(p);
    await capture('b-result',p);
    const current={name:await p.locator('[data-path=name]').inputValue(),summary:await p.locator('[data-path=summary]').inputValue()};
    await p.locator('#new-id').fill('another-fiction');
    await p.locator('#blank').click();
    await p.locator('#editor:not([inert])').waitFor();
    const switched=(await p.locator('#status').innerText()).includes('another-fiction');
    const next={name:await p.locator('[data-path=name]').inputValue(),summary:await p.locator('[data-path=summary]').inputValue()};
    const kept=next.summary===summary && next.name===hero;
    const history=await p.locator('#history option').allTextContents();
    await p.locator('#title').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    await capture('c-switch',p);
    assert.equal(downloads.length,1);
    if(acceptDownloads) {
      const file=JSON.parse(await readFile(await downloads[0].path()));
      assert.equal(file.draft.summary,summary);
      assert.equal(file.draft.name,hero);
    }
    let readBlocked=false;
    if(!acceptDownloads){
      try { await downloads[0].path(); }
      catch(e){ readBlocked=/acceptDownloads|cancel/i.test(e.message); }
    }
    const outcome={...row,clicks,elapsed,status,afterGuard,switched,kept,prompts,current,next,history,readBlocked,
      downloadPolicy:acceptDownloads?'read-test-file':'denied-by-playwright-context',
      downloadedFileRead:acceptDownloads,errors};
    say(outcome);
    assert.deepEqual(errors,[]);
    assert.equal(clicks.length,control?1:2);
    assert.equal(clicks[0]?.[0],'save-progress');
    if(!control) assert.equal(clicks[1]?.[0],'confirm-download');
    else {
      assert.equal(afterGuard,true);
      assert.equal(switched,false);
      assert.equal(kept,true);
      assert.equal(prompts.length,1);
    }
    return outcome;
  } finally {await context.close();}
}
const site=await startContentInspector({profile:'v32',directory:resolve(target)});
let browser;
try {
  browser=globalThis.singleChromium??await engine.launch({executablePath});
  say({engine:engine.name(),version:browser.version()});
  let hit;
  for (const [width,height] of [[320,568]]) {
    const viewport={width,height};
    for(const id of ['desk']) {
      const xy=await run(browser,site,viewport,id);
      if(xy){hit=[viewport,id,xy];break;}
    }
    if(hit) break;
  }
  if(hit) {
    const [v,id,xy]=hit;
    for(const mode of ['denied','control','touch','mouse']) {
      try { await run(browser,site,v,id,mode,xy); }
      catch (error) { console.error(mode,error); process.exitCode=1; }
    }
  } else say({overlap:false,scope:'only the measured layout combinations'});
} finally {if(!globalThis.singleChromium) await browser?.close();await site.close();}
