// Replay an edit from a blank draft by entering each field in the UI.
// The recipe is read by this driver only. No file is imported until after v2.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const [directory, recipe, out] = process.argv.slice(2);
assert.ok(directory && recipe && out, 'node author.mjs <v32> <rain-radio.json> <new folder>');
const load = path => import(pathToFileURL(resolve(path)));
const { startContentInspector } = await load('scripts/serve-content-inspector.mjs');
const { verifyVersions, parseDraft } = await load('scripts/content-workbench/contract.js');
const { chromium, webkit } = createRequire(join(resolve(process.env.QA_BROWSER_DIR), 'package.json'))('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const log = row => console.log(JSON.stringify(row));
const source = execFileSync('git',['rev-parse','HEAD'],{ encoding:'utf8' }).trim();
const dirty = Boolean(execFileSync('git',['status','--porcelain'],{ encoding:'utf8' }).trim());
const digest = sha(await readFile(join(directory,'internal-manifest.json')));
const sheet = JSON.parse(await readFile(recipe));
assert.equal(sheet.id, 'rain-radio');
const pattern = ['312','123','231','213','132','321'];
const keys = ['r1','r2','r3'];
await mkdir(out);
const site = await startContentInspector({ profile: 'v32', directory });
const errors = [];
let browser;
const field = (page, path) => page.locator('[data-path="' + path + '"]');
async function editor() {
  const page = await browser.newPage({ locale:'zh-CN', viewport:{width:1280,height:800}, reducedMotion:'reduce' });
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {
    const url = new URL(r.url());
    if (url.origin !== site.origin || r.method() !== 'GET') errors.push(url.pathname);
  });
  page.on('response', r => { if (!r.ok()) errors.push(r.status()); });
  await page.goto(site.url);
  const names = ['editor.js','contract.js','runtime.js'];
  const responses = names.map(name => page.waitForResponse(site.origin + '/content-workbench/' + name));
  await page.locator('#open-workbench').press('Enter');
  await page.locator('main.desk').waitFor();
  const served = {};
  for (const [i,response] of (await Promise.all(responses)).entries()) {
    const body = await response.body();
    assert.deepEqual(body, await readFile('scripts/content-workbench/' + names[i]));
    served[names[i]] = sha(body);
  }
  assert.equal(JSON.parse(await page.locator('#data').textContent()).digest,digest);
  log({stage:'open',served});
  return page;
}
async function capture(page,name,fullPage=true) {
  if (engine !== chromium) return;
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(image => image.clientWidth).map(image => image.decode()));
    await new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({path: join(out,name + '.png'), fullPage, animations:'disabled'});
  log({file:name+'.png',viewport:page.viewportSize(),fullPage});
}
async function validate(page,n) {
  await page.click('#validate');
  await page.locator('#feedback').filter({hasText:'结构校验通过'}).waitFor();
  assert.equal(await page.locator('#history option').count(),n);
  assert.equal(await page.locator('#checks p').filter({hasText:'独占最高'}).count(),3);
  assert.equal(await page.locator('#checks .risk').count(),0);
}
async function download(page,n) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  const name = file.suggestedFilename();
  assert.equal(name,'rain-radio-v'+n+'.json');
  const path = join(out,name);
  await file.saveAs(path);
  const raw = await readFile(path);
  const item = parseDraft(raw.toString());
  assert.equal(item.id,sheet.id);
  assert.equal(item.source,null);
  assert.equal(item.revision,n);
  assert.equal(item.rights,'pending');
  assert.equal(item.publication,'pending');
  assert.equal(item.storage,'session-only');
  assert.equal(await verifyVersions(item),true);
  assert.deepEqual(raw,Buffer.from(JSON.stringify(item)));
  await page.locator('#confirm-download').click();
  log({file:name,bytes:raw.length,sha256:sha(raw),versions:item.versions});
  return {path,item};
}
async function preview(page,snapshot,stage,vector,expected) {
  await page.click('#preview');
  const frame = page.locator('#player');
  const act = name => frame.locator('[data-action="'+name+'"]').first();
  await frame.locator('[data-quiz-heading]').waitFor();
  assert.equal(await frame.locator('[data-quiz-heading]').innerText(),sheet.name);
  assert.equal(await frame.locator('.mq-intro-main .mq-category').innerText(),'本次测试');
  await act('start-test').press('Enter');
  for (const [i,choice] of vector.entries()) {
    const row = snapshot.questions[i];
    assert.equal(await frame.locator('[data-quiz-heading]').innerText(),row.question);
    assert.deepEqual(await frame.locator('.mq-option > span:last-child').allTextContents(),row.options.map(o=>o.text));
    await frame.locator('[data-option-index="'+choice+'"]').press('Enter');
    await act('next-question').press('Enter');
  }
  await frame.locator('[data-result-key]').first().waitFor();
  assert.equal(await frame.locator('.mq-report-heading .mq-category').innerText(),'本次测试结果');
  const totals = keys.map(key => vector.reduce((sum,choice,i) => sum + (snapshot.questions[i].options[choice].scores[key] ?? 0),0));
  assert.deepEqual(totals,expected);
  const winners = keys.filter((key,i) => expected[i] === Math.max(...expected));
  const near = keys.filter((key,i) => winners.length === 1 && expected[i] > 0 && expected[i] === Math.max(...expected)-1);
  assert.deepEqual(await frame.locator('[data-result-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),winners);
  assert.deepEqual(await frame.locator('[data-near-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.nearKey)),near);
  for (const key of winners) {
    const result = frame.locator('[data-result-key="'+key+'"]');
    for (const k of ['action','example','strength','limitation']) {
      assert.equal(await result.locator('[data-report-block="'+k+'"] p').innerText(),snapshot.results[key][k]);
    }
  }
  assert.equal(await frame.locator('[data-action=candidate-share],[data-action=candidate-save],[data-action=open-recommend]').count(),0);
  await act('close-modal').press('Enter');
  await page.locator('#editor').waitFor();
  log({stage,revision:snapshot.revision,vector,totals,winners,near});
}
async function isolated(page) {
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(await page.context().cookies(),[]);
  assert.deepEqual(errors,[]);
}
try {
  browser = await engine.launch({executablePath});
  log({source,dirty,engine:engine.name(),version:browser.version(),node:process.version,v32:digest});
  const page = await editor();
  const input = path => field(page,path);
  await page.fill('#new-id',sheet.id);
  await page.click('#blank');
  await input('name').waitFor();
  assert.equal(await page.locator('#history option').count(),0);
  assert.equal(await input('name').inputValue(),'');
  await page.click('#preview');
  await page.locator('#feedback.error').waitFor();
  assert.equal(await page.locator('#session').isVisible(),false);
  for (const k of ['name','summary','purpose','audience','limitations','authorNote','duration']) await input(k).fill(String(sheet[k]));
  for (const k of ['theme','nearScoreGap']) await input(k).selectOption(String(sheet[k]));
  await page.click('#results');
  for (const [i,key] of keys.entries()) {
    if (i > 1) await page.click('#add-result');
    else await page.locator('[data-r="'+key+'"]').click();
    for (const [k,value] of Object.entries(sheet.results[key])) {
      const control = input('results.'+key+'.'+k);
      if (k === 'asset') await control.selectOption(value);
      else await control.fill(value);
    }
  }
  await page.click('#questions');
  assert.equal(await page.locator('[data-q]').count(),0);
  for (const [i,row] of sheet.questions.entries()) {
    await page.click('#add-question');
    const prefix = 'questions.'+i;
    await input(prefix+'.question').fill(row.question);
    await page.click('#add-option');
    for (const [j,option] of row.options.entries()) {
      const path = prefix+'.options.'+j;
      await input(path+'.text').fill(option.text);
      const key = 'r'+pattern[i][j];
      assert.deepEqual(option.scores,{[key]:1});
      await input(path+'.scores.'+key).fill('1');
    }
  }
  await validate(page,1);
  await capture(page,'sixth-question');
  await page.setViewportSize({width:320,height:568});
  await page.locator('#jump-checks').press('Enter');
  await capture(page,'mobile-checks',false);
  await page.locator('#return-validation').press('Enter');
  await page.setViewportSize({width:1280,height:800});
  const v1 = await download(page,1);
  assert.deepEqual(v1.item.results,sheet.results);
  assert.deepEqual(v1.item.questions.map(q=>q.options.map(o=>o.text)),sheet.questions.map(q=>q.options.map(o=>o.text)));
  if (sheet.versions) assert.deepEqual(v1.item,sheet);
  await preview(page,v1.item,'original',[0,0,0,0,0,0],[2,2,2]);
  const changed = 'questions.5.options.0.';
  await input(changed+'text').fill('一滴水落在脚边，对岸的雨声却还没停。');
  await input(changed+'scores.r3').fill('');
  await input(changed+'scores.r1').fill('1');
  await page.click('#results');
  await page.click('[data-r="r1"]');
  await input('results.r1.action').fill('选一扇门。写下开门前后，哪一种声音忽然近了。');
  await validate(page,2);
  const v2 = await download(page,2);
  for (const axis of ['content','scoring','report']) assert.notEqual(v1.item.versions[axis],v2.item.versions[axis]);
  await preview(page,v2.item,'revised',[0,0,0,0,0,0],[3,2,1]);
  await isolated(page);
  await page.close();
  const reload = await editor();
  await reload.locator('#import-file').setInputFiles([v2.path,v1.path]);
  await reload.locator('#feedback').filter({hasText:'当前为草稿 v2'}).waitFor();
  assert.equal(await reload.locator('#history option').count(),2);
  await preview(reload,v2.item,'imported',[0,0,0,0,0,0],[3,2,1]);
  await reload.selectOption('#history','0');
  reload.once('dialog',dialog=>dialog.accept());
  await reload.click('#restore');
  await reload.locator('#feedback').filter({hasText:'已恢复 v1'}).waitFor();
  assert.equal(await reload.locator('#history option').count(),3);
  const v3 = await download(reload,3);
  assert.deepEqual(v3.item,{...v1.item,revision:3});
  await preview(reload,v3.item,'restored',[0,0,0,0,0,0],[2,2,2]);
  await isolated(reload);
  log({result:'pass',requests:'local GET only',storage:0,errors});
} finally {
  await browser?.close();
  await site.close();
}
