import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { mkdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const [url, dir, output, engine='chromium'] = process.argv.slice(2);
assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/candidate\/$/);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const log = values => console.log(JSON.stringify(values));
const receipt = JSON.parse(await readFile(join(dir, 'receipt.json')));
const raw = await readFile(join(dir, 'artifact', receipt.manifestFile));
assert.equal(sha(raw), receipt.manifestSha256);
const manifest = JSON.parse(raw);
const five = receipt.profile === 'five';
assert.equal(receipt.source.checkoutDirty, false);
const pinned = JSON.parse(await readFile(process.argv[6] || new URL('./profiles.json', import.meta.url)));
assert.equal(receipt.source.commit, pinned.commit);
assert.ok(['five','v32'].includes(receipt.profile));
assert.equal(receipt.manifestSha256, pinned.profiles.find(p=>p.name===receipt.profile).manifest_sha256);
await mkdir(output, { recursive: true });
const pw = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const browser = await pw[engine].launch({ executablePath: process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE'] });
const errors = [], loaded = new Map(), responses = [];
const ctx = await browser.newContext({ locale:'zh-CN', viewport:{width:1366,height:768}, reducedMotion:'reduce', acceptDownloads:true });
const page = await ctx.newPage();
page.setDefaultTimeout(20000);
page.on('pageerror', e => errors.push(e.message));
page.on('response', response => {
  const u = new URL(response.url());
  if (response.status() !== 200 || u.origin !== new URL(url).origin) errors.push([u.pathname, response.status()]);
  const key = u.pathname.slice(1);
  if (['js/candidate-entry.js','js/candidate-boot.js','js/quizModal.js','css/candidate-shell.css','css/product-candidate.css','js/productView.js','js/productContent.js'].includes(key)) {
    responses.push(response.body().then(bytes => loaded.set(key, sha(bytes))));
  }
});
const act = a => page.locator('#modal-content [data-action="'+a+'"]').first();
const intro = page.locator('[data-action="open-intro"][data-test-id="spirit-animal"]');
const check = async () => {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images).filter(i=>i.clientWidth).map(i=>i.decode()));
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  });
  const overflow = await page.evaluate(() => [document.documentElement,document.querySelector('#modal-content')]
    .filter(e=>e?.clientWidth).some(e=>e.scrollWidth>e.clientWidth+1));
  assert.equal(overflow, false);
};
async function capture(name, fullPage=false) {
  await check();
  const {width,height} = page.viewportSize();
  const file = receipt.profile+'-'+name+'-'+width+'.png';
  await page.screenshot({path:join(output,file),fullPage,animations:'disabled'});
  log({file,width,height,fullPage});
}
async function loadCatalog(cards) {
    // Visit offscreen cards so the product's viewport-based image loader runs.
    for (const image of await cards.locator('img').all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(img=>new Promise((resolve,reject)=>{
        if(img.complete && img.naturalWidth) return resolve();
        img.addEventListener('load',resolve,{once:true});
        img.addEventListener('error',reject,{once:true});
        setTimeout(()=>reject(Error('Cover did not load')),10000);
      }));
    }
    await page.evaluate(()=>window.scrollTo(0,0));
}
const choice = i => page.locator('[data-option-index="'+(i-1)+'"]');
async function answer(i) {
  await choice(i).click();
  assert.equal(await choice(i).getAttribute('aria-pressed'),'true');
}
const current = async q => assert.equal(await page.locator('[data-quiz-current]').innerText(),String(q));
const saved = () => page.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
const read = () => page.evaluate(()=>localStorage.getItem('mindquiz.p02-r01.draft.spirit-animal'));
const back = async () => {
  await act('close-modal').click();
  await page.locator('#test-modal').waitFor({state:'hidden'});
};
try {
  log({source:receipt.source.commit,profile:receipt.profile,manifest:sha(raw),engine,version:browser.version()});
  await page.goto(url);
  await intro.waitFor();
  const cards = page.locator('#tests-section .mq-test');
  const ids = await cards.evaluateAll(rows=>rows.map(n=>n.dataset.testId ?? n.dataset.internalPractice));
  if (five) assert.deepEqual(ids,manifest.testIds);
  else {
    assert.deepEqual(ids, ['spirit-animal','happiness-source','ei-person','communication-style','meeting-role',
      'relationship-plans','twilight-station-story','tide-letter-story','logic-challenge','sequence-memory',
      'study-recall-practice','observation-challenge']);
    assert.deepEqual([...ids].sort(),[...manifest.testIds].sort());
    const hrefs=await cards.evaluateAll(rows=>rows.filter(n=>n.href).map(n=>n.href));
    assert.equal(hrefs.length,5);
    for (const href of hrefs) {
      assert.equal(new URL(href).origin,new URL(url).origin);
      assert.equal((await ctx.request.get(href, {maxRedirects:0})).status(),200);
    }
    await loadCatalog(cards);
    log({ids,practiceRoutes:hrefs.length,covers:await cards.locator('img').count()});
  }
  for(const [width,height] of [[1366,768],[768,1024],[390,844]]) {
    await page.setViewportSize({width,height});
    await capture('catalog',true);
  }
  await intro.click();
  await act('start-test').waitFor();
  await capture('intro');
  await act('start-test').click();
  await current(1);
  await answer(1);
  await act('next-question').click();
  await current(2);
  await act('go-back').click();
  await current(1);
  await answer(3);
  await act('next-question').click();
  await answer(4);
  await act('candidate-draft').check();
  await saved();
  const draft = JSON.parse(await read());
  assert.equal(draft.questionId,'A-02');
  assert.deepEqual(draft.choices,{'A-01':'A-01-C','A-02':'A-02-D'});
  await capture('answer');
  await act('close-modal').click();
  await page.locator('[data-confirm=exit]').click();
  await page.locator('#test-modal').waitFor({state:'hidden'});
  await page.reload();
  await intro.waitFor();
  if(!five) await loadCatalog(cards);
  await intro.click();
  await act('resume-test').waitFor();
  await capture('resume');
  await act('resume-test').click();
  await current(2);
  assert.equal(await choice(4).getAttribute('aria-pressed'),'true');
  await act('go-back').click();
  assert.equal(await choice(3).getAttribute('aria-pressed'),'true');
  await act('next-question').click();
  log({edited:true, saved:2, recovered:2, matchedBoth:true});
  if (five) {
    for(const [i,n] of [2,1,4,2,2,3,1,3].entries()) {
      await act('next-question').click();
      await current(i+3);
      await answer(n);
    }
    await act('next-question').click();
    const fox=page.locator('[data-result-key=fox]');
    await fox.waitFor();
    assert.equal(await read(),null);
    assert.equal(await page.locator('.mq-report-heading h2').innerText(),'狐狸');
    await capture('report');
    await fox.locator('.mq-breakdown summary').click();
    const credits=await fox.locator('.mq-breakdown li b').allTextContents();
    assert.deepEqual(credits,['辅分 +2','辅分 +2','辅分 +1','辅分 +1','辅分 +1']);
    const modal=page.locator('#modal-content');
    await modal.evaluate(m=>m.scrollTop=0);
    await page.setViewportSize({width:1366,height:768});
    await check();
    const height=await modal.evaluate(m=>m.scrollHeight);
    await page.setViewportSize({width:1366,height});
    await modal.evaluate(m=>m.scrollTop=0);
    await capture('report-expanded');
    assert.ok(await modal.evaluate(m=>m.scrollHeight<=m.clientHeight+1));
    await page.setViewportSize({width:390,height:844});
    await act('candidate-share').click();
    const toggle=act('candidate-share-toggle');
    assert.ok(!await toggle.isChecked());
    for(const variant of ['invite','role']){
      if(variant==='role') await toggle.check();
      const canvas=page.locator('canvas[data-card-variant='+variant+']');
      await canvas.waitFor();
      const file='心测-'+(variant==='role'?'角色':'邀请')+'卡-灵魂动物.png';
      const [d]=await Promise.all([page.waitForEvent('download'),act('candidate-download').click()]);
      assert.equal(d.suggestedFilename(),file);
      await d.saveAs(join(output,file));
      const bytes=await readFile(join(output,file));
      assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      assert.equal(bytes.readUInt32BE(16),960);
      log({file,variant,sha256:sha(bytes),width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)});
    }
    await act('candidate-share-back').click();
    await act('candidate-save').click();
    await page.getByRole('button',{name:'已保存摘要'}).waitFor();
    await back();
    await page.reload();
    await page.locator('[href="#history-section"]').first().click();
    await page.locator('[data-action=candidate-history]').click();
    await page.locator('[data-history-practice]').click();
    assert.match(await page.locator('.mq-history-reader').innerText(), /除了等回复，我还能找谁确认/);
    await capture('history');
    await back();
    await intro.scrollIntoViewIfNeeded();
    log({result:'狐狸',credits,history:true,returned:true});
  }
  await Promise.all(responses);
  assert.equal(loaded.size,7);
  for (const [key,value] of loaded) assert.equal(value,manifest.files.find(f=>f.path===key).sha256);
  assert.deepEqual(errors,[]);
  log({matched:Object.fromEntries(loaded),errors});
} finally { await browser.close(); }
