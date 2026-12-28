import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

// Run from the verified product checkout. Supply v32, five and a new output directory.
const [v32, five, out] = process.argv.slice(2);
assert.ok(out && process.env.QA_BROWSER_DIR);
const load = path => import(pathToFileURL(resolve(path)));
const {startContentInspector} = await load('scripts/serve-content-inspector.mjs');
const {startCandidateArtifact} = await load('scripts/serve-candidate-artifact.mjs');
const {toTest,verifyVersions,versionDraft} = await load('scripts/content-workbench/contract.js');
const {TestEngine} = await load('js/tests.js');
const {getCandidateTest} = await load('js/productContent.js');
const playwright = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT==='1' ? playwright.webkit : playwright.chromium;
const sha = bytes=>createHash('sha256').update(bytes).digest('hex');
const source = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const digest = sha(await readFile(join(v32,'internal-manifest.json')));
const log = fields=>console.log(JSON.stringify(fields));
const original = getCandidateTest('communication-style');
assert.deepEqual(original.versions,{content:'communication-style-p02-r01-content-v1',
  scoring:'p02-r01-weighted-highest-ties-v1',report:'communication-style-p02-r02-report-v5'});
const vector = [0,0,0,0,0,1];
const keys = ['direct','analytical','expressive','amiable'];
const id = 'studio-check';
const edits = {question:'周末的郊游赶上下雨。群里有人问接下来怎么办，你会先回哪一句？',
  option:'我先找一家附近的店，大家想坐着聊会儿还是早点回家？',
  action:'碰到临时下雨，可以先问同行的人想歇歇还是回家，再定集合地点。'};
const screenshots = join(out,'screenshots');
await mkdir(out);
await mkdir(screenshots);
const browser = await engine.launch({executablePath:engine===playwright.webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE});
function ownerSite(url,route) {
  const u = new URL(url);
  assert.equal(u.hostname,'127.0.0.1');
  assert.equal(u.protocol,'http:');
  assert.equal(u.pathname,route);
  return {url,origin:u.origin,async close(){}};
}
const site = process.env.MQ_EDITOR_URL ? ownerSite(process.env.MQ_EDITOR_URL,'/content-inspector/') : await startContentInspector({profile:'v32',directory:v32});
const product = process.env.MQ_FIVE_URL ? ownerSite(process.env.MQ_FIVE_URL,'/candidate/') : await startCandidateArtifact({root:five});
log({source,engine:engine.name(),version:browser.version(),node:process.version,digest,keys,vector:vector.map(i=>i+1)});
const errors = [];
const viewport = {width:1366,height:768};
async function pageAt(url) {
  const page = await browser.newPage({viewport,locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  page.on('pageerror', error=>errors.push(error.message));
  page.on('request', request=>{
    const r = new URL(request.url());
    if (r.origin!==new URL(url).origin||request.method()!=='GET'||r.pathname.startsWith('/api/')) errors.push(r.pathname);
  });
  page.on('response',r=>{if(!r.ok()) errors.push(r.status())});
  await page.goto(url);
  return page;
}
async function capture(page,name){
  if (engine!==playwright.chromium) return;
  await page.mouse.move(1,1);
  await page.evaluate(async()=>{
    scrollTo(0,0);
    await document.fonts.ready;
    await Promise.all(Array.from(document.images).filter(img=>img.getClientRects().length).map(img=>img.decode()));
  });
  const size = await page.evaluate(()=>[innerWidth,innerHeight,document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
  assert.ok(size[2]<=size[0]);
  const file=name+'-'+size[0]+'.png';
  await page.screenshot({path:join(screenshots,file),fullPage:true});
  log({file,size,sha256:sha(await readFile(join(screenshots,file)))});
}
async function exportDraft(page,rev){
  const [file] = await Promise.all([page.waitForEvent('download'),page.click('#export')]);
  assert.equal(file.suggestedFilename(),id+'-v'+rev+'.json');
  const path=join(out,file.suggestedFilename());
  await file.saveAs(path);
  const bytes = await readFile(path);
  const item = JSON.parse(bytes);
  assert.equal(await verifyVersions(item),true);
  assert.deepEqual([item.id,item.revision,item.source.id,item.scope,item.storage,item.publication,item.rights],
    [id,rev,original.id,'draft-only','session-only','pending','pending']);
  assert.deepEqual(item.source.versions,original.versions);
  await page.click('#confirm-download');
  log({export:file.suggestedFilename(),sha256:sha(bytes),versions:item.versions});
  return {item,path};
}
async function play(page,stage,draft,changed=false){
  const test=draft?toTest(draft):original;
  const expected = [7,3,7,changed?8:7];
  const winners = changed?['amiable']:['direct','expressive','amiable'];
  const totals=keys.map(k=>test.questions.reduce((n,q,i)=>n+(q.options[vector[i]].scores[k]??0),0));
  assert.deepEqual(totals,expected);
  const scorer=new TestEngine();
  scorer.startTest(test);
  vector.forEach((answer,i)=>assert.equal(scorer.selectAnswer(i,answer),true));
  const result=scorer.calculateResult();
  assert.deepEqual(keys.map(k=>result.allScores.find(row=>row.key===k).score),totals);
  const target = page.locator(draft?'#player':'#modal-content');
  if(draft) await page.click('#preview');
  await target.locator('[data-action=start-test]').click();
  for(const [i,n] of vector.entries()){
    assert.equal(await target.locator('[data-quiz-heading]').innerText(),test.questions[i].question);
    const selection = target.locator('[data-option-index="'+n+'"]');
    assert.equal(await selection.locator('span:last-child').textContent(),test.questions[i].options[n].text);
    await selection.click();
    await target.locator('[data-action=next-question]').press('Enter');
  }
  await target.locator('[data-result-key]').first().waitFor();
  assert.deepEqual(await target.locator('[data-result-key]').evaluateAll(rows=>rows.map(row=>row.dataset.resultKey)),winners);
  const action = await target.locator('[data-result-key=amiable] [data-report-block=action] p').innerText();
  // A v5 live report uses the only listening primary in 111112. Edited
  // workbench copies and the historical journey use the authored action.
  if (!draft) {
    assert.equal(test.versions.report, 'communication-style-p02-r02-report-v5');
    assert.equal(await target.locator('[data-result-key=amiable] .mq-result-headline').innerText(),
      '第 4 题，你先问对方最担心什么。');
    assert.equal(test.questions[3].options[0].id, 'C-04-A');
    assert.equal(action, '这件事现在最让你担心的是什么？我们一起看看能怎么改。');
    assert.notEqual(action, test.results.amiable.action);
  } else assert.equal(action, test.results.amiable.action);
  if(draft) {
    assert.equal(await page.locator('[data-action=candidate-share],[data-action=candidate-save]').count(),0);
    await target.locator('[data-action=close-modal]').first().click();
    await page.locator('#editor').waitFor();
  }
  log({stage,totals,winners,action});
}
async function editor(){
  const page=await pageAt(site.url);
  const paths = ['editor.js','editor.css','runtime.js'];
  const assets = paths.map(path=>page.waitForResponse(site.origin+'/content-workbench/'+path));
  await page.locator('#open-workbench').press('Enter');
  const hashes = {};
  for (const [i,response] of (await Promise.all(assets)).entries()){
    const data=await response.body();
    assert.deepEqual(data,await readFile('scripts/content-workbench/'+paths[i]));
    hashes[paths[i]]=sha(data);
  }
  log({assets:hashes});
  await page.locator('main.desk').waitFor();
  assert.equal(JSON.parse(await page.locator('#data').textContent()).digest,digest);
  return page;
}
try {
  const base = await pageAt(product.origin+'/candidate/tests/communication-style/');
  await play(base,'five');
  await base.close();
  const page=await editor();
  await page.selectOption('#source',original.id);
  await page.fill('#new-id',id);
  await page.click('#copy');
  await page.locator('#preview').waitFor();
  await capture(page,'workbench');
  const v1=await exportDraft(page,1);
  await play(page,'copy',v1.item);
  const field = path=>page.locator('[data-path="'+path+'"]');
  await page.click('#questions');
  await field('questions.0.question').fill(edits.question);
  await field('questions.0.options.0.text').fill(edits.option);
  const score=field('questions.0.options.0.scores.amiable');
  assert.equal(await score.inputValue(),'1');
  await score.fill('10');
  await page.click('#validate');
  await page.locator('#feedback.error').waitFor();
  assert.equal(await score.getAttribute('aria-invalid'),'true');
  assert.equal(await page.locator('#history option').count(),1);
  await score.fill('2');
  await page.click('#results');
  await page.click('[data-r=amiable]');
  await field('results.amiable.action').fill(edits.action);
  await page.click('#validate');
  await page.locator('#feedback').filter({hasText:'结构校验通过'}).waitFor();
  assert.equal(await page.locator('#checks p').filter({hasText:'已证明可达'}).count(),4);
  await page.click('#questions');
  if(engine===playwright.chromium){
    for(const [width,height] of [[1280,800],[768,1024],[375,812],[320,568]]){
      await page.setViewportSize({width,height});
      await capture(page,'weights');
    }
    await page.setViewportSize(viewport);
  }
  const expected=structuredClone(v1.item);
  expected.revision=2;
  expected.questions[0].question=edits.question;
  expected.questions[0].options[0].text=edits.option;
  expected.questions[0].options[0].scores.amiable=2;
  expected.results.amiable.action=edits.action;
  const edited=await versionDraft(expected);
  await play(page,'edit',edited,true);
  const v2=await exportDraft(page,2);
  for(const axis of ['content','report','scoring']) assert.notEqual(v1.item.versions[axis],v2.item.versions[axis]);
  assert.deepEqual(v2.item,edited);
  await page.close();
  const incoming=await editor();
  assert.equal(await incoming.locator('#draft').isVisible(),false);
  await incoming.locator('#import-file').setInputFiles([v2.path,v1.path]);
  await incoming.locator('#feedback').filter({hasText:'当前为草稿 v2'}).waitFor();
  assert.equal(await incoming.locator('#history option').count(),2);
  await play(incoming,'import',v2.item,true);
  await incoming.selectOption('#history','0');
  incoming.once('dialog',dialog=>dialog.accept());
  await incoming.click('#restore');
  await incoming.locator('#feedback').filter({hasText:'已恢复 v1'}).waitFor();
  assert.equal(await incoming.locator('#history option').count(),3);
  const v3=await exportDraft(incoming,3);
  assert.deepEqual(v3.item,{...v1.item,revision:3});
  await play(incoming,'restore',v3.item);
  assert.deepEqual(await incoming.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(await incoming.context().cookies(),[]);
  assert.deepEqual(errors,[]);
  log({result:'pass',invalidWeightBlocked:true,originalVersions:v1.item.source.versions,restoredVersion:3,errors});
} finally {
  await browser.close();
  await site.close();
  await product.close();
}
