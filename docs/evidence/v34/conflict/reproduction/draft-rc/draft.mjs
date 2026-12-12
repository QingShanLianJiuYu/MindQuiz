import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [oldDir, currentDir, engine] = process.argv.slice(2);
assert.ok(['chromium','webkit'].includes(engine));
const output = row => console.log(JSON.stringify(row));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const id = 'spirit-animal';
const key = 'mindquiz.p02-r01.draft.' + id;
const contentVersion = 'spirit-animal-p02-r01-content-v1';
const scoringVersion = 'p02-r01-weighted-highest-ties-v1';
const day = 86400000;
const question = n => 'A-' + String(n).padStart(2, '0');
const option = (vector,n) => question(n) + '-' + vector[n-1];
const options = (vector,n) => Object.fromEntries(Array.from({length:n}, (_,i) => [question(i+1),option(vector,i+1)]));
async function load(dir, expected, report) {
  const root = resolve(dir, 'a');
  const {startCandidateArtifact} = await import(pathToFileURL(resolve(dir, 'source/scripts/serve-candidate-artifact.mjs')));
  const raw = await readFile(resolve(root, 'artifact-manifest.json'));
  assert.equal(digest(raw),expected);
  return { start: port => startCandidateArtifact({root,port}), sha256:expected,
    report:'spirit-animal-p02-r02-report-v'+report, files:JSON.parse(raw).files };
}
const old = await load(oldDir,'571c0f2c29c1208d8ef04b44b2699e52f06c7e8876f38b74eb2534a5e3fc8bdf',1);
const current = await load(currentDir,'ca37d865d139298550675aa174dabde4466c64e91cff8f7428fe1b8e3540e0be',2);
assert.deepEqual(old.files.map(f=>f.path), current.files.map(f=>f.path));
const differences = old.files.filter((f,i)=>f.sha256!==current.files[i].sha256).map(f=>f.path);
const require = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'));
const browser = await require('playwright')[engine].launch();
let server = await old.start(0);
const {origin,url} = server;
const dest = url+'tests/'+id;
const port = Number(new URL(origin).port);
const errors = [];
const page = await browser.newPage({viewport:{width:375,height:812},locale:'zh-CN'});
page.setDefaultTimeout(7500);
await page.route('**/*', route => {
  const r = route.request();
  if (r.method()==='GET' && new URL(r.url()).origin===origin) return route.continue();
  errors.push([r.method(),r.url()]);
  return route.abort();
});
page.on('pageerror',e=>errors.push(e.message));
const modal = page.locator('#modal-content');
const action = name => modal.locator('[data-action="'+name+'"]');
const settled = () => modal.locator('.mq-draft:not([aria-busy="true"])').waitFor();
const read = () => page.evaluate(k=>localStorage.getItem(k),key);
const stores = () => page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]);
const now = () => page.evaluate(()=>Date.now());
async function intro() {
  await page.goto(dest);
  await modal.locator('.mq-intro-main').waitFor();
}
async function cutover(build) {
  await server.close();
  server = await build.start(port);
  assert.equal(server.origin,origin);
  await intro();
}
async function position(n,answered,selected) {
  assert.equal(await modal.locator('[data-quiz-current]').innerText(),String(n));
  assert.equal(await modal.locator('[data-quiz-answered]').innerText(),String(answered));
  assert.ok(await action('candidate-draft').isChecked());
  const actual = await modal.locator('.mq-option[aria-pressed=true]').evaluateAll(buttons=>buttons.map(b=>b.dataset.optionId));
  assert.deepEqual(actual,selected?[selected]:[]);
  return {question:n,answered,selected:actual};
}
async function choose(vector,n) {
  const button = modal.locator('[data-option-id="'+option(vector,n)+'"]');
  await button.click();
  assert.equal(await button.getAttribute('aria-pressed'),'true');
}
async function seed(vector,answered,cursor) {
  await intro();
  assert.deepEqual(await stores(),[[],[]]);
  await action('start-test').click();
  assert.equal(await action('candidate-draft').isChecked(),false);
  const begin = await now();
  for(let n=1;n<=answered;n++) {
    await choose(vector,n);
    if(n===1) {
      assert.deepEqual(await stores(),[[],[]]);
      await action('candidate-draft').check();
      assert.ok((await modal.locator('.mq-draft').innerText()).includes('24'));
    }
    if(n<answered||cursor===answered+1) await action('next-question').click();
  }
  for(let n=answered;n>cursor;n--) await action('go-back').click();
  const at = await position(cursor,answered,cursor<=answered?option(vector,cursor):null);
  await settled();
  const raw = await read();
  const record = JSON.parse(raw);
  assert.deepEqual(record,{contentVersion,scoringVersion,questionId:question(cursor),choices:options(vector,answered),expiresAt:record.expiresAt});
  assert.ok(record.expiresAt>=begin+day && record.expiresAt<=await now()+day);
  assert.deepEqual(await stores(),[[key],[]]);
  return {raw,record,at};
}
async function journey(from,to,vector,answered,cursor,winner) {
  const {raw,record,at}=await seed(vector,answered,cursor);
  output({stage:'saved',from:from.report,to:to.report,at,record,sha256:digest(raw)});
  await cutover(to);
  assert.ok(await action('resume-test').isVisible());
  assert.equal(await read(),raw);
  const progress=to===current ? await modal.locator('.mq-resume-count').textContent() : null;
  if(to===current) assert.equal(progress, '已答 '+answered+' / 10 题 · 回到第 '+cursor+' 题');
  await action('resume-test').click();
  await settled();
  const resumed=await position(cursor,answered,cursor<=answered?option(vector,cursor):null);
  assert.deepEqual(at,resumed);
  assert.equal(await read(),raw);
  for(let i=cursor;i>1;i--) await action('go-back').click();
  const seen=[];
  for(let n=1;n<=10;n++) {
    const state=await position(n,Math.max(n-1,answered),n<=answered?option(vector,n):null);
    if(n<=answered) seen.push(state.selected[0]);
    else await choose(vector,n);
    if(n===10) {
      await settled();
      assert.deepEqual(JSON.parse(await read()).choices,options(vector,10));
    }
    await action('next-question').click();
  }
  const entry = modal.locator('[data-result-key="'+winner+'"]');
  await entry.waitFor();
  assert.equal(await modal.locator('[data-result-key]').count(),1);
  await modal.locator('.mq-versions > summary').click();
  const versions = await modal.locator('.mq-versions').innerText();
  for(const v of [contentVersion,scoringVersion,to.report]) assert.ok(versions.includes(v));
  assert.deepEqual(await stores(),[[],[]]);
  await intro();
  assert.ok(await action('start-test').isVisible());
  assert.equal(await action('resume-test').count(),0);
  assert.deepEqual(await stores(),[[],[]]);
  output({stage:'completed',from:from.report,to:to.report,vector,resumed,progress,matchedBytes:true,seen,winner,versions,storesAfterReload:await stores(),resumeAfterReload:false});
}
async function expiry(from,to,epoch) {
  await page.clock.setFixedTime(epoch);
  const {record,raw}=await seed('CD',2,2);
  assert.equal(record.expiresAt,epoch+day);
  const timers=await page.evaluate(async()=>{
    const webLocks=Boolean(navigator.locks);
    const dateBefore=Date.now();
    await new Promise(done=>setTimeout(done,16));
    return {webLocks,dateBefore,dateAfter:Date.now(),timerFired:true};
  });
  assert.equal(timers.dateBefore,epoch);
  assert.equal(timers.dateAfter,epoch);
  await page.clock.setFixedTime(record.expiresAt-1);
  await cutover(to);
  assert.equal(await now(),record.expiresAt-1);
  assert.ok(await action('resume-test').isVisible());
  assert.equal(await read(),raw);
  await page.clock.setFixedTime(record.expiresAt);
  await intro();
  assert.equal(await now(),record.expiresAt);
  assert.equal(await action('resume-test').count(),0);
  assert.ok(await action('start-test').isVisible());
  const notice=await modal.locator('text=旧草稿已过期或与当前版本不符，请重新开始。').innerText();
  assert.deepEqual(await stores(),[[],[]]);
  output({stage:'fixed-time',timers,from:from.report,to:to.report,epoch,expiresAt:record.expiresAt,retainedOneMsBefore:true,expiredAtDeadline:true,notice,storesAtDeadline:await stores()});
}
try {
  output({engine,version:browser.version(),playwright:require('playwright/package.json').version,node:process.version,origin,old:old.sha256,current:current.sha256,differences});
  await journey(old,current,'CDBADBBCAC',6,4,'fox');
  await journey(current,old,'AAAAAACDCB',7,8,'dolphin');
  const time=Date.now();
  await expiry(old,current,time);
  await expiry(current,old,time+day*2);
  assert.deepEqual(errors,[]);
  output({passed:true,origin,errors,journeys:2,simulatedExpiryChecks:2});
} finally {
  await browser.close();
  await server.close();
}
