import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildInternalCandidate } from '../../scripts/build-internal-candidate.mjs';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';
import { verifyCandidateArtifact } from '../../scripts/build-candidate.mjs';

const qa = createRequire(process.env.QA_BROWSER_DIR ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const {chromium,webkit}=qa('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const evidence = process.env.MQ_INTERNAL_CANDIDATE_EVIDENCE_DIR;
let browser;
let site;
const working = await mkdtemp(join(tmpdir(), 'mindquiz-internal-browser-'));
const artifact = process.argv[2] || join(working, 'internal');
const exercisePath=id=>'/candidate/research/'+id+'/';
const coverage=[
  {name:'desktop',viewport:{width:1440,height:900}},
  {name:'short',viewport:{width:320,height:600},isMobile:true,hasTouch:true},
];
const emit=fields=>console.log(JSON.stringify({ browser:browser.version(), engine:engine.name(), ...fields }));
const forbidden=[
  '/api/user/me','/api/points','/api/orders','/recharge.html','/admin.html','/assets/pay.jpg',
  '/js/data.js','/js/auth.js','/js/api.js','/js/paywall.js','/js/productBigFive.js',
  '/js/productCareerInterests.js','/js/productPairPlan.js','/js/productDecisionChecklist.js',
  exercisePath('big-five'),exercisePath('career-interests'),exercisePath('pair-planning'),exercisePath('decision-checklist'),
  exercisePath('daily-reset-reflection'), exercisePath('study-recall-practice'),
  '/js/productDailyReset.js', '/js/productStudyRecall.js',
  '/internal-manifest.json',
];

async function boundary() {
  const responses=[];
  for(const path of forbidden) {
    const response=await fetch(site.origin+path);
    assert.equal(response.status,404,path);
    responses.push([path,response.status]);
  }
  assert.equal((await fetch(site.origin+'/api/user/me',{method:'POST'})).status,405);
  assert.match((await fetch(site.origin+'/candidate/')).headers.get('content-security-policy'),/connect-src 'none'/);
  assert.equal((await fetch(site.origin+exercisePath('logic-challenge'))).status,200);
  assert.equal((await fetch(site.origin+exercisePath('sequence-memory'))).status,200);
  await assert.rejects(()=>verifyCandidateArtifact(resolve(artifact)));
  emit({test:'internal HTTP and default-profile isolation',forbiddenCount:responses.length,writeDenied:405,defaultVerifierRejectsInternal:true,result:'pass'});
}

const action=(page,name)=>page.locator(`[data-action="${name}"]`).first();
const state=(page,mode,value)=>page.locator(`main[data-${mode}-stage="${value}"]`).waitFor();
const scope=(page,key)=>page.locator(`[data-test-id="${key}"]`);
async function focus(page,selector) {
  await page.waitForFunction(selector=>document.querySelector(selector)===document.activeElement,selector);
}
const sentinel = ['mindquiz.p02-r01.history', '[]'];
async function noLocalData(page, expectedLocal = []) {
  const state=await page.evaluate(async ()=>({
    local:Object.entries(localStorage), session:sessionStorage.length,
    databases:(await indexedDB.databases()).length, cache:(await caches.keys()).length,
  }));
  assert.deepEqual(state,{local:expectedLocal,session:0,databases:0,cache:0});
}
async function picture(page, view, scene) {
  if (evidence) await page.screenshot({path:join(evidence,`${engine.name()}-${view.name}-${scene}.png`)});
}
async function enterPractice(page, click, id, network) {
  await page.goto(site.origin+'/candidate/');
  await page.evaluate(([key,value])=>localStorage.setItem(key,value),sentinel);
  await click(page.locator(`[data-internal-practice="${id}"]`));
  await page.locator('[data-quiz-heading], [data-memory-heading]').first().waitFor();
  const documentRequest = network.lastIndexOf(exercisePath(id));
  assert.ok(documentRequest >= 0, 'Expected a real navigation to the practice document.');
  const practiceRequests = network.slice(documentRequest);
  assert.ok(!practiceRequests.some(path => /productStorage|productHistory/.test(path)), practiceRequests.join(', '));
}
async function noOverflow(page,width) {
  assert.deepEqual(await page.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth]),[width,width]);
}
function clicker(view) { return control=>view.hasTouch?control.tap():control.click(); }

async function returnedToPracticeCard(page, id) {
  const anchor = `mq-practice-${id}`;
  await page.waitForURL(site.origin + '/candidate/#' + anchor);
  await focus(page, '#' + anchor);
  const bounds = await page.locator('#' + anchor).boundingBox();
  assert.ok(bounds && bounds.y >= -1 && bounds.y + bounds.height <= page.viewportSize().height + 1,
    'the originating practice card is fully visible');
}

async function openReportReview(page, click, mode, selector) {
  const button = page.locator(`[data-${mode}-review-start]`);
  if (!await button.count()) return false;
  await click(button);
  await focus(page, selector + '[open] > summary');
  return true;
}

async function catalog(page,click,view, network) {
  await page.goto(site.origin+'/candidate/');
  await page.locator('#test-cards-grid [data-test-id]').first().waitFor();
  const practiceCards = page.locator('#test-cards-grid > a[data-internal-practice]');
  await practiceCards.last().waitFor();
  assert.equal(await page.getByRole('region', { name: '选一个想探索的主题', exact: true }).count(), 1);
  const cards=await page.locator('#test-cards-grid [data-test-id]').evaluateAll(nodes=>nodes.map(e=>e.dataset.testId));
  assert.deepEqual(cards,['spirit-animal','communication-style','happiness-source','ei-person','meeting-role']);
  const extra=await practiceCards.evaluateAll(nodes=>nodes.map(e=>[e.dataset.internalPractice,new URL(e.href).pathname]));
  assert.deepEqual(extra,['logic-challenge','sequence-memory'].map(id=>[id,exercisePath(id)]));
  assert.deepEqual(await practiceCards.locator('.mq-category').allTextContents(), ['认知练习', '认知练习']);
  assert.deepEqual(await practiceCards.locator('.mq-metadata').allTextContents(), ['16 题 · 约 10 分钟', '5 轮 · 不限时']);
  const covers = await practiceCards.locator('img').evaluateAll(images => Promise.all(images.map(async image => {
    await image.decode();
    return [new URL(image.src).pathname, image.naturalWidth, image.naturalHeight, image.alt];
  })));
  assert.deepEqual(covers, extra.map(([id]) => [`/assets/internal-candidate/${id}.webp`, 780, 520, '']));
  assert.equal(network.some(path=>/productMemory|productLogic|internal-logic-entry/.test(path)),false);
  await noOverflow(page,view.viewport.width);
  await picture(page,view,'integrated-catalog');
  await click(scope(page,'spirit-animal').first());
  await focus(page,'[data-quiz-heading]');
  assert.match(await page.locator('#modal-content [data-quiz-heading]').innerText(),/灵魂动物/);
  await click(action(page,'close-modal'));
  await page.locator('#test-modal').waitFor({state:'hidden'});
  await page.waitForURL(site.origin+'/candidate/');
  await noLocalData(page);
  return {weightedCards:cards.length,practiceLinks:extra.length,namedDirectory:true,covers};
}

async function logic(page,click,view, network) {
  await enterPractice(page,click,'logic-challenge',network);
  await focus(page,'#modal-content [data-quiz-heading]');
  assert.match(await page.locator('[data-quiz-heading]').innerText(),/逻辑推理/);
  assert.ok(network.includes('/js/productCorrectness.js'));
  assert.ok(!network.includes('/js/productMemoryController.js'));
  assert.match(await page.locator('#modal-content').innerText(),/不用于 IQ/);
  await noOverflow(page,view.viewport.width);
  await click(action(page,'start-test'));
  await click(action(page,'next-question'));
  assert.match(await page.locator('#candidate-question-error').innerText(),/请先选择/);
  await click(action(page,'close-modal'));
  await page.locator('dialog[open]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('dialog[open]').waitFor({state:'hidden'});
  let picked=[];
  for(let number=1;number<=16;number++) {
    assert.equal(await page.locator('[data-quiz-current]').innerText(),String(number));
    const item=page.locator('#modal-content [data-action="select-option"]').first();
    picked.push(await item.getAttribute('data-option-id'));
    await click(item);
    await click(action(page,'next-question'));
  }
  await page.locator('[data-logic-correct-count]').waitFor();
  assert.equal(await page.locator('[data-logic-correct-count]').innerText(),'4');
  assert.equal(await page.locator('[data-logic-total]').innerText(),'16');
  assert.equal(await page.locator('[data-logic-question]').count(),16);
  assert.equal(await page.locator('[data-action*="share"],[data-action*="draft"],[data-action*="save"]').count(),0);
  await noLocalData(page,[sentinel]);
  await picture(page,view,'logic-report');
  const reviewFocused = await openReportReview(page, click, 'logic', '[data-logic-question]');
  await page.reload();
  await action(page,'start-test').waitFor();
  assert.equal(await page.locator('[data-logic-correct-count]').count(),0);
  await click(action(page,'close-modal'));
  await returnedToPracticeCard(page, 'logic-challenge');
  return {picked:picked.length,correct:4,reviewFocused,reloadedIntro:true,returned:true};
}

async function memory(page,click,view,network) {
  await enterPractice(page,click,'sequence-memory',network);
  await focus(page,'[data-memory-heading]');
  assert.ok(network.includes('/js/productMemoryController.js'));
  assert.ok(!network.includes('/js/productCorrectness.js'));
  await noOverflow(page,view.viewport.width);
  await click(action(page,'memory-begin'));
  const sequences=['649','397','5817','75213','86624'];
  for(const digits of sequences) {
    await state(page,'memory','study');
    const shown=(await page.locator('[data-memory-stimulus] [data-memory-value]').allTextContents()).join('');
    assert.equal(shown,digits);
    await click(action(page,'memory-cover'));
    await state(page,'memory','recall');
    assert.equal(await page.locator('[data-memory-stimulus]').count(),0);
    for(const digit of digits) await click(page.locator(`[data-digit="${digit}"]`));
    await click(action(page,'memory-submit'));
    await state(page,'memory','feedback');
    await click(action(page,'memory-next'));
  }
  await state(page,'memory','summary');
  assert.equal(await page.locator('[data-memory-exact-rounds]').innerText(),'5');
  assert.equal(await page.locator('[data-memory-correct-positions]').innerText(),'20');
  assert.equal(await page.locator('[data-memory-review]').count(),5);
  assert.equal(await page.locator('[data-action*="share"],[data-action*="draft"],[data-action*="save"]').count(),0);
  await noLocalData(page,[sentinel]);
  await picture(page,view,'memory-report');
  const reviewFocused = await openReportReview(page, click, 'memory', '[data-memory-review]');
  await click(action(page,'memory-exit'));
  await returnedToPracticeCard(page, 'sequence-memory');
  await page.goBack().catch(()=>null);
  await state(page,'memory','intro');
  assert.equal(await page.locator('[data-memory-exact-rounds]').count(),0);
  return {rounds:5,positions:20,reviewFocused,backToFreshIntro:true};
}

let failures=0;
try {
  if (evidence) await mkdir(evidence,{recursive:true});
  if (!process.argv[2]) await buildInternalCandidate(artifact);
  site = await startInternalCandidate(artifact);
  browser = await engine.launch({headless:true,executablePath});
  await boundary();
  for(const view of coverage) {
    for(const [test,run] of Object.entries({catalog,logic,memory})) {
      const {name,...options}=view;
      const context=await browser.newContext({...options,reducedMotion:'reduce'});
      const page=await context.newPage();
      page.setDefaultTimeout(7000);
      const errors=[],network=[],violations=[];
      page.on('pageerror',error=>errors.push(error.message));
      await context.route('**/*', route=>{
        const req=route.request();
        const url=new URL(req.url());
        network.push(url.pathname);
        if(url.origin!==site.origin || req.method()!=='GET' || url.pathname.startsWith('/api/')) {
          violations.push([req.method(),req.url()]);
          return route.abort();
        }
        return route.continue();
      });
      try {
        const proof=await run(page,clicker(view),view,network);
        assert.deepEqual(errors,[]);
        assert.deepEqual(violations,[]);
        assert.deepEqual(await context.cookies(),[]);
        emit({test,name,network:[...new Set(network)],...proof,result:'pass'});
      } catch(error) {
        ++failures;
        emit({test,name,error:error.message,url:page.url(),errors,violations,network,result:'fail'});
      } finally { await context.close(); }
    }
  }
  emit({test:'summary',failures});
  if(failures) process.exitCode=1;
} finally {
  await browser?.close();
  await site?.close();
  await rm(working,{recursive:true,force:true});
}
