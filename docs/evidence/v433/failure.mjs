import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const [root,profile,engine='chromium']=process.argv.slice(2);
const digest=createHash('sha256').update(await readFile(resolve(root,'internal-manifest.json'))).digest('hex');
const {startInternalCandidate}=await import(pathToFileURL(resolve('scripts/serve-internal-candidate.mjs')));
const site=await startInternalCandidate(root,{profile});
const browser=await createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')[engine].launch({
  executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE'],
});
const errors=[];
const requests=[];
try {
  const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push([e.name,e.message]));
  page.on('request',r=>{if(r.url().endsWith('.webp')) requests.push(new URL(r.url()).pathname);});
  const card=page.locator('#test-cards-grid [data-internal-practice="tide-letter-story"]');
  const img=card.locator('.mq-card-art');
  const measure=()=>img.evaluate(el=>{
    const {width,height}=el.getBoundingClientRect();
    return [width,height];
  });
  let release;
  const blocked=new Promise(r=>{release=r;});
  let calls=0;
  await page.route('**/tide-letter-story.webp',async route=>{
    if (++calls>1) return route.continue();
    await blocked;
    await route.fulfill({status:503,body:'temporary failure'});
  });
  const direct=profile==='v32';
  if(direct) await page.addInitScript(()=>{window.IntersectionObserver=undefined;});
  const url=site.origin+'/candidate/';
  await page.goto(direct?url+'tests/meeting-role':url,{waitUntil:'domcontentloaded'});
  await card.waitFor({state:'attached'});
  if(direct) {
    await page.locator('#modal-content .mq-intro-art img').evaluate(el=>el.decode());
    assert.equal(calls,0);
    assert.equal(await page.locator('#test-cards-grid img[src]').count(),0);
    await page.keyboard.press('Escape');
    await page.waitForURL(url);
  }
  const before=await measure();
  assert.ok(before.every(n=>n>0));
  release();
  await card.locator('[data-art-unavailable]').waitFor({state:'attached'});
  const after=await measure();
  assert.deepEqual(before,after);
  assert.equal(calls,1);
  assert.equal(await page.locator('#test-cards-grid img[data-catalog-src]').count(),0);
  const rest=page.locator('#test-cards-grid .mq-card-art img');
  await rest.evaluateAll(els=>Promise.all(els.map(img=>img.decode())));
  assert.equal(await rest.count(),direct?11:5);
  const href=await card.getAttribute('href');
  await card.press('Enter');
  await page.waitForURL(new URL(href,url).href);
  console.log(JSON.stringify({engine,version:browser.version(),profile,digest,direct,before,after,activated:href,errors,requests}));
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await site.close();
}
