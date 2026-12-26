import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [source, artifact, engine='chromium', output='out'] = process.argv.slice(2);
await mkdir(output, { recursive:true });
const root=resolve(artifact);
const internal=existsSync(resolve(root,'internal-manifest.json'));
const manifest = await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json'));
const scripts=pathToFileURL(resolve(source,'scripts')+'/');
const site=internal ? await (await import(new URL('serve-internal-candidate.mjs', scripts))).startInternalCandidate(root,{profile:'v32'})
  : await (await import(new URL('serve-candidate-artifact.mjs', scripts))).startCandidateArtifact({root});
const browser = await createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')[engine]
  .launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const viewport={width:390,height:844};
const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,reducedMotion:'reduce'});
context.setDefaultTimeout(15000);
const log = (event, data) => console.log(JSON.stringify({event,...data}));
const fault=[];
context.on('page',p=>p.on('pageerror',e=>fault.push(e.message)));
const key='mindquiz.p02-r01.history';
const home=site.origin+'/candidate/';
const act=(p,a)=>p.locator('#modal-content [data-action="'+a+'"]');
const row=p=>p.locator('#history-container [data-action="candidate-history"]');
const raw=p=>p.evaluate(k=>localStorage.getItem(k),key);
const retry=p=>p.getByRole('button',{name:/重试|重新读取|重新加载|刷新历史|核对历史|重新核对|重读/});
async function shot(p,name,anchor){
  if(anchor) await anchor.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(im=>im.complete&&im.getClientRects().length).map(im=>im.decode()));});
  await p.screenshot({path:resolve(output,engine+'-'+name+'.png'),animations:'disabled'});
}
async function finish(p,winner,choices) {
  await p.goto(home+'tests/spirit-animal');
  await act(p,'start-test').press('Enter');
  for(const letter of choices) {
    await p.locator('[data-option-id$="-'+letter+'"]').press('Enter');
    await act(p,'next-question').press('Enter');
  }
  await p.locator('[data-result-key="'+winner+'"]').waitFor();
}
async function denyOnce(p, init=false){
  const inject=k=>{
    window.denied=0;
    const read=Storage.prototype.getItem;
    Storage.prototype.getItem=function(name) {
      if(this!==localStorage || name!==k) return read.call(this,name);
      Storage.prototype.getItem=read;
      window.denied++;
      throw new DOMException('Only the next history read fails','SecurityError');
    };
  };
  if(init) await p.addInitScript(inject,key);
  else await p.evaluate(inject,key);
}
async function failed(p) {
  await p.locator('#history-container [role="status"]').filter({hasText:'无法读取'}).waitFor({state:'attached'});
  assert.equal(await p.evaluate(()=>window.denied),1);
}
try{
  log('source',{digest:createHash('sha256').update(manifest).digest('hex'),engine,version:browser.version(),viewport});
  const first=await context.newPage(),writer=await context.newPage();
  await finish(first,'fox','CDBADBBCAC');
  await first.locator('details.mq-versions summary').press('Enter');
  assert.ok(await first.locator('details.mq-versions').evaluate(el=>el.open));
  await finish(writer,'wolf','ADBDABCAAC');
  await denyOnce(first);
  await act(writer,'candidate-save').press('Enter');
  await writer.locator('.mq-report-tools [role="status"]').filter({hasText:'已保存结果摘要'}).waitFor();
  const latest=await raw(writer);
  assert.equal(JSON.parse(latest)[0].winners[0].key,'wolf');
  await first.bringToFront();
  await failed(first);
  assert.equal(await raw(first),latest);
  const save=act(first,'candidate-save');
  const report=first.locator('[data-result-key="fox"]');
  await shot(first,'report',save);
  const reportRetry=await retry(first.locator('#modal-content')).count();
  log('open-report',{writer:'wolf',report:'fox',realStorageReadableAgain:true,saveEnabled:await save.isEnabled(),reportRetry,reportNotice:await first.locator('.mq-report-tools [role="status"]').allInnerTexts()});
  if(reportRetry) {
    await retry(first.locator('#modal-content')).first().press('Enter');
    await row(first).waitFor({state:'attached'});
    assert.match(await row(first).textContent(),/狼/);
    assert.equal(await raw(first),latest);
    assert.ok(await report.isVisible());
    assert.ok(await first.locator('details.mq-versions').evaluate(el=>el.open));
    await shot(first,'report-retry',save);
  } else {
    const wait=first.waitForEvent('dialog');
    const click=save.click();
    const dlg=await wait;
    assert.equal(dlg.type(),'confirm');
    await dlg.dismiss();
    await click;
    assert.equal(await raw(first),latest);
    log('cancel-replacement',{message:dlg.message(),stillOnFox:await report.isVisible(),historyRows:await row(first).count(),historyStillUnreadable:await first.locator('#history-container [role=status]').count()!==0});
  }
  await act(first,'close-modal').last().press('Enter');
  await first.locator('#test-modal').waitFor({state:'hidden'});
  await first.locator('a[href="#history-section"]').first().click();
  const panel=first.locator('#history-container');
  await shot(first,'panel',panel);
  const panelRetry=await retry(panel).count();
  log('history-after-return',{rows:await row(first).count(),buttons:await panel.locator('button').allInnerTexts(),panelRetry,fullReportVisible:await report.isVisible(),guidance:await panel.locator('[role=status]').allInnerTexts()});
  if(panelRetry) await retry(panel).press('Enter');
  const homepage=await context.newPage();
  await denyOnce(homepage,true);
  await homepage.goto(home);
  await failed(homepage);
  const homePanel=homepage.locator('#history-container');
  assert.equal(await raw(homepage),latest);
  await shot(homepage,'initial',homePanel);
  const startRetry=await retry(homePanel).count();
  log('initial-history',{rows:await row(homepage).count(),buttons:await homePanel.locator('button').allInnerTexts(),startRetry,localHistoryStillReadable:true});
  if(startRetry) {
    await retry(homePanel).press('Enter');
    await row(homepage).waitFor();
    assert.match(await row(homepage).textContent(),/狼/);
    assert.equal(await raw(homepage),latest);
    await shot(homepage,'initial-retry',homePanel);
  }
  await first.reload();
  await row(first).waitFor();
  await row(first).press('Enter');
  const header=first.locator('.mq-history-reader h2');
  await header.waitFor();
  assert.equal(await header.innerText(),'狼');
  assert.equal(await raw(first),latest);
  await shot(first,'after-reload',header);
  assert.deepEqual(fault,[]);
  log('control-reload',{currentSummary:'wolf',rawUnchanged:true,fullReportVisible:await report.isVisible(),pageErrors:fault.length});
  assert.ok(startRetry && reportRetry, 'Expected a read-only history retry in the catalogue and without discarding the unsaved report');
} finally { await context.close(); await browser.close(); await site.close(); }
