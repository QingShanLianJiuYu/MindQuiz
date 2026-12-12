import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const [directory, engine, out] = process.argv.slice(2);
const load = name=>import(pathToFileURL(resolve(directory, 'source/scripts/', name)));
const { startCandidateArtifact } = await load('serve-candidate-artifact.mjs');
const { startInternalCandidate } = await load('serve-internal-candidate.mjs');
const require = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const browser = await require('playwright')[engine].launch();
const sites = {};
const digest = async path => createHash('sha256').update(await readFile(resolve(directory,path))).digest('hex');
const emit = row => console.log(JSON.stringify(row));
const button = (page, action) => page.locator('#modal-content [data-action="'+action+'"]').first();
const tile = (page,id) => page.locator('#test-cards-grid .mq-test[data-test-id="'+id+'"]');
let captured = false;
const errors = [];
async function measure(page, action, preview) {
  const target = button(page,action);
  await target.waitFor();
  assert.equal(await page.locator('[data-report-return]').count(), Number(preview));
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  const values = await target.evaluate(b=>{
    const r=b.getBoundingClientRect(), x=(r.left+r.right)/2;
    const panel=document.querySelector('#modal-content');
    const full=r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&r.height>=44;
    const hit=[r.top+2,(r.top+r.bottom)/2,r.bottom-2].map(y=>b.contains(document.elementFromPoint(x,y)));
    return {label:b.innerText, y:[Math.round(r.top),Math.round(r.bottom)], full, hit, scroll:panel.scrollTop,
      focus:document.activeElement.id, rem:getComputedStyle(document.documentElement).fontSize};
  });
  assert.equal(values.scroll,0);
  assert.equal(values.rem,'16px');
  if (!(values.full&&values.hit.every(Boolean))) {
    if (!captured&&preview) {
      values.capture=engine+'-intro.png';
      await page.screenshot({path:resolve(out,values.capture)});
      captured=true;
    }
    for(let i=0;i<6;i++) {
      await page.keyboard.press('Tab');
      if(await target.evaluate(b=>document.activeElement===b)) break;
    }
    values.afterTab=await target.evaluate(b=>{
      const r=b.getBoundingClientRect();
      return {focused:document.activeElement===b, y:[Math.round(r.top),Math.round(r.bottom)],
        hit:b.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2))};
    });
  }
  return values;
}
async function group(profile, sourceId, targets, width, height) {
  const origin=sites[profile].origin;
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,locale:'zh-CN',reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',route=> {
    const req=route.request();
    if(req.method()==='GET'&&new URL(req.url()).origin===origin) return route.continue();
    errors.push('external request');return route.abort();
  });
  const catalog=origin+'/candidate/';
  const preview=await context.newPage(), direct=await context.newPage();
  for(const page of [direct,preview]){
    page.setDefaultTimeout(5500);
    page.on('pageerror', e=>errors.push(e.message));
  }
  try {
    await preview.goto(catalog);
    const source=tile(preview,sourceId);
    const n=Number((await source.locator('.mq-metadata').textContent()).match(/\d+/)[0]);
    await source.tap();
    await button(preview,'start-test').press('Enter');
    for(let i=0;i<n;i++){
      await button(preview,'select-option').press('Enter');
      await button(preview,'next-question').press('Enter');
    }
    for (const id of targets) {
      const rec=preview.locator('#modal-content [data-action=open-recommend][data-test-id="'+id+'"]');
      for(const action of (['relationship-plans','twilight-station-story'].includes(id)?['start-test']:['start-test','resume-test'])) {
        if(action==='resume-test'){
          await button(direct,'start-test').press('Enter');
          await button(direct,'select-option').press('Enter');
          await button(direct,'candidate-draft').check();
          await direct.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
        }
        await direct.goto(catalog);
        await tile(direct,id).tap();
        const fromCatalog=await measure(direct,action,false);
        await rec.tap();
        const fromReport=await measure(preview,action,true);
        assert.equal(new URL(direct.url()).pathname,'/candidate/tests/'+id);
        assert.equal(new URL(preview.url()).pathname,new URL(direct.url()).pathname);
        emit({engine,profile,width,height,sourceId,id,action,fromCatalog,fromReport});
        await preview.locator('[data-report-return]').tap();
        await rec.waitFor();
      }
    }
  } finally {await context.close();}
}
try {
  sites.A=await startCandidateArtifact({root:resolve(directory,'a')});
  sites.C=await startInternalCandidate(resolve(directory,'c'),{profile:'v32'});
  emit({engine,version:browser.version(),A:await digest('a/artifact-manifest.json'),C:await digest('c/internal-manifest.json')});
  for(const [w,h] of [[320,568],[375,667]]) {
    for(const [profile,source,targets] of [
      ['A','spirit-animal',['meeting-role','ei-person','communication-style','happiness-source']],
      ['A','meeting-role',['spirit-animal']],
      ['C','spirit-animal',['twilight-station-story','happiness-source']],
      ['C','meeting-role',['relationship-plans','communication-style']],
      ['C','communication-style',['meeting-role']],
      ['C','happiness-source',['ei-person','spirit-animal']],
    ]) await group(profile,source,targets,w,h);
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  for (const site of Object.values(sites)) await site.close();
}
