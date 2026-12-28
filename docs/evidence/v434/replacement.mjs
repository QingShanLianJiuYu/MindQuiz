// Two real same-origin pages, in a fresh context per input. No injected events or storage writes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, appendFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact,source,out,mode='baseline',...extra]=process.argv.slice(2);
assert(artifact&&source&&out&&!extra.length&&['baseline','verify'].includes(mode));
const root=resolve(artifact);
const hash=data=>createHash('sha256').update(data).digest('hex');
const meta=await readFile(resolve(root,'artifact-manifest.json'));
const manifest=hash(meta);
if(mode==='baseline') assert.equal(manifest,'e14d3668d5f508732a19b1b6b46efee06e0d454603ac841b611223b4f21b5af5');
for(const f of JSON.parse(meta).files) assert.equal(hash(await readFile(resolve(root,f.path))),f.sha256,f.path);
const require=createRequire(process.env.QA_BROWSER_DIR?resolve(process.env.QA_BROWSER_DIR,'package.json'):import.meta.url);
const engine=require('playwright').chromium;
const executablePath=process.env.MQ_CHROMIUM_EXECUTABLE;
const { startCandidateArtifact }=await import(pathToFileURL(resolve(source,'scripts/serve-candidate-artifact.mjs')));
await mkdir(out);
const log=async(event,payload)=>{
  const line=JSON.stringify({event,...payload});
  await appendFile(resolve(out,'record.jsonl'),line+'\n');
  console.log(line);
};
const site=await startCandidateArtifact({root});
const viewport={width:375,height:640},cases=[],errors=[];
const ids=['spirit-animal','communication-style'];
const keys=[...ids.map(id=>'mindquiz.p02-r01.draft.'+id),'mindquiz.p02-r01.history'];
const names=['你的灵魂动物是什么？','你的沟通风格是什么？'];
const choices=['A-01-C','C-01-A'];
const action=(p,k)=>p.locator('[data-action="'+k+'"]');
const read=p=>p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys);
const digest=rows=>rows.map(r=>r&&({bytes:Buffer.byteLength(r),sha256:hash(r)}));
let browser;
async function prepare(writer,i) {
  await writer.goto(site.url+'tests/'+ids[i]);
  await action(writer,'start-test').press('Enter');
  await writer.locator('[data-option-id="'+choices[i]+'"]').press('Enter');
  const consent=action(writer,'candidate-draft');
  assert.equal(await consent.isChecked(),false);
  await consent.focus();
}
async function save(writer,i) {
  const consent=action(writer,'candidate-draft');
  await consent.press('Space');
  await writer.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
  assert.equal(await consent.isChecked(),true);
  const raws=await read(writer);
  assert.deepEqual(Object.values(JSON.parse(raws[i]).choices),[choices[i]]);
  return raws;
}
// Save an unrelated summary so that history refresh recreates the lookup button.
// The first page never requests either of the two new records.
async function saveThirdTest(writer) {
  await writer.goto(site.url+'tests/happiness-source');
  await action(writer,'start-test').press('Enter');
  for(let i=0;i<6;i++) {
    await writer.locator('#modal-content [data-option-id]').first().press('Enter');
    await action(writer,'next-question').press('Enter');
  }
  await action(writer,'candidate-save').press('Enter');
  await writer.getByRole('button',{name:'已保存摘要',exact:true}).waitFor();
  const after=await read(writer);
  assert.deepEqual(JSON.parse(after[2]).map(r=>r.testId),['happiness-source']);
  return after;
}
async function trial(kind) {
  const context=await browser.newContext({viewport,reducedMotion:'reduce',serviceWorkers:'block'});
  context.setDefaultTimeout(12000);
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  const first=await context.newPage(),writer=await context.newPage();
  try {
    await prepare(writer,0);
    const original=await save(writer,0);
    assert.equal(original[1],null);
    await prepare(writer,1);
    await first.goto(site.url);
    await first.bringToFront();
    const toggle=first.locator('#mq-find-drafts');
    const note=first.locator('#mq-draft-message');
    const shot=suffix=>first.screenshot({path:resolve(out,kind+'-'+suffix+'.png')});
    const state=()=>toggle.evaluate(b=>{
      const r=b.getBoundingClientRect(),list=document.querySelector('#mq-draft-results');
      return {expanded:b.getAttribute('aria-expanded'),label:b.innerText,focused:b===document.activeElement,
        same:window.originalButton===b,originalConnected:window.originalButton.isConnected,hidden:list.hidden,names:[...list.querySelectorAll('button')].map(i=>i.innerText),
        note:document.querySelector('#mq-draft-message').innerText,x:r.x+r.width/2,y:r.y+r.height/2};
    });
    const trace=()=>first.evaluate(()=>window.events);
    await toggle.press('Enter');
    // Leave room for the list to collapse without clamping the page to its bottom.
    await first.mouse.move(290,350);
    await first.mouse.wheel(0,-150);
    await first.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await toggle.evaluate((b,k)=>{
      window.originalButton=b;
      window.events=[];
      const start=performance.now();
      function record(e) {
        const now=document.getElementById('mq-find-drafts');
        window.events.push({type:e.type,ms:Math.round(performance.now()-start),trusted:e.isTrusted,
          pageFocused:document.hasFocus(),visible:document.visibilityState,key:e.type==='storage'?(e.key===k[1]?'communication-style':'history'):e.key,
          same:now===b,originalConnected:b.isConnected,
          detail:e.detail,repeat:e.repeat,pointerType:e.pointerType,pointerId:e.pointerId,prevented:e.defaultPrevented,
          target:e.target?.id,expanded:now?.getAttribute('aria-expanded'),focused:now===document.activeElement});
      }
      for(const type of ['keydown','keyup','pointerdown','pointercancel','pointerup','click']) {
        window.addEventListener(type,e=>{if(e.target?.id==='mq-find-drafts') record(e);});
      }
      window.addEventListener('storage',e=>{if(k.includes(e.key)&&e.storageArea===localStorage)record(e);});
      window.addEventListener('focus',record);
      window.addEventListener('blur',record);
      document.addEventListener('visibilitychange',record);
    },keys);
    const opened=await state();
    await log('opened',{kind,opened,original:digest(original)});
    assert.deepEqual(opened.names,[names[0]]);
    assert(opened.focused&&opened.expanded==='true'&&!opened.hidden);
    assert.deepEqual(await read(first),original);
    await shot('opened');
    const point=[opened.x,opened.y];
    const hit=()=>first.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,point);
    assert.equal(await hit(),'mq-find-drafts');
    await first.keyboard.down('Space');
    const held=await state();
    assert.equal(held.expanded,'true');
    const draftUpdate=await save(writer,1);
    assert.equal(draftUpdate[2],null);
    assert.equal(draftUpdate[0],original[0]);
    await note.filter({hasText:'请重新查找'}).waitFor();
    const revoked=await state();
    await shot('revoked');
    await log('revoked',{kind,held,revoked,updated:digest(draftUpdate),hit:await hit(),events:await trace()});
    assert(revoked.hidden&&revoked.expanded==='false');
    assert.deepEqual(revoked.names,[]);
    assert.equal(await hit(),'mq-find-drafts');
    const updated=await saveThirdTest(writer);
    assert.deepEqual(updated.slice(0,2),draftUpdate.slice(0,2));
    await first.locator('[data-action="candidate-history"][data-record-id="happiness-source"]').waitFor();
    const rebuilt=await state();
    await shot('rebuilt');
    await log('rebuilt',{kind,rebuilt,updated:digest(updated),events:await trace()});
    assert(rebuilt.focused && !rebuilt.same && !rebuilt.originalConnected && rebuilt.expanded==='false' && rebuilt.hidden);
    if(kind==='repeat') await first.keyboard.down('Space');
    const beforeUp=await state();
    await first.keyboard.up('Space');
    const released=await state();
    await shot('released');
    const events=await trace();
    const disclosed=released.expanded==='true' && !released.hidden && released.names.includes(names[1]);
    await log('released',{kind,beforeUp,released,events,disclosed});
    const down=events.findIndex(e=>e.trusted&&e.type==='keydown');
    const store=events.findIndex(e=>e.trusted&&e.type==='storage');
    const up=events.findIndex(e=>e.trusted&&e.type==='keyup');
    assert(down>=0&&store>down&&up>store);
    assert(!events.some(e=>e.type==='blur'||e.type==='visibilitychange'));
    const replaced=events.findIndex(e=>e.type==='storage'&&e.key==='history'&&e.trusted&&!e.same);
    assert(replaced>store&&up>replaced);
    assert.equal(events.filter(e=>e.type==='keydown'&&e.repeat&&e.trusted&&!e.same).length,Number(kind==='repeat'));
    assert.equal(events.filter(e=>e.type==='keydown'&&!e.repeat).length,1);
    for(const p of [first,writer]) assert.deepEqual(await read(p),updated);
    if(released.expanded==='true') await toggle.press('Enter');
    assert.equal((await state()).expanded,'false');
    await toggle.press('Space');
    const fresh=await state();
    assert.deepEqual(fresh.names,names);
    assert(fresh.expanded==='true'&&!fresh.hidden&&fresh.focused);
    await shot('fresh');
    await toggle.press('Enter');
    const closed=await state();
    assert(closed.expanded==='false'&&closed.hidden);
    assert.deepEqual(closed.names,[]);
    for(const p of [first,writer]) assert.deepEqual(await read(p),updated);
    await log('fresh',{kind,fresh,closed,unchanged:true});
    cases.push({kind,disclosed,focused:released.focused,remainsHidden:released.hidden&&released.expanded==='false'&&!released.names.length});
  } finally {await context.close();}
}
try {
  browser=await engine.launch({executablePath});
  await log('setup',{mode,manifest,viewport,engine:engine.name(),version:browser.version(),started:new Date().toISOString()});
  for(const kind of ['space','repeat']) {
    try {await trial(kind);}
    catch(error) {await log('failure',{kind,message:error.message.slice(0,450)});errors.push(kind+' failed');}
  }
  await log('summary',{cases,errors,finished:new Date().toISOString()});
  assert.deepEqual(errors,[]);
  if(mode==='verify') assert(cases.every(c=>!c.disclosed&&c.remainsHidden&&c.focused));
} finally {await browser?.close();await site.close();}
