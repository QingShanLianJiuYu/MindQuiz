import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { mkdir, readFile, appendFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root,output,stage,engine='chromium']=process.argv.slice(2);
assert.ok(['before','after'].includes(stage));
const internal=existsSync(resolve(root,'internal-manifest.json'));
const api = file => import(pathToFileURL(resolve('scripts',file+'.mjs')));
const sha = data=>createHash('sha256').update(data).digest('hex');
const digest=sha(await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json')));
await mkdir(output);
async function log(row) {
  const text=JSON.stringify(row);
  await appendFile(resolve(output,'events.jsonl'),text+'\n');
  console.log(text);
}
const site=internal ? await (await api('serve-internal-candidate')).startInternalCandidate(root,{profile:'v32'})
  : await (await api('serve-candidate-artifact')).startCandidateArtifact({root});
const browser=await createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')[engine].launch({
  executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE'],
});
const catalog=site.origin+'/candidate/';
const errors=[];
try {
  await log({stage,engine,version:browser.version(),scope:internal?'v32':'five',digest});
  for (const [id,art,viewport] of [
    ['meeting-role','team-contribution.webp',{width:320,height:640}],
    ['spirit-animal','woodland.webp',{width:1366,height:850}],
  ]) {
    const page=await browser.newPage({viewport,reducedMotion:'reduce'});
    page.setDefaultTimeout(10000);
    const requests=[],responses=[];
    page.on('pageerror',e=>errors.push(e.name));
    const isWebp=r=>r.url().endsWith('.webp');
    page.on('request',r=>{if(isWebp(r)) requests.push(new URL(r.url()).pathname);});
    page.on('response',r=>{if(isWebp(r)) responses.push(r);});
    // At the first frame after removing the startup panel the destination must
    // already cover the directory, even before the first two animation frames.
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        const dialog = document.getElementById('test-modal');
        if (!dialog || document.getElementById('mq-candidate-boot') ||
            !dialog.querySelector('.mq-intro-grid')) return;
        observer.disconnect();
        const state = () => ({ className:dialog.className, opacity:getComputedStyle(dialog).opacity });
        window.introFrames=[state()];
        requestAnimationFrame(()=>window.introFrames.push(state()));
      });
      observer.observe(document,{childList:true,subtree:true});
    });
    await page.goto(catalog+'tests/'+id+(id==='meeting-role'?'/':''));
    const modal=page.locator('#test-modal');
    const close=modal.locator('[data-action="close-modal"]').first();
    await modal.locator('[data-action="start-test"]').waitFor();
    await modal.locator('.mq-intro-art img').evaluate(img=>img.decode());
    await page.waitForLoadState('networkidle');
    assert.equal(page.url(),catalog+'tests/'+id);
    const rows=[];
    for(const response of responses){
      const file=new URL(response.url()).pathname;
      const body=await response.body();
      assert.equal(response.status(),200);
      assert.ok(body.equals(await readFile(resolve(root,file.slice(1)))));
      rows.push({file,bytes:body.length});
    }
    const hidden=await page.locator('#test-cards-grid .mq-card-art img[src]').count();
    const extraBytes=rows.filter(r=>!r.file.endsWith('/'+art)).reduce((n,r)=>n+r.bytes,0);
    await log({id,viewport,requests:[...requests],rows,hidden,extraBytes});
    assert.deepEqual(requests.slice().sort(),rows.map(r=>r.file).sort());
    assert.ok(requests.some(p=>p.endsWith('/'+art)));
    if(stage==='after'){
      assert.equal(hidden,0);
      assert.equal(requests.length,1);
      assert.equal(extraBytes,0);
    }
    await page.waitForFunction(()=>window.introFrames?.length===2);
    const frames=await page.evaluate(()=>window.introFrames);
    await log({id,frames});
    await page.waitForFunction(()=>getComputedStyle(document.getElementById('test-modal')).opacity==='1');
    if(stage==='after') assert.deepEqual(frames.map(f=>f.opacity),['1','1']);
    if(id==='meeting-role') await page.screenshot({path:resolve(output,'intro.png')});
    if(id==='meeting-role') await close.press('Enter');
    else await page.keyboard.press('Escape');
    await modal.waitFor({state:'hidden'});
    await page.waitForURL(catalog);
    await page.waitForFunction(()=> {
      const visible=[...document.querySelectorAll('#test-cards-grid .mq-card-art img')].filter(el=>{
        const box=el.getBoundingClientRect();
        return box.bottom>0&&box.top<innerHeight;
      });
      return visible.length&&visible.every(i=>i.naturalWidth>0);
    });
    const focus=await page.evaluate(()=>document.activeElement.matches('#tests-section h2'));
    const images=page.locator('#test-cards-grid .mq-card-art img');
    assert.ok(focus);
    if(id==='meeting-role') await page.screenshot({path:resolve(output,'catalog.png')});
    const count=await images.count();
    const loaded=await page.locator('#test-cards-grid .mq-card-art img[src]').count();
    assert.equal(count,internal ? 12 : 5);
    if(!internal) assert.equal(loaded,5);
    for (const img of await images.all()) {
      await img.scrollIntoViewIfNeeded();
      await page.waitForFunction(el=>el.complete && el.naturalWidth>0,await img.elementHandle());
      const [src,width,height]=await img.evaluate(el=>[el.src,el.naturalWidth,el.naturalHeight]);
      assert.deepEqual([width,height],src.endsWith('/tide-letter-story.webp')?[900,600]:[780,520]);
    }
    await log({id,focus,count,loaded,decoded:await images.count()});
    await page.close();
  }
  await log({errors});
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await site.close();
}
