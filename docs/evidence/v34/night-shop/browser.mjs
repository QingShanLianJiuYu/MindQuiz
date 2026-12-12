import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { intro, scenes, shops } from './copy.mjs';

const [source, directory, out] = process.argv.slice(2);
assert.ok(source && directory && out, 'Usage: node browser.mjs <26763b0 source> <C directory> <output>');
const { startContentInspector } = await import(pathToFileURL(resolve(source,'scripts/serve-content-inspector.mjs')));
const { chromium, webkit } = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const { keys, rows, order, vectors, counts } = JSON.parse(await readFile(new URL('./mapping.json', import.meta.url)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const log = (event, details) => console.log(JSON.stringify({ event, engine:engine.name(), ...details }));
await mkdir(out, { recursive:true });
const shot = (page, name) => page.screenshot({ path:join(out, name + '.png'), animations:'disabled' });
const click = (page, selector) => page.locator(selector).click();
const field = (page, path) => page.locator('[data-path="' + path + '"]');
const fill = (page, path, value) => field(page,path).fill(String(value));
const select = (page, path, value) => field(page,path).selectOption(String(value));

async function compose(page) {
  await page.locator('#new-id').fill('night-shop');
  await click(page,'#blank');
  await click(page,'#basics');
  for (const [key, text] of Object.entries(intro)) {
    if (key === 'theme' || key === 'nearScoreGap') await select(page,key,text);
    else await fill(page,key,text);
  }
  await click(page,'#results');
  await click(page,'#add-result');
  await click(page,'#add-result');
  for (const key of keys) {
    await click(page,'[data-r="'+key+'"]');
    for (const [part, text] of Object.entries(shops[key])) {
      const path = 'results.' + key + '.' + part;
      if (part === 'asset') await select(page,path,text);
      else await fill(page,path,text);
    }
  }
  await click(page,'#questions');
  for (const [i,[question,...options]] of scenes.entries()) {
    await click(page,'#add-question');
    const path = 'questions.' + i;
    await fill(page,path+'.question',question);
    await click(page,'#add-option');
    await click(page,'#add-option');
    for (const [j,option] of options.entries()) {
      const base = path+'.options.'+j;
      await fill(page,base+'.text',option);
      await fill(page,base+'.scores.r'+rows[i][j],1);
    }
  }
  await shot(page,'q7');
  await click(page,'#validate');
  await page.locator('#feedback').filter({ hasText:'结构校验通过' }).waitFor();
  const reach = await page.locator('#checks p').filter({ hasText:'已证明可达' }).allTextContents();
  assert.equal(reach.length,4);
  log('validated',{status:await page.locator('#status').innerText(),reach});
  await page.locator('#checks').scrollIntoViewIfNeeded();
  await shot(page,'validated');
}

async function download(page) {
  const [item] = await Promise.all([page.waitForEvent('download'),click(page,'#export')]);
  const bytes = await readFile(await item.path());
  await click(page,'#confirm-download');
  return bytes;
}

// Recalculate from the actual UI download without calling any scoring function.
function verify(draft) {
  assert.equal(draft.id,'night-shop');
  assert.equal(draft.source,null);
  assert.equal(draft.revision,1);
  assert.deepEqual([draft.scope,draft.storage,draft.rights,draft.publication],
    ['draft-only','session-only','pending','pending']);
  assert.deepEqual(Object.fromEntries(Object.keys(intro).map(k=>[k,draft[k]])),intro);
  assert.deepEqual(Object.keys(draft.results),keys);
  assert.deepEqual(Object.values(draft.results).map(x=>x.name),order);
  assert.deepEqual(draft.results,shops);
  assert.equal(draft.questions.length,7);
  for (const [i, question] of draft.questions.entries()) {
    assert.equal(question.id,'q'+(i+1));
    assert.deepEqual([question.question,...question.options.map(o=>o.text)],scenes[i]);
    assert.deepEqual(question.options.map(o=>o.scores),[...rows[i]].map(n=>({['r'+n]:1})));
  }
  const sum = letters => keys.map(k=>draft.questions.reduce((total,q,i)=>
    total+(q.options['ABCD'.indexOf(letters[i])].scores[k]??0),0));
  const highest = scores => keys.filter((k,i)=>scores[i]===Math.max(...scores));
  for (const [letters, scores, winners] of vectors) {
    assert.deepEqual(sum(letters),scores);
    assert.deepEqual(highest(scores),winners);
  }
  const actual = {r1:0,r2:0,r3:0,r4:0,two:0,three:0};
  for (let i=0;i<4**7;i++) {
    const letters = Array.from({length:7},(_,j)=>'ABCD'[(i>>(2*j))&3]).join('');
    const scores=sum(letters);
    assert.equal(scores.reduce((a,b)=>a+b,0),7);
    const winners=highest(scores);
    actual[winners.length===1?winners[0]:winners.length===2?'two':'three']++;
  }
  assert.deepEqual(actual,counts);
  log('enumerated',{vectors:4**7,actual});
}

async function play(page, draft) {
  await click(page,'#preview');
  const heading=page.locator('#test-modal-title');
  assert.equal(await heading.innerText(),intro.name);
  assert.equal(await page.locator('.mq-lead').innerText(),intro.summary);
  await page.locator('.mq-intro-art img').evaluate(node=>node.decode());
  await shot(page,'intro');
  for (const [n,[letters,scores,winners]] of vectors.entries()) {
    await click(page,n?'[data-action=restart-test]':'[data-action=start-test]');
    const evidence=Object.fromEntries(keys.map(k=>[k,[]]));
    for (const [i,c] of [...letters].entries()) {
      const index='ABCD'.indexOf(c);
      const [question,...options]=scenes[i];
      assert.equal(await heading.innerText(),question);
      assert.deepEqual(await page.locator('.mq-option > span:last-child').allTextContents(),options);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      evidence['r'+rows[i][index]].push(options[index]);
      await click(page,'[data-option-index="'+index+'"]');
      await page.locator('[data-action=next-question]').press('Enter');
    }
    assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes=>nodes.map(node=>node.dataset.resultKey)),winners);
    assert.equal(await page.locator('[data-near-key]').count(),0);
    assert.equal(await heading.innerText(),winners.length===1?shops[winners[0]].name:'并列结果');
    for (const key of winners) {
      const entry=page.locator('[data-result-key="'+key+'"]');
      assert.deepEqual(await entry.locator('.mq-evidence-list strong').allTextContents(),evidence[key].slice(0,2));
      const lead=winners.length===1?page.locator('.mq-lead'):entry.locator('.mq-result-rationale');
      assert.equal(await lead.innerText(),shops[key].rationale);
      for (const block of ['example','action','strength','limitation']) {
        assert.equal(await entry.locator('[data-report-block='+block+'] p').innerText(),shops[key][block]);
      }
    }
    await page.locator('.mq-result-art img').evaluateAll(nodes=>Promise.all(nodes.map(node=>node.decode())));
    assert.equal(await page.locator('.mq-result-art img').count(),winners.length);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const versions=await page.locator('.mq-versions').textContent();
    for (const value of Object.values(draft.versions)) assert.ok(versions.includes(value));
    if(n<6)await shot(page,'v'+(n+1)+'-'+letters);
    log('preview',{letters,scores,winners});
  }
}

const site = await startContentInspector({profile:'v32',directory});
let browser;
try {
  browser = await engine.launch();
  const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  context.setDefaultTimeout(8000);
  const errors=[],requests=[];
  context.on('weberror',e=>errors.push(e.error().message));
  context.on('request',r=>requests.push([r.method(),new URL(r.url())]));
  log('start',{version:browser.version(),manifest:sha(await readFile(join(directory,'internal-manifest.json')))});
  const page=await context.newPage();
  await page.goto(site.url);
  await click(page,'#open-workbench');
  await compose(page);
  const bytes=await download(page);
  await writeFile(join(out,'night-shop.json'),bytes,{flag:'wx'});
  const draft=JSON.parse(bytes);
  log('download',{bytes:bytes.length,sha256:sha(bytes),versions:draft.versions});
  verify(draft);
  await page.close();
  const fresh=await context.newPage();
  await fresh.setViewportSize({width:390,height:844});
  await fresh.goto(site.origin+'/content-workbench/');
  await fresh.locator('#import-file').setInputFiles(resolve(out,'night-shop.json'));
  await fresh.locator('#draft').waitFor();
  assert.deepEqual(await download(fresh),bytes);
  await play(fresh,draft);
  assert.deepEqual(errors,[]);
  assert.deepEqual(await fresh.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(await context.cookies(),[]);
  assert.ok(requests.every(([method,url])=>method==='GET'&&url.origin===site.origin&&!url.pathname.startsWith('/api/')));
  log('done',{roundtrip:true,network:'loopback GET only',errors,storage:0});
} finally {
  await browser?.close();
  await site.close();
}
