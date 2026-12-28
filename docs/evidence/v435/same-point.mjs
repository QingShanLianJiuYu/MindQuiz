// Two real presses at one point after a jump. Node 22+, Playwright 1.56.1. Never read/write the OS clipboard.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, appendFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact,source,out,mode,only,...extra]=process.argv.slice(2);
assert(artifact && source && out && !extra.length && ['baseline','verify'].includes(mode),
  'node same-point.mjs FIVE SOURCE OUT baseline|verify [narrow-touch|large-touch|narrow-mouse|save-mouse|save-touch]');
const root=resolve(artifact),internal=existsSync(resolve(root,'internal-manifest.json'));
const sha=data=>createHash('sha256').update(data).digest('hex');
const manifest=sha(await readFile(resolve(root,internal?'internal-manifest.json':'artifact-manifest.json')));
const require=createRequire(process.env.QA_BROWSER_DIR?resolve(process.env.QA_BROWSER_DIR,'package.json'):import.meta.url);
const {chromium,webkit}=require('playwright'),engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium;
const executablePath=engine===webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE;
const scripts=pathToFileURL(resolve(source,'scripts')+'/');
const profiles=['narrow-touch','large-touch','narrow-mouse','save-mouse','save-touch'].filter(k=>!only||only===k);
assert(profiles.length);
const idea='愿意的话，自己决定给哪件日常小事换个没试过的做法。只改一项，随时可以停。';
function install() {
  const state=window.samePoint={events:[],writes:[],forbidden:[]};
  const mock={async writeText(text){state.writes.push(text);}};
  for(const n of ['read','readText','write']) Object.defineProperty(mock,n,{get(){state.forbidden.push(n);throw new Error(n);}});
  Object.defineProperty(navigator,'clipboard',{get:()=>mock});
  window.addEventListener('copy',e=>{e.preventDefault();state.forbidden.push('native copy');},true);
  // Capturing also records a trusted click that the product then prevents.
  for(const name of ['pointerdown','pointerup','pointercancel','click']) {
    window.addEventListener(name,e=>{
      if(!state.armed) return;
      const target=e.target.closest('[data-action]')?.dataset.action;
      state.events.push({e,target});
    },true);
  }
}
await mkdir(out);
const log=async (event,row)=>{
  const line=JSON.stringify({event,...row});
  await appendFile(resolve(out,'record.jsonl'),line+'\n');
  console.log(line);
};
const site=internal ? await (await import(new URL('serve-internal-candidate.mjs',scripts))).startInternalCandidate(root,{profile:'v32'})
  : await (await import(new URL('serve-candidate-artifact.mjs',scripts))).startCandidateArtifact({root});
const results=[];
let browser;
async function probe(kind) {
  const save=kind.startsWith('save'),touch=kind.endsWith('touch'),font=kind==='large-touch'?200:100;
  const code=save?'111122':'112213',expected=save?'CDBACA':'CDDCDC';
  const viewport=save?{width:1366,height:960}:{width:320,height:568};
  const page=await browser.newPage({viewport,locale:'zh-CN',hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'});
  page.setDefaultTimeout(45000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',async d=>{errors.push(d.type());await d.dismiss();});
  const modal=page.locator('#modal-content'),control=name=>modal.locator('[data-action="'+name+'"]');
  const jump=control('candidate-find-action'),line=modal.locator('[data-result-key=freedom] .mq-action-note > p');
  const intended=save?'candidate-save':'candidate-copy-action',target=control(intended);
  const shot=name=>page.screenshot({path:resolve(out,kind+'-'+name+'.png')});
  const state=()=>page.evaluate(()=>{
    const probe=window.samePoint,focus=document.activeElement;
    const history=localStorage.getItem('mindquiz.p02-r01.history');
    return {writes:probe.writes,forbidden:probe.forbidden,local:localStorage.length,session:sessionStorage.length,
      saved:history&&JSON.parse(history).map(r=>[r.testId,...r.winners.map(w=>w.key)]),
      focus:focus?.dataset.action??(focus?.matches('.mq-action-note > p')?'action-text':focus?.tagName),
      activeReport:!!document.querySelector('.mq-report-tools'),summary:document.querySelector('#mq-local-summary')?.textContent,
      notices:[...document.querySelectorAll('#modal-content [role=status]')].map(n=>n.textContent).filter(Boolean)};
  });
  const clean=s=>s.activeReport && !s.summary && !s.writes.length && !s.forbidden.length && !s.local && !s.session;
  const click=async p=>touch?page.touchscreen.tap(p.x,p.y):page.mouse.click(p.x,p.y);
  const hit=p=>page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.closest('[data-action]')?.dataset.action,p);
  try {
    await page.addInitScript(install);
    await page.goto(site.origin+'/candidate/tests/happiness-source');
    await control('start-test').press('Enter');
    for(const [i,n] of [...code].entries()) {
      const row=modal.locator('[data-option-index="'+(n-1)+'"]');
      await row.press('Enter');
      assert.equal(await row.getAttribute('data-option-id'),'H-0'+(i+1)+'-'+expected[i]);
      await control('next-question').press('Enter');
    }
    await jump.waitFor();
    assert.equal(await jump.getAttribute('data-winner-key'),'freedom');
    assert.equal(await line.innerText(),idea);
    await page.evaluate(async pct=>{document.documentElement.style.fontSize=pct+'%';await document.fonts.ready;},font);
    // Calibrate the post-jump position using a real keyboard jump. No coordinate is hard-coded.
    await jump.press('Enter');
    const single=await state();
    assert(clean(single)&&single.focus==='action-text');
    const destination=await target.boundingBox();
    await shot('single');
    // At 200% try ordinary bottom alignment first. Otherwise scroll only the real modal
    // to put the link over the measured copy or save point. Never move individual controls.
    await control('candidate-share').evaluate(el=>el.scrollIntoView({block:'end',behavior:'instant'}));
    const normal=await jump.boundingBox();
    const middle=(a,b,axis,size,limit)=>{
      const lo=Math.max(0,a[axis],b[axis]),hi=Math.min(limit,a[axis]+a[size],b[axis]+b[size]);
      return hi-lo>=8?Math.round((lo+hi)/2):null;
    };
    const aligned=middle(normal,destination,'y','height',viewport.height)!==null;
    if(!aligned) await jump.evaluate((b,y)=>{
      const r=b.getBoundingClientRect();
      document.querySelector('#modal-content').scrollTop+=r.top+r.height/2-y;
    },destination.y+destination.height/2);
    const before=await jump.boundingBox();
    const p={x:middle(before,destination,'x','width',viewport.width),y:middle(before,destination,'y','height',viewport.height)};
    await log('geometry',{kind,code,font,viewport,single,intended,normal,aligned,before,destination,p});
    await shot('before');
    if(p.x===null||p.y===null) {results.push({kind,status:'no-overlap'});return;}
    assert.equal(await hit(p),'candidate-find-action');
    await page.evaluate(()=>{window.samePoint.armed=true;});
    // No screenshot, script or intentional wait between down/up pairs.
    if(touch) {await click(p);await click(p);} else await page.mouse.dblclick(p.x,p.y);
    const events=await page.evaluate(()=>{
      window.samePoint.armed=false;
      return window.samePoint.events.map(({target,e})=>({target,type:e.type,ms:e.timeStamp,trusted:e.isTrusted,
        x:e.clientX,y:e.clientY,pointer:e.pointerType,id:e.pointerId,detail:e.detail,prevented:e.defaultPrevented}));
    });
    const clicks=events.filter(e=>e.type==='click'&&e.trusted),downs=events.filter(e=>e.type==='pointerdown'&&e.trusted);
    if(save) await page.waitForFunction(()=>!document.querySelector('[data-action=candidate-save]')?.disabled||
      !!document.querySelector('.mq-report-tools [role=status]'));
    const after=await state(),now=await hit(p);
    await shot('double');
    const dt=clicks.length===2?clicks[1].ms-clicks[0].ms:null;
    const distance=downs.length===2?Math.hypot(downs[1].x-downs[0].x,downs[1].y-downs[0].y):null;
    const matched=clicks.length===2 && clicks[0].target==='candidate-find-action' && clicks[1].target===intended && distance!==null && distance<=6;
    const status=!matched?'miss':dt>350?'outside-350ms':clean(after)?'protected':'activated';
    const row={kind,status,dt,distance,now,secondDetail:clicks[1]?.detail};
    results.push(row);
    await log('double',{...row,events,after,errors});
    assert.deepEqual(after.forbidden,[]);
    assert.deepEqual(errors,[]);
    if(!matched||dt>350) return;
    if(!clean(after)) {
      if(save) assert.deepEqual(after.saved,[['happiness-source','relational','freedom']]);
      else assert.deepEqual(after.writes,[idea]);
      return;
    }
    // A suppressed pointerdown must not leave Enter on a copy/save control.
    await page.keyboard.press('Enter');
    const enter=await state();
    await log('enter',{kind,enter});
    assert(clean(enter)&&enter.focus==='action-text');
    // Deliberate, distinct user press at the very same point.
    await page.waitForTimeout(600);
    assert.equal(await hit(p),intended);
    await click(p);
    if(save) await page.getByRole('button',{name:'已保存摘要',exact:true}).waitFor();
    else await modal.locator('.mq-action-note [role=status]').filter({hasText:'已复制'}).waitFor();
    const deliberate=await state();
    if(save) assert.deepEqual(deliberate.saved,[['happiness-source','relational','freedom']]);
    assert.deepEqual(deliberate.writes,save?[]:[idea]);
    assert.deepEqual(deliberate.forbidden,[]);
    assert.equal(deliberate.local,Number(save));
    await log('deliberate',{kind,deliberate});
    await shot('deliberate');
  } finally {await page.close();}
}
try {
  browser=await engine.launch({executablePath});
  await log('start',{manifest,mode,engine:engine.name(),version:browser.version(),internal,profiles});
  for(const kind of profiles) await probe(kind);
  await log('summary',{results});
  if(mode==='verify') assert(results.every(r=>r.status==='protected'),'See per-case hit, timing and side effects');
} finally {await browser?.close();await site.close();}
