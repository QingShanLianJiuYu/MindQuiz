// Use a verified five-item artifact. Option numbers below are display positions.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root, output, requested] = process.argv.slice(2);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = await readFile(resolve(root, 'artifact-manifest.json'));
const files = new Map(JSON.parse(manifest).files.map(row => ['/' + row.path, row.sha256]));
const { startCandidateArtifact } = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const site = requested ? { url: requested, origin: new URL(requested).origin } : await startCandidateArtifact({root});
assert.match(site.url, /^http:\/\/127\.0\.0\.1:\d+\/candidate\/$/);
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? 'webkit' : 'chromium';
const pw = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const browser = await pw[engine].launch({ executablePath: process.env['MQ_' + engine.toUpperCase() + '_EXECUTABLE'] });
const print = row => console.log(JSON.stringify(row));
const checks = [
  ['spirit-animal','1222223241',8,'wolf'],
  ['spirit-animal','2241314113',8,'wolf'],
  ['spirit-animal','3421422313',7,'fox'],
  ['spirit-animal','1222223141',10,'owl'],
  ['happiness-source','344134',8,'relational serenity'],
  ['meeting-role','11111',1,'framing alternatives verification coordination handoff'],
  ['communication-style','111112',7,'direct expressive amiable'],
  ['ei-person','1114331',3,'solo','familiar open'],
  ['spirit-animal','1111113311',8,'bear'],
  ['spirit-animal','1113113424',8,'bear'],
  ['spirit-animal','3231314444',7,'fox'],
];
const matched = new Map(), pending = [], errors = [];
await mkdir(output, {recursive:true});
try {
  const page = await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(90000);
  page.on('pageerror', e=>errors.push(e.message));
  page.on('response', r => {
    const u = new URL(r.url());
    if (u.origin !== site.origin || !r.ok()) errors.push([u.pathname, r.status()]);
    if (files.has(u.pathname) && /\.(js|css)$/.test(u.pathname)) {
      pending.push(r.body().then(data=>matched.set(u.pathname,digest(data))));
    }
  });
  const modal = page.locator('#modal-content');
  const action = name => modal.locator('[data-action="'+name+'"]').first();
  async function checkLayout() {
    const boxes = await modal.evaluate(async el=>{
      await document.fonts.ready;
      await Promise.all([...el.querySelectorAll('img')].filter(i=>i.clientWidth).map(i=>i.decode()));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      return [el,...el.querySelectorAll('article,summary,h2,h3,h4,.mq-report-block,.mq-evidence-list,.mq-winner-list,.mq-report-heading')]
        .filter(e=>e.clientWidth && e.scrollWidth > e.clientWidth + 1)
        .map(e=>[e.className,e.scrollWidth,e.clientWidth]);
    });
    assert.deepEqual(boxes, []);
  }
  async function shot(name) {
    await checkLayout();
    await page.screenshot({path:resolve(output,name+'.png'),animations:'disabled'});
  }
  print({engine,version:browser.version(),manifest:digest(manifest)});
  await page.goto(site.url);
  await page.locator('#tests-section .mq-test-card, #tests-section [data-test-id], #tests-section .mq-card').first().waitFor();
  for(const [width,height] of [[1280,800],[768,1024],[375,812]]) {
    await page.setViewportSize({width,height});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    await page.screenshot({path:resolve(output,'home-'+width+'.png'), fullPage:true, animations:'disabled'});
  }
  for (const [id,answer,score,keys,near=''] of checks) {
    await page.setViewportSize({width:390,height:844});
    await page.goto(site.url+'tests/'+id+'/');
    await action('start-test').waitFor();
    if(answer==='1222223241') await shot('intro');
    await action('start-test').press('Enter');
    if(answer==='1222223241') { await action('next-question').waitFor(); await shot('question'); }
    for (const digit of answer) {
      await page.keyboard.press(digit);
      assert.equal(await modal.locator('button[aria-pressed=true]').getAttribute('data-option-index'),String(+digit-1));
      await action('next-question').press('Enter');
    }
    const entries = modal.locator('[data-result-key]');
    await entries.first().waitFor();
    assert.equal((await entries.evaluateAll(rows=>rows.map(x=>x.dataset.resultKey))).join(' '), keys);
    assert.equal((await modal.locator('[data-near-key]').evaluateAll(rows=>rows.map(x=>x.dataset.nearKey))).join(' '),near);
    await checkLayout();
    const named = checks.map(row => row[1]);
    await shot(answer);
    if(['1222223241','2241314113','3421422313','1111113311','1113113424'].includes(answer)) {
      for (const [width,height] of (answer==='1222223241'?[[1280,800],[768,1024],[375,812]]:[[375,812]])) {
        await page.setViewportSize({width,height});
        await checkLayout();
        await entries.first().screenshot({path:resolve(output,answer+'-read-'+width+'.png'),animations:'disabled'});
      }
    }
    print({answer,body:await entries.allInnerTexts()});
    for (const node of await modal.locator('[data-result-key],[data-near-key]').all()) {
      const top = await node.getAttribute('data-result-key');
      if(top) {
        assert.match(await node.locator('.mq-score-note').innerText(),new RegExp(' '+score+' 分'));
        const actionText = await node.locator('[data-report-block=action] p').innerText();
        assert.ok(actionText.length > 6);
        await node.locator('.mq-context summary').press('Enter');
        await node.locator('[data-report-block=limitation]').waitFor();
      }
      const details = node.locator('.mq-breakdown');
      assert.ok(!await details.evaluate(e=>e.open));
      await details.locator('summary').press('Enter');
      const lines = await details.locator('li b').allTextContents();
      assert.equal(lines.reduce((n,line)=>n+Number(line.match(/\+(\d+)/)[1]),0),top?score:score-1);
      if (answer==='3421422313') {
        assert.deepEqual(lines,['辅分 +2','辅分 +2','辅分 +1','辅分 +1','辅分 +1']);
        assert.match(await details.innerText(),/没有一题给这个方向主分/);
      }
      if (answer==='3421422313') assert.match(await details.innerText(),/题库预设的关联/);
    }
    await checkLayout();
    if (answer==='3421422313') {
      await page.setViewportSize({width:1366,height:768});
      await checkLayout();
      const height=await modal.evaluate(m=>m.scrollHeight);
      await page.setViewportSize({width:1366,height});
      await modal.evaluate(m=>m.scrollTop=0);
      await shot('fox-expanded');
      assert.ok(await modal.evaluate(m=>m.scrollHeight<=m.clientHeight+1));
      print({expanded:[1366,height]});
    }
    if (named.includes(answer)) {
      await page.setViewportSize({width:320,height:568});
      await page.evaluate(()=>document.documentElement.style.fontSize='200%');
      await modal.evaluate(m=>m.scrollTop=0);
      await checkLayout();
      if(answer==='11111') {
        await modal.locator('[data-action=candidate-report-jump]').last().press('Enter');
        assert.equal(await page.evaluate(()=>document.activeElement.closest('article')?.dataset.resultKey),'handoff');
        await shot('large-tie');
        await action('candidate-report-top').press('Enter');
        await action('candidate-report-actions').press('Enter');
        assert.ok(await action('candidate-share').evaluate(btn=>btn===document.activeElement));
      }
    }
    print({id,answer,score,keys,near,pass:true});
  }
  await Promise.all(pending);
  for (const path of ['/js/candidate-entry.js','/js/productContent.js','/js/productView.js','/js/quizModal.js','/css/product-candidate.css']) {
    assert.ok(matched.has(path),path);
  }
  for(const [path,sha] of matched) assert.equal(sha,files.get(path));
  assert.deepEqual(errors,[]);
  print({matched:Object.fromEntries(matched),errors});
} finally {await browser.close();await site.close?.();}
