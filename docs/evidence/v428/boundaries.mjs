import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [artifact, source, evidence, expect = 'after', ...rest] = process.argv.slice(2);
assert.ok(artifact && source && evidence && !rest.length && ['observe', 'before', 'after'].includes(expect),
  'node boundaries.mjs <artifact> <source> <new-evidence-folder> [observe|before|after]');
const root = resolve(artifact), out = resolve(evidence);
await mkdir(out);
const log = async row => {
  console.log(JSON.stringify(row));
  await appendFile(resolve(out, 'events.jsonl'), JSON.stringify(row) + '\n');
};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const digest = hash(await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json')));
const scripts = pathToFileURL(resolve(source, 'scripts') + '/');
const { chromium, webkit } = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url)('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = internal
  ? await (await import(new URL('serve-internal-candidate.mjs', scripts))).startInternalCandidate(root, {profile:'v32'})
  : await (await import(new URL('serve-candidate-artifact.mjs', scripts))).startCandidateArtifact({ root });
const sequence = '1111111132'; // AAAA AAAA CB, owl / dolphin / lion at 8 each.
const names = /猫头鹰|海豚|狮子|并列故事角色/;
const downloads=[], errors=[];
let browser, page;
try {
  browser=await engine.launch({executablePath});
  await log({engine:engine.name(),version:browser.version(),digest,profile:internal?'v32':'five',sequence,expect});
  page=await browser.newPage({viewport:{width:1240,height:900},reducedMotion:'reduce',acceptDownloads:true});
  page.setDefaultTimeout(8000);
  page.on('download',item=>downloads.push(item));
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    // Always decode native artwork. Gate the first owl or second cover;
    // the first chosen image fails once after native decoding has completed.
    const decode=HTMLImageElement.prototype.decode, toBlob=HTMLCanvasElement.prototype.toBlob;
    const probe=window.boundary={anchors:[],encodes:0};
    probe.arm=kind=>{
      const g=probe.active={kind,calls:0,waiting:0,settled:0,siblings:0};
      g.promise=new Promise(resolve=>{g.release=resolve;});
    };
    HTMLImageElement.prototype.decode=async function(){
      const g=probe.active;
      if(g && g.kind!=='cover' && /\/(dolphin|lion)\.webp$/.test(this.src)){
        await decode.call(this);
        g.siblings++;
        return;
      }
      if(!g || !this.src.endsWith(g.kind==='cover'?'/woodland.webp':'/owl.webp')) return decode.call(this);
      const n=++g.calls;
      try {
        await decode.call(this);
        if(g.kind==='cover'? n===2 : n===1 || g.kind==='withdraw') {
          g.waiting++;
          await g.promise;
        }
        if(n===1) throw new DOMException('QA one-time decode failure','EncodingError');
      } finally { g.settled++; }
    };
    HTMLCanvasElement.prototype.toBlob=function(callback,...args){
      probe.encodes++;
      return toBlob.call(this,blob=>{probe.encodes--;callback(blob);},...args);
    };
    document.addEventListener('click',e=>{
      if(e.target.matches?.('a[download]')) probe.anchors.push(e.target.download);
    },true);
  });
  const action=name=>page.locator('[data-action="'+name+'"]');
  const toggle=action('candidate-share-toggle'), button=action('candidate-download'), share=action('candidate-share');
  const box=page.locator('.mq-share-preview'), canvas=type=>box.locator('canvas[data-card-variant="'+type+'"]');
  const status=page.locator('[data-candidate-download-feedback]');
  const arm=kind=>page.evaluate(k=>window.boundary.arm(k),kind);
  const wait=()=>page.waitForFunction(()=>window.boundary.active.waiting>0);
  const shot=name=>page.screenshot({path:resolve(out,name+'.png')});
  async function release(){
    await page.evaluate(()=>window.boundary.active.release());
    await page.waitForFunction(()=>window.boundary.active.settled===window.boundary.active.calls);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    await page.waitForFunction(()=>window.boundary.encodes===0);
    return page.evaluate(()=>window.boundary.active.calls);
  }
  async function png(bytes,file){
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    if(file) await writeFile(resolve(out,file+'.png'),bytes,{flag:'wx'});
    return hash(bytes);
  }
  async function visible(type='invite',file=null){
    const card=canvas(type);
    await card.waitFor();
    const title=await card.getAttribute('aria-label');
    if(type==='invite'){
      assert.ok(!await toggle.isChecked());
      assert.equal(await page.locator('#mq-share-scope').count(),0);
      assert.doesNotMatch(title+' '+await box.innerText(),names);
    } else {
      assert.ok(await toggle.isChecked());
      assert.match(title,/猫头鹰，海豚，狮子/);
      assert.match(title,/猫头鹰的插画暂不可用/);
      assert.ok(await card.evaluate(n=>n.hasAttribute('data-card-art-fallback')));
      assert.match(await box.innerText(),/图符/);
    }
    return png(Buffer.from(await card.evaluate(c=>c.toDataURL('image/png').split(',')[1]),'base64'),file);
  }
  async function file(n,kind,name){
    const item=downloads[n]??await page.waitForEvent('download');
    assert.equal(item.suggestedFilename(),'心测-'+kind+'卡-灵魂动物.png');
    assert.equal(await item.failure(),null);
    assert.equal(downloads.length,n+1);
    await status.getByText('图片已交给浏览器下载。').waitFor();
    return png(await readFile(await item.path()),name);
  }
  async function pendingTie(kind){
    await arm(kind);
    await toggle.press('Space');
    await wait();
    assert.match(await page.locator('#mq-share-scope').innerText(),/全部 3 个并列角色\s*猫头鹰、海豚、狮子/);
    assert.equal(await canvas('tie').count(),0);
    assert.ok(await button.isEnabled());
    await button.click();
    await page.waitForFunction(()=>window.boundary.active.siblings===2*window.boundary.active.calls);
  }
  await page.goto(site.origin+'/candidate/tests/spirit-animal');
  await action('start-test').press('Enter');
  for(const digit of sequence){
    await page.keyboard.press(digit);
    await action('next-question').press('Enter');
  }
  await share.waitFor();
  assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),['owl','dolphin','lion']);
  await action('candidate-report-actions').press('Enter');
  await share.press('Enter');
  const original=await visible();
  await pendingTie('tie');
  const calls=await release();
  const tie=await visible('tie','tie-preview'), downloaded=await file(0,'角色','tie-download');
  await log({scenario:'tie',calls,tie,downloaded,equal:tie===downloaded});
  await shot('tie');
  await toggle.press('Space');
  assert.equal(await visible(),original);
  await button.click();
  assert.equal(await file(1,'邀请'),original);
  await pendingTie('withdraw');
  await toggle.press('Space');
  assert.equal(await visible(),original);
  await release();
  assert.equal(await visible(),original);
  assert.equal(await status.textContent(),'');
  assert.equal(downloads.length,2);
  assert.equal(await page.evaluate(()=>window.boundary.anchors.length),2);
  await log({scenario:'withdraw',invitation:original,staleDownloads:0});

  async function retryCover(){
    await action('candidate-share-back').click();
    await arm('cover');
    const n=downloads.length;
    await share.press('Enter');
    await box.locator('.mq-share-art').getByText(/不可用|失败|重试|未能/).first().waitFor();
    assert.ok(await button.isEnabled());
    assert.equal(await canvas('invite').count(),0);
    assert.equal(downloads.length,n);
    await box.evaluate(el=>{window.boundary.originalBox=el;});
    if(n===2) await shot('cover-failed');
    await button.click();
    await wait();
    assert.ok(await button.isDisabled());
    assert.equal(downloads.length,n);
  }
  await retryCover();
  const retries=await release();
  assert.equal(retries,2);
  const exported=await file(2,'邀请','cover-download');
  assert.equal(exported,original);
  assert.ok(await box.evaluate(el=>el===window.boundary.originalBox && el.isConnected));
  const restored=await canvas('invite').isVisible();
  if(restored){
    assert.equal(await visible(),exported);
    assert.doesNotMatch(await box.innerText(),/不可用|失败|重试|未能/);
  }
  await log({scenario:'cover-retry',retries,restored,exported,original});
  await shot('cover-retry');
  await retryCover();
  await page.keyboard.press('Escape');
  await share.press('Enter');
  assert.equal(await visible(),original);
  await release();
  assert.equal(await visible(),original);
  assert.equal(await status.textContent(),'');
  assert.ok(await button.isEnabled());
  assert.equal(downloads.length,3);
  assert.deepEqual(await page.evaluate(()=>window.boundary.anchors),downloads.map(item=>item.suggestedFilename()));
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(errors,[]);
  await log({scenario:'leave-and-reopen',staleDownloads:0,errors});
  if(expect!=='observe'){
    assert.equal(calls,expect==='after'?1:2);
    assert.equal(tie===downloaded,expect==='after');
    assert.equal(restored,expect==='after');
  }
} catch(error){
  await page?.screenshot({path:resolve(out,'exception.png'),timeout:3000}).catch(()=>{});
  throw error;
} finally {
  await browser?.close();
  await site.close();
}
