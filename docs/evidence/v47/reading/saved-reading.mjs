// Run from the source checkout. Uses only the application to edit answers, details and storage.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, output] = process.argv.slice(2);
assert.ok(artifact, 'Provide a five or v32 artifact directory.');
const root = resolve(artifact);
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const script = file => import(pathToFileURL(resolve('scripts', file)));
const site = internal
  ? await (await script('serve-internal-candidate.mjs')).startInternalCandidate(root,{profile:'v32'})
  : await (await script('serve-candidate-artifact.mjs')).startCandidateArtifact({root});
const manifest = createHash('sha256').update(await readFile(resolve(root,internal?'internal-manifest.json':'artifact-manifest.json'))).digest('hex');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR ? resolve(process.env.QA_BROWSER_DIR,'package.json') : import.meta.url);
const {chromium,webkit} = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const issues = [];
const catalog = site.origin + '/candidate/';
const animal = 'spirit-animal';
const next = 'happiness-source';
let browser;
try {
  browser = await engine.launch({executablePath});
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',locale:'zh-CN'});
  ctx.setDefaultTimeout(18000);
  const page=await ctx.newPage(), writer=await ctx.newPage();
  const modal=page.locator('#modal-content');
  const action=n=>modal.locator('[data-action="'+n+'"]');
  const save=action('candidate-save');
  const receipt=modal.locator('.mq-report-tools [role=status]');
  const target=modal.locator('.mq-related [data-test-id="'+next+'"]');
  const expected=['[data-result-key=owl] .mq-context','[data-result-key=lion] .mq-breakdown','.mq-versions'];
  const open=()=>modal.locator('details[open]').evaluateAll(ns=>ns.map(n=>(n.closest('[data-result-key]')?.dataset.resultKey||'')+n.className));
  const inspect=async()=>page.evaluate(()=>({keys:Object.keys(localStorage),session:sessionStorage.length,history:history.state,row:JSON.parse(localStorage.getItem('mindquiz.p02-r01.history'))}));
  const marker={mindquizCandidateRoute:{path:'/candidate/tests/'+animal,distance:1}};
  const clean={keys:[],session:0,history:marker,row:null};
  async function clearOther(){
    await writer.goto(catalog+'#history-section');
    await writer.locator('[data-action=candidate-clear-history]').press('Enter');
    await writer.locator('[data-action=candidate-remove-confirm]').press('Enter');
    await writer.locator('#history-section [role=status]').filter({hasText:'已清除'}).waitFor();
    await page.bringToFront();
  }
  async function expand(){
    for (const sel of expected) {
      const node=modal.locator(sel);
      if(!await node.evaluate(n=>n.open)) await node.locator('summary').press('Enter');
    }
    assert.equal((await open()).length,3);
  }
  async function compare(step,previous,focus){
    const after=await open();
    const pass=previous.join()===after.join();
    assert.ok(await focus.evaluate(n=>n===document.activeElement));
    if(!pass)issues.push(step);
    console.log(JSON.stringify({step,previous,after,focused:true,pass}));
  }
  console.log(JSON.stringify({engine:engine.name(),version:browser.version(),manifest,scope:internal?'v32':'five'}));
  await page.bringToFront();
  await page.goto(catalog);
  await page.locator('.mq-test[data-test-id="'+animal+'"]').press('Enter');
  await action('start-test').press('Enter');
  for(const digit of '1111111132'){
    await page.keyboard.press(digit);
    await action('next-question').press('Enter');
  }
  await save.waitFor();
  await expand();
  assert.deepEqual(await inspect(),clean);
  const previous=await open();
  for(const step of ['save','resave']){
    await save.press('Enter');
    await modal.locator('[data-action=candidate-save]:disabled').waitFor();
    const record=await inspect();
    assert.deepEqual(record.keys,['mindquiz.p02-r01.history']);
    assert.equal(record.session,0);
    assert.deepEqual(record.history,marker);
    assert.equal(record.row.length,1);
    const [row]=record.row;
    assert.deepEqual(Object.keys(row).sort(),['completedAt','testId','testName','version','winners']);
    assert.deepEqual(Object.keys(row.version).sort(),['content','report','scoring']);
    assert.deepEqual(row.winners,[{key:'owl',name:'猫头鹰'},{key:'dolphin',name:'海豚'},{key:'lion',name:'狮子'}]);
    await compare(step,previous,receipt);
    await expand();
    if(step==='save'){
      const summary=modal.locator(expected[0]+' summary');
      await summary.focus();
      await clearOther();
      await receipt.filter({hasText:'其他页面已更新'}).waitFor();
      await compare('other-tab-cleared',previous,summary);
    } else {
      await target.press('Enter');
      await modal.locator('[data-report-return]').waitFor();
      await clearOther();
      await page.goBack();
      await receipt.filter({hasText:'本机摘要已有变化'}).waitFor();
      await compare('browser-back-after-clearing',previous,target);
    }
    assert.ok(await save.isEnabled());
    assert.deepEqual(await inspect(),clean);
  }
  console.log(JSON.stringify({summaryMetadataOnly:true,otherPageRemoved:true,emptyStorage:true}));
  assert.deepEqual(issues,[]);
} finally {await browser?.close();await site.close();}
