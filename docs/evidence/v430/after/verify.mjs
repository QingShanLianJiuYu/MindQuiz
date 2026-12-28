import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, appendFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const [repo, target, output, ...extra] = process.argv.slice(2);
assert.ok(repo && target && output && !extra.length, 'node verify.mjs <source> <v32> <fresh output folder>');
assert.ok(process.env.QA_BROWSER_DIR);
const { startContentInspector } = await import(pathToFileURL(resolve(repo,'scripts/serve-content-inspector.mjs')));
const { parseProgress, verifyVersions } = await import(pathToFileURL(resolve(repo,'scripts/content-workbench/contract.js')));
const qa = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const useWebkit = process.env.MQ_INTERNAL_WEBKIT === '1';
const engine = qa('playwright')[useWebkit ? 'webkit' : 'chromium'];
const executablePath = useWebkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const viewport = {width:320,height:568};
const hero = '雨后书桌';
const summary = '虚构的周末计划，留作工作台进度回读。';
const fixture = 'scripts/content-workbench/examples/resume-task.json';
const digest = raw => createHash('sha256').update(raw).digest('hex');
const files = ['editor.js','editor.css','index.html','contract.js'].map(x=>'scripts/content-workbench/'+x);
files.push('tests/ci/workbench-progress-browser.mjs',fixture);
const inputHashes = async () => Object.fromEntries(await Promise.all([...files,'v32/internal-manifest.json'].map(async key=>[
  key,digest(await readFile(key==='v32/internal-manifest.json'?resolve(target,'internal-manifest.json'):resolve(repo,key)))
])));
const source = await inputHashes();
await mkdir(output);
const out = f=>resolve(output,f);
async function record(row) {
  const line=JSON.stringify(row);
  console.log(line);
  await appendFile(out('checks.jsonl'),line+'\n');
}
const idle = p=>p.locator('#editor:not([inert])').waitFor();
const guarded = p => p.evaluate(() => !window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
const box = (p,id) => p.locator('#'+id).evaluate(el=>{
  const r=el.getBoundingClientRect();
  return [r.x,r.y,r.right,r.bottom].map(v=>Math.round(v*10)/10);
});
function point(a,b) {
  const [l,t,r,s]=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
  if (r-l<8 || s-t<8) return null;
  return [Math.round((l+r)/2),Math.round((t+s)/2)];
}
const observe = async (p,id) => p.evaluate(async id=>{
  await document.fonts.ready;
  document.getElementById(id).scrollIntoView({block:'center',behavior:'instant'});
  window.authorClicks=[];
  document.addEventListener('click',e=>{
    if(e.isTrusted) window.authorClicks.push([e.target.id,e.clientX,e.clientY,e.detail,Math.round(e.timeStamp)]);
  },true);
},id);
const state = p=>p.evaluate(()=>({
  name:document.querySelector('[data-path=name]').value,
  summary:document.querySelector('[data-path=summary]').value,
  focus:document.activeElement?.id,
  status:document.getElementById('status').innerText,
  history:document.getElementById('history').length,
  clicks:(window.authorClicks??[]).slice(),
  storage:[localStorage.length,sessionStorage.length],
}));
const image = (p,key)=>p.screenshot({path:out(key+'.png')});
const dest = (p,xy)=>p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,xy);
async function switchDraft(p) {
  await p.locator('#new-id').fill('another-fiction');
  await p.locator('#blank').click();
  await idle(p);
  return state(p);
}
async function enterAfterBlock(p,prior) {
  assert.equal(prior.focus,'title');
  await p.keyboard.press('Enter');
  await idle(p);
  const after=await state(p);
  assert.deepEqual(after,prior,'Enter on the returned heading must not activate another control');
  assert.equal(await guarded(p),true);
}
function sameDraft(s) {
  assert.match(s.status,/desk.*未完成稿 v1.*请检查下载/);
  assert.equal(s.name,hero);
  assert.equal(s.summary,summary);
  assert.equal(s.history,0);
  assert.deepEqual(s.storage,[0,0]);
}
async function switchConfirmed(p,prompts) {
  assert.equal(await guarded(p),false);
  const count=prompts.length;
  const next=await switchDraft(p);
  assert.equal(prompts.length,count);
  assert.match(next.status,/another-fiction.*仅在本页/);
  assert.equal(next.name,'');
  assert.equal(next.summary,'');
}
async function prepare(p) {
  await p.locator('#new-id').fill('desk');
  await p.locator('#blank').click();
  await p.locator('[data-path=name]').fill(hero);
  await p.locator('[data-path=summary]').fill(summary);
  await p.locator('#validate').click();
  await p.locator('#feedback.error button').first().waitFor();
  await observe(p,'save-progress');
}
async function progress(p,row,prompts,downloads,xy) {
  const {mode,acceptDownloads,hasTouch}=row;
  const count=mode==='control'||mode==='measure'?1:mode.includes('triple')?3:2;
  await prepare(p);
  const a=await box(p,'save-progress');
  const [x,y]=xy||point(a,a);
  row.save=a;
  row.point=[x,y];
  assert.equal(await dest(p,[x,y]),'save-progress');
  assert.equal(await guarded(p),true);
  if(mode==='control') await image(p,'control-before');
  // One real click or tap per step. Never ask mouse.click for clickCount=2.
  const act=async n=>{
    if(hasTouch) return p.touchscreen.tap(x,y);
    if(n===1 || mode==='triple-single') return p.mouse.click(x,y);
    await p.mouse.down({clickCount:n});
    await p.mouse.up({clickCount:n});
  };
  const dl=p.waitForEvent('download');
  for(let n=1;n<=count;n++){
    if(n>1) await delay(90);
    await act(n);
  }
  const item=await dl;
  await idle(p);
  if(!xy) await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))));
  const before=await state(p);
  row.clicks=before.clicks;
  row.intervals=before.clicks.slice(1).map((c,i)=>c[4]-before.clicks[i][4]);
  row.status=before.status;
  row.focus=before.focus;
  row.beforeUnloadCancelled=await guarded(p);
  assert.equal(before.clicks.length,count);
  assert.deepEqual(before.clicks.map(c=>c[0]),['save-progress',...Array(count-1).fill('confirm-download')]);
  assert.ok(before.clicks.every(c=>Math.abs(c[1]-x)<=1 && Math.abs(c[2]-y)<=1));
  if(mode==='triple-single') {
    assert.ok(before.clicks.every(c=>c[3]===1));
    assert.ok(row.intervals.every(t=>t<=500),'Unbatched clicks were too slow to check the 500ms branch');
  }
  assert.equal(row.beforeUnloadCancelled,true);
  sameDraft(before);
  assert.equal(await p.locator('#confirm-download').isVisible(),true);
  row.confirm=await box(p,'confirm-download');
  row.overlap=point(a,row.confirm);
  if(!xy) {
    assert.ok(row.overlap,'No natural overlap observed on this layout');
    return row.overlap;
  }
  assert.equal(await dest(p,[x,y]),'confirm-download');
  if(count>1) {
    await enterAfterBlock(p,before);
    row.enterKept=true;
  }
  if(mode==='denied'||mode==='control'||mode==='triple') await image(p,mode+'-request');
  assert.equal(downloads.length,1);
  if(acceptDownloads){
    const raw=await readFile(await item.path());
    const draft=await parseProgress(raw.toString('utf8'));
    const label=JSON.parse(raw).sha256.slice(0,10);
    assert.equal(draft.name,hero);
    assert.equal(draft.summary,summary);
    assert.equal(draft.revision,1);
    assert.equal(draft.id,'desk');
    assert.ok(before.status.includes(label));
    assert.equal(item.suggestedFilename(),'desk-v1-'+label+'.progress.json');
    row.file={name:item.suggestedFilename(),sha256:digest(raw),parsed:true};
  } else {
    await assert.rejects(item.path(),/acceptDownloads|cancel/i);
    row.blockedByContext=true;
  }
  const after=await switchDraft(p);
  assert.equal(prompts.length,1);
  assert.match(prompts[0],/未保存或核对/);
  sameDraft(after);
  assert.equal(await guarded(p),true);
  row.cancelledSwitch={keptName:after.name,keptSummary:after.summary,guard:true};
  if(mode==='denied'||mode==='control') {
    await p.locator('#title').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    await image(p,mode+'-retained');
  }
  if(acceptDownloads) {
    const receipt=p.locator('#confirm-download');
    if(hasTouch) await receipt.tap();
    else await receipt.click();
    const checked=await state(p);
    assert.match(checked.status,/未完成稿 v1.*文件已核对/);
    assert.equal(checked.name,hero);
    assert.equal(checked.summary,summary);
    assert.equal(checked.clicks.at(-1)[0],'confirm-download');
    assert.equal(await receipt.isVisible(),false);
    if(mode==='mouse') {
      await p.locator('#title').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
      await image(p,mode+'-confirmed');
    }
    await switchConfirmed(p,prompts);
    row.explicitConfirmation={status:checked.status,switched:true};
  }
  assert.equal(downloads.length,1);
}
async function snapshot(p,row,prompts,downloads) {
  const middle='本页第二版，保留给后面的同事。';
  const latest='第三版，留待复核。';
  await p.locator('#import-file').setInputFiles(resolve(repo,fixture));
  await idle(p);
  assert.equal(await guarded(p),false);
  const summaryField=p.locator('[data-path=summary]');
  await summaryField.fill(middle);
  await p.locator('#validate').click();
  await idle(p);
  await summaryField.fill(latest);
  const [v3]=await Promise.all([p.waitForEvent('download'),p.locator('#export').click()]);
  await idle(p);
  const third=JSON.parse(await readFile(await v3.path()));
  assert.equal(await verifyVersions(third),true);
  assert.equal(third.summary,latest);
  assert.equal(third.revision,3);
  await p.locator('#confirm-download').click();
  assert.match((await state(p)).status,/v3.*文件已核对.*快照 v2/);
  assert.equal(await guarded(p),true);
  await p.locator('#history').selectOption('1');
  await observe(p,'export-snapshot');
  const a=await box(p,'export-snapshot');
  const xy=point(a,a);
  row.point=xy;
  const [v2]=await Promise.all([p.waitForEvent('download'),p.mouse.click(...xy)]);
  await p.locator('#editor:not([inert]) #confirm-snapshot').waitFor();
  row.manualScrollAlignment=(await dest(p,xy))!=='confirm-snapshot';
  if(row.manualScrollAlignment) {
    await p.locator('#confirm-snapshot').evaluate((el,[,y])=>{
      const r=el.getBoundingClientRect();
      window.scrollBy({top:r.top+r.height/2-y,behavior:'instant'});
    },xy);
  }
  assert.equal(await dest(p,xy),'confirm-snapshot');
  await p.mouse.down({clickCount:2});
  await p.mouse.up({clickCount:2});
  const before=await state(p);
  row.clicks=before.clicks;
  row.status=before.status;
  assert.deepEqual(before.clicks.map(c=>c[0]),['export-snapshot','confirm-snapshot']);
  assert.equal(before.summary,latest);
  assert.equal(before.history,3);
  assert.match(before.status,/v3.*文件已核对.*快照 v2/);
  await enterAfterBlock(p,before);
  row.enterKept=true;
  const file=await readFile(await v2.path());
  const second=JSON.parse(file);
  assert.equal(await verifyVersions(second),true);
  assert.equal(second.revision,2);
  assert.equal(second.summary,middle);
  const after=await switchDraft(p);
  assert.equal(after.summary,latest);
  assert.equal(after.history,3);
  assert.equal(prompts.length,1);
  assert.match(prompts[0],/快照 v2/);
  await p.locator('#confirm-snapshot').click();
  const checked=await state(p);
  assert.equal(checked.summary,latest);
  assert.doesNotMatch(checked.status,/待导出/);
  await switchConfirmed(p,prompts);
  row.file={name:v2.suggestedFilename(),sha256:digest(file),parsed:true};
  row.explicitConfirmation={status:checked.status,switched:true};
  assert.equal(downloads.length,2);
}
async function run(browser,site,mode,xy) {
  const acceptDownloads=['touch','mouse','snapshot'].includes(mode);
  const hasTouch=mode==='touch';
  const context=await browser.newContext({viewport,acceptDownloads,hasTouch,reducedMotion:'reduce'});
  const prompts=[],errors=[],downloads=[];
  const row={mode,acceptDownloads,hasTouch,prompts,errors};
  try {
    const p=await context.newPage();
    p.setDefaultTimeout(60000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('dialog',async d=>{ prompts.push(d.message()); await d.dismiss(); });
    p.on('download',d=>downloads.push(d));
    await p.goto(site.origin+'/content-workbench/');
    await p.locator('main.desk').waitFor();
    const hit=mode==='snapshot'?await snapshot(p,row,prompts,downloads):await progress(p,row,prompts,downloads,xy);
    assert.deepEqual(errors,[]);
    row.downloadCount=downloads.length;
    await record({...row,passed:true});
    return hit;
  } catch(error) {
    await record({...row,passed:false,problem:error.message});
    console.error(mode,error);
    process.exitCode=1;
  } finally { await context.close(); }
}
const site=await startContentInspector({profile:'v32',directory:resolve(target)});
let browser;
try {
  browser=await engine.launch({executablePath});
  await record({engine:engine.name(),version:browser.version(),node:process.version,playwright:qa('playwright/package.json').version,viewport,source});
  const xy=await run(browser,site,'measure');
  if(xy) for(const mode of ['denied','control','touch','mouse','triple','triple-single']) await run(browser,site,mode,xy);
  await run(browser,site,'snapshot');
  assert.deepEqual(await inputHashes(),source);
  await record({sourcesUnchanged:true,allPassed:!process.exitCode});
} finally {
  await browser?.close();
  await site.close();
}
