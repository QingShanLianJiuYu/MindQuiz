// A second, independent pass over the downloaded JSON and the actual resources
// and choices in a D browser session. Run from the checkout that built D.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const [directory,out] = process.argv.slice(2);
assert.ok(directory && out,'node listen.mjs <D directory> <new folder>');
const { startWorkbenchCandidate } = await import(pathToFileURL(resolve('scripts/build-workbench-candidate.mjs')));
const { chromium, webkit } = createRequire(join(resolve(process.env.QA_BROWSER_DIR), 'package.json'))('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const source = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const dirty = Boolean(execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim());
const manifest = await readFile(join(directory,'internal-manifest.json'));
const { testIds, files, registration } = JSON.parse(manifest);
assert.deepEqual(testIds,['rain-radio']);
const raw = await readFile('scripts/content-workbench/examples/rain-radio.json');
assert.equal(sha(raw), registration.source.draftSha256);
const draft = JSON.parse(raw);
const log = row => console.log(JSON.stringify(row));
await mkdir(out);
const remote = process.argv[4];
if (remote) assert.match(remote, /^http:\/\/127\.0\.0\.1:\d+\/$/);
const site = remote ? { url:remote, origin:new URL(remote).origin, close(){} } : await startWorkbenchCandidate(directory);
let browser;
try {
  browser = await engine.launch({executablePath});
  const viewport = {width:320,height:640};
  const page = await browser.newPage({locale:'zh-CN', viewport, hasTouch:true, isMobile:true, reducedMotion:'reduce'});
  page.setDefaultTimeout(15000);
  const errors = [], requests = [], checks = [], served = new Map();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push([new URL(r.url()).pathname,r.failure().errorText]));
  page.on('request',r=>{
    const {origin,pathname} = new URL(r.url());
    if (origin !== site.origin || r.method() !== 'GET') errors.push(pathname);
    requests.push(pathname);
  });
  page.on('response', response => {
    const path = new URL(response.url()).pathname.slice(1) || 'index.html';
    checks.push(response.body().then(bytes => {
      const file = files.find(row => row.path === path);
      assert.ok(response.ok() && file,path);
      assert.equal(bytes.length,file.bytes);
      assert.equal(sha(bytes),file.sha256);
      served.set(path,file.sha256);
    }).catch(() => errors.push(path)));
  });
  log({source,dirty,engine:engine.name(),version:browser.version(),manifest:sha(manifest),draft:sha(raw)});
  async function shot(name,fullPage=false) {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter(image=>image.clientWidth).map(image=>image.decode()));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const file = name+'.png';
    if (engine === chromium) {
      const bytes = await page.screenshot({path:join(out,file),animations:'disabled',fullPage});
      log({file,viewport:page.viewportSize(),fullPage,sha256:sha(bytes)});
    }
  }
  const action = id => page.locator('[data-action="'+id+'"]').first();
  await page.goto(site.url);
  await action('start-test').waitFor();
  assert.deepEqual(JSON.parse(await page.locator('#snapshot').textContent()),draft);
  assert.equal(await page.locator('.mq-intro-main .mq-category').innerText(),'本次测试');
  await shot('intro');
  const names = ['一张会响的地图','开市前的接力','多出来的半拍'];
  for (const attempt of [0,1]) {
    if (attempt) await page.setViewportSize({width:1180,height:820});
    await page.waitForLoadState('networkidle');
    await action(attempt ? 'restart-test' : 'start-test').tap();
    const choices = attempt ? '111111' : '211111';
    for (const [i,choice] of [...choices].entries()) {
      const q = draft.questions[i];
      assert.equal(await page.locator('[data-quiz-heading]').innerText(),q.question);
      await page.locator('[data-option-index="'+(Number(choice)-1)+'"]').tap();
      if (!attempt && i===2) {
        // Wait for the native tap overlay to fade before checking the selected state.
        await page.waitForTimeout(420);
        await shot('third');
      }
      await action('next-question').press('Enter');
    }
    const results = page.locator('[data-result-key]');
    await results.first().waitFor();
    assert.equal(await page.locator('.mq-report-heading .mq-category').innerText(),'本次测试结果');
    const keys = await results.evaluateAll(items=>items.map(item=>item.dataset.resultKey));
    const near = await page.locator('[data-near-key]').evaluateAll(items=>items.map(item=>item.dataset.nearKey));
    assert.deepEqual(keys,attempt ? ['r1','r2','r3'] : ['r1']);
    assert.deepEqual(near,attempt ? [] : ['r2']);
    assert.equal(await page.locator('[data-action=candidate-share],[data-action=candidate-save],[data-action=open-recommend]').count(),0);
    assert.equal(await page.locator('[data-quiz-heading]').innerText(),attempt ? '并列结果' : names[0]);
    for (const key of keys) {
      const box = page.locator('[data-result-key="'+key+'"]');
      assert.equal(await box.locator('[data-report-block=action] p').innerText(),draft.results[key].action);
      const ids = await box.locator('[data-option-id]').evaluateAll(rows=>rows.map(row=>row.dataset.optionId));
      const expected = attempt ? {r1:['q2-o1','q5-o1'],r2:['q3-o1','q4-o1'],r3:['q1-o1','q6-o1']} : {r1:['q1-o2','q2-o1']};
      assert.deepEqual(ids, expected[key]);
    }
    log({choices,keys,near});
    await shot(attempt ? 'tied' : 'near',true);
    if (attempt) {
      assert.deepEqual(await page.locator('[data-action=candidate-report-jump]').allTextContents(),names);
      await page.locator('[data-winner-key="r3"]').press('Enter');
      assert.ok(await page.locator('[data-result-key="r3"]').evaluate(el=>el.contains(document.activeElement)));
      await page.locator('[data-result-key="r3"] [data-action=candidate-report-top]').press('Enter');
      assert.ok(await page.locator('[data-quiz-heading]').evaluate(el=>document.activeElement===el));
    }
  }
  await page.waitForLoadState('networkidle');
  await page.reload();
  await action('start-test').waitFor();
  assert.equal(await page.locator('[data-result-key]').count(),0);
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(await page.context().cookies(),[]);
  await page.waitForLoadState('networkidle');
  await Promise.all(checks);
  assert.deepEqual(errors,[]);
  assert.equal(requests.length,checks.length);
  for (const {path} of files) if (!path.endsWith('favicon.svg')) assert.ok(served.has(path),path);
  log({requests:requests.length,served:Object.fromEntries([...served].sort()),storage:0,reload:'intro',errors,result:'pass'});
} finally { await browser?.close(); await site.close(); }
