import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const source = resolve(process.argv[2]);
const staged = resolve(process.argv[3]);
const api = path => import(pathToFileURL(resolve(source,path)));
const { allTests } = await api('js/data.js');
const { getCandidateTest, listCandidateTests } = await api('js/productContent.js');
const { TestEngine } = await api('js/tests.js');
const { startProductCandidate } = await api('scripts/serve-product-candidate.mjs');
const { routeBrowserAsset } = await api('tests/ci/browser-assets.mjs');
const require = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium } = require('playwright');
const ids = ['mbti-simple','ghibli-character','work-animal','company-fit','ei-person'];
const log = value => console.log(JSON.stringify(value));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const registry = new Map(allTests.map(test=>[test.id,test]));
assert.equal(registry.size,30);
const dataBytes = await readFile(resolve(source,'js/data.js'));
assert.deepEqual(dataBytes,await readFile(resolve(staged,'js/data.js')));
const candidate = await startProductCandidate({root:source,enableDecisionChecklist:true});
const stagedFiles = new Set(['index.html','favicon.svg','css/style.css',
  'js/api.js','js/auth.js','js/authModal.js','js/components.js','js/confetti.js','js/data.js',
  'js/history.js','js/main.js','js/payChannel.js','js/paywall.js','js/share.js','js/tests.js',
  'js/userCenter.js','js/whimsy.js']);
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.svg':'image/svg+xml' };
const server = createServer(async (request,response) => {
  const file = request.url === '/' ? 'index.html' : request.url.slice(1);
  if (!stagedFiles.has(file)) { response.writeHead(404); response.end(); return; }
  response.writeHead(200,{'Content-Type':mime[extname(file)]});
  response.end(await readFile(resolve(staged,file)));
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});

try {
  const requests = [await fetch(candidate.origin+'/js/data.js'),await fetch(origin+'/js/data.js')];
  for (const response of requests) {
    assert.equal(response.status,200);
    assert.equal(sha(Buffer.from(await response.arrayBuffer())),sha(dataBytes));
  }
  const candidatePage = await browser.newPage();
  const moduleLoads = [];
  candidatePage.on('response',response => {
    if (response.url() === candidate.origin+'/js/data.js') moduleLoads.push(response.status());
  });
  await candidatePage.goto(candidate.url);
  await candidatePage.waitForFunction(() => document.querySelector('body.mq-product'));
  assert.deepEqual(moduleLoads,[200]);
  const socialEntry = candidatePage.locator('.mq-test[data-test-id="ei-person"]');
  await socialEntry.waitFor();
  assert.ok((await socialEntry.innerText()).includes(getCandidateTest('ei-person').name));
  const inheritedKeywords = await candidatePage.locator('meta[name="keywords"]').getAttribute('content');
  assert.match(inheritedKeywords,/MBTI/);
  for (const id of ids.slice(0,-1)) assert.equal(await candidatePage.locator(`[data-test-id="${id}"]`).count(),0);
  assert.deepEqual(listCandidateTests().map(test=>test.id).filter(id=>ids.includes(id)),['ei-person']);
  for (const id of ids.slice(0,-1)) {
    const response = await candidatePage.goto(candidate.origin+'/candidate/tests/'+id);
    assert.equal(response.status(),200);
    await candidatePage.waitForFunction(() => document.querySelector('body.mq-product'));
    await candidatePage.getByRole('heading',{name:'没有找到这个测试'}).waitFor();
    assert.equal(await candidatePage.locator('#modal-content [data-action="start-test"]').count(),0,id);
  }
  log({kind:'distribution',catalogCount:registry.size,candidateCount:listCandidateTests().length,
    candidateNamedLegacyCount:0,inheritedCandidateKeywordsIncludeMbti:true,namedCandidateDirectRoutes:4,namedCandidateDirectRoutesRecoveryOnly:4,
    stagedLegacyHttp:200,loopbackCandidateModuleHttp:200,loopbackCandidateAutomaticallyFetched:200,
    identicalBytes:true,sha256:sha(dataBytes),sourceBytes:dataBytes.length});
  await candidatePage.close();

  for (const [index,id] of ids.entries()) {
    const test = registry.get(id);
    // Deterministic synthetic answers, independently replayed by the actual engine.
    const engine = new TestEngine();
    engine.startTest(test);
    test.questions.forEach((_,position)=>engine.selectAnswer(position,0));
    const expected = engine.calculateResult();
    const mobile=index%2===1;
    const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},
      isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
    const page=await context.newPage();
    const pageErrors=[];
    page.on('pageerror',error=>pageErrors.push(error.message));
    await page.addInitScript(() => {
      const original = CanvasRenderingContext2D.prototype.fillText;
      window.auditShareDrawing = [];
      window.auditMatchAnimation = [];
      new MutationObserver(mutations => {
        for (const mutation of mutations) {
          if (!mutation.target.classList?.contains('ring-value')) continue;
          window.auditMatchAnimation.push(Number.parseInt(mutation.target.textContent,10));
        }
      }).observe(document,{subtree:true,childList:true});
      CanvasRenderingContext2D.prototype.fillText = function(value,...options) {
        if (this.canvas.width === 400*devicePixelRatio && this.canvas.height === 560*devicePixelRatio) {
          window.auditShareDrawing.push(String(value));
        }
        return original.call(this,value,...options);
      };
    });
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if (url.hostname==='localhost'&&url.port==='3001'&&url.pathname==='/api/user/me') {
        return route.fulfill({status:401,contentType:'application/json',
          headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Credentials':'true'},
          body:JSON.stringify({code:401,message:'CI guest'})});
      }
      return routeBrowserAsset(route,origin);
    });
    await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
    const card=page.locator('.test-card[data-test-id="'+id+'"]');
    assert.ok((await card.innerText()).includes(test.name));
    await card.locator('.start-btn').click();
    const modal=page.locator('#modal-content');
    assert.ok((await modal.innerText()).includes(test.description));
    await modal.locator('[data-action="start-test"]').click();
    for(const question of test.questions) {
      await page.waitForFunction(prompt=>document.querySelector('#modal-content h3')?.textContent.trim()===prompt,question.question.trim(),{timeout:10000});
      await modal.locator('[data-action="select-option"][data-option-index="0"]').click();
    }
    await modal.locator('.result-emoji').waitFor({state:'visible',timeout:15000});
    assert.ok((await modal.locator('.result-type').innerText()).includes(expected.name));
    await modal.locator('.match-ring.counting').waitFor({state:'visible'});
    await modal.locator('.match-ring.counting').waitFor({state:'hidden'});
    assert.equal((await modal.locator('.ring-value').innerText()),expected.matchPercent+'%');
    const maxDisplayed=await page.evaluate(()=>Math.max(...window.auditMatchAnimation));
    assert.equal((await modal.locator('.ring-label').innerText()),'匹配度');
    const report=await modal.locator('.result-container').innerText();
    assert.ok(report.includes(expected.profile));
    const record=await page.evaluate(async id=>(await import('/js/history.js')).getCompletedTest(id),id);
    assert.equal(record.resultKey,expected.key);
    assert.equal(record.resultName,expected.name);
    await modal.locator('[data-action="generate-share"]').click();
    const share=modal.locator('#share-card-area');
    const downloadWait=page.waitForEvent('download');
    await share.getByRole('button',{name:'保存图片'}).click();
    const download=await downloadWait;
    const bytes=await readFile(await download.path());
    assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10]);
    const words=await page.evaluate(()=>window.auditShareDrawing);
    assert.ok(words.includes(test.name),test.name);
    assert.ok(words.includes(expected.name),expected.name);
    const paragraphs=words.slice(4,10).join('');
    assert.ok(paragraphs.includes(expected.description.slice(0,15)));
    assert.deepEqual(pageErrors,[]);
    const specific = {
      'mbti-simple':['MBTI精简人格测试','天生的舒适感','探索者'],
      'ghibli-character':['你是哪种宫崎骏角色？','最契合','《龙猫》','龙猫','治愈者','《幽灵公主》','珊','《风之谷》','娜乌西卡'],
      'work-animal':['Belbin','最佳定位','狮子型','天生具有领导气质'],
      'company-fit':['OCAI','创新型公司','你最适合','科技、互联网或创业公司'],
      'ei-person':['E人（外向型）','10%','20分钟'],
    }[id];
    log({kind:'legacy-report-and-png',id,viewport:mobile?'390x844':'1440x900',vector:'A'.repeat(test.questions.length),
      results:Object.keys(test.results),winner:{key:expected.key,name:expected.name},historyKeys:Object.keys(record),
      legacyMethod:expected.matchPercent,animationPeakDisplayedPercent:maxDisplayed,reportRare:/罕见/.test(report),
      renderClaims:specific.filter(word=>report.includes(word)),
      testIntroClaims:specific.filter(word=>test.description.includes(word)),
      png:{bytes:bytes.length,sha256:sha(bytes),testTitle:true,resultName:true,resultCopy:true,
        legacyMatchRingDrawn:words.includes(expected.matchPercent+'%'),profileDrawn:words.join('').includes(expected.profile),
        excerpts:specific.filter(word=>words.join('').includes(word))}});
    await context.close();
  }
} finally {
  await browser.close();
  await candidate.close();
  await new Promise(done=>server.close(done));
}
