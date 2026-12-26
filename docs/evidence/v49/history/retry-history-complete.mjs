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

// Only browser-originated interactions create and replace valid summaries.
// One malformed row is injected after the normal cases to test partial lists.
const first=await context.newPage(), writer=await context.newPage(), catalogue=await context.newPage();
const tools=first.locator('#modal-content .mq-report-tools');
const fox=first.locator('[data-result-key="fox"]');
const save=act(first,'candidate-save');
const button=(scope,name)=>scope.getByRole('button',{name,exact:true});
const check=button(tools,'核对本机历史');
const collapse=button(tools,'收起本机摘要');
const panel=catalogue.locator('#history-container');
const retry=button(panel,'重新读取本机历史');
const unavailable=/无法读取|无法确认|暂时无法|未能读取|无法核对/;
const partial=/无法识别|部分.*(?:异常|不完整|损坏)/;
const roles=/海豚|狼|狐狸|猫头鹰|狮子/;
let original;

async function verifyReport(expectedRaw) {
  assert.ok(await fox.isVisible());
  assert.equal(await first.locator('.mq-versions').evaluate(el=>el.open),true);
  assert.equal(await fox.innerText(),original,'Reading a saved summary changed the active report');
  assert.equal(await first.locator('#modal-content [data-quiz-heading]').first().innerText(),'狐狸');
  assert.equal(await save.isEnabled(),true,'Unsaved report must not acquire a saved receipt');
  assert.ok(await raw(first)===expectedRaw && await raw(writer)===expectedRaw,'Read operation changed stored bytes');
  assert.deepEqual(fault,[]);
}
async function show(expectedName,expectedRaw) {
  await check.press('Enter');
  await collapse.waitFor();
  const text=await tools.innerText();
  assert.ok(text.includes(expectedName),'Current summary must be visible next to the open report');
  assert.equal(await check.count(),0);
  assert.doesNotMatch(text,expectedName==='狼'?/海豚/:/狼/);
  await verifyReport(expectedRaw);
}
async function hide(expectedRaw){
  await collapse.press('Enter');
  await check.waitFor();
  assert.doesNotMatch(await tools.innerText(),roles);
  assert.equal(await check.evaluate(el=>el===document.activeElement),true,'Keyboard focus must survive the toggle');
  await verifyReport(expectedRaw);
}
async function saveWriter(winner, replace=false) {
  if(replace) writer.once('dialog',async dialog=>{
    if(dialog.type()!=='confirm' || !/替换/.test(dialog.message())) {
      fault.push('Unexpected native dialog');
      await dialog.dismiss();
    } else await dialog.accept();
  });
  await act(writer,'candidate-save').press('Enter');
  await writer.locator('.mq-report-tools [role="status"]').filter({hasText:'已保存结果摘要'}).waitFor();
  const bytes=await raw(writer);
  assert.equal(JSON.parse(bytes)[0].winners[0].key,winner);
  return bytes;
}
async function writeFixture(bytes){
  await writer.evaluate(([k,v])=>localStorage.setItem(k,v),[key,bytes]);
}
try {
  log('source',{digest:createHash('sha256').update(manifest).digest('hex'),engine,version:browser.version(),viewport});
  await finish(first,'fox','CDBADBBCAC');
  await first.locator('details.mq-versions summary').press('Enter');
  original=await fox.innerText();
  await finish(writer,'wolf','ADBDABCAAC');
  await denyOnce(first);
  const wolf=await saveWriter('wolf');
  await first.bringToFront();
  await failed(first);
  await verifyReport(wolf);
  assert.equal(await check.count(),1,'Need an in-report read-only history check');
  assert.doesNotMatch(await tools.innerText(),roles);

  // The first explicit check also fails. It must not expose stale values.
  await denyOnce(first);
  await check.press('Enter');
  assert.equal(await first.evaluate(()=>window.denied),1);
  assert.match(await tools.innerText(),unavailable);
  assert.doesNotMatch(await tools.innerText(),roles);
  await verifyReport(wolf);
  await shot(first,'report-denied',tools);
  log('report-unreadable',{survivedTwoDenials:true,rawUnchanged:true});
  await show('狼',wolf);
  await shot(first,'report-open',tools);
  await hide(wolf);
  await shot(first,'report-collapsed',tools);
  log('report-toggle',{opened:'wolf',unchangedReport:'fox',detailOpen:true,collapsed:true,keyboardFocus:true});

  // A catalogue opened while storage is inaccessible must allow repeated reads.
  await denyOnce(catalogue,true);
  await catalogue.bringToFront();
  await catalogue.goto(home);
  await failed(catalogue);
  assert.equal(await row(catalogue).count(),0);
  assert.equal(await retry.count(),1,'Need a retry control inside the history panel');
  await denyOnce(catalogue);
  await retry.press('Enter');
  await failed(catalogue);
  assert.equal(await retry.count(),1);
  assert.equal(await row(catalogue).count(),0);
  await shot(catalogue,'panel-denied',panel);
  await retry.tap();
  await row(catalogue).waitFor();
  assert.match(await row(catalogue).innerText(),/狼/);
  assert.equal(await retry.count(),0);
  assert.ok(await raw(catalogue)===wolf);
  await shot(catalogue,'panel-recovered',panel);
  await row(catalogue).press('Enter');
  const heading=catalogue.locator('.mq-history-reader h2');
  assert.equal(await heading.innerText(),'狼');
  await button(catalogue,'返回本机历史').press('Enter');
  await catalogue.locator('#test-modal').waitFor({state:'hidden'});
  await verifyReport(wolf);
  log('panel-retry',{survivedTwoDenials:true,readBack:'wolf',rawUnchanged:true});

  // A real second save replaces the original summary; retract the open copy.
  await first.bringToFront();
  await show('狼',wolf);
  await writer.bringToFront();
  await finish(writer,'dolphin','AAAAAACDCB');
  const dolphin=await saveWriter('dolphin',true);
  assert.notEqual(wolf,dolphin);
  await first.bringToFront();
  await row(first).filter({hasText:'海豚'}).waitFor({state:'attached'});
  await check.waitFor();
  assert.doesNotMatch(await tools.innerText(),roles);
  await verifyReport(dolphin);
  await shot(first,'report-retracted',tools);
  await show('海豚',dolphin);
  await shot(first,'report-updated',tools);
  log('replace',{oldRetracted:true,notAutomaticallyRevealed:true,explicitReadBack:'dolphin',unchangedReport:'fox'});

  const malformed=JSON.stringify([...JSON.parse(dolphin),{testId:'invalid-fixture'}]);
  await writeFixture(malformed);
  await panel.locator('[role="status"]').filter({hasText:partial}).waitFor({state:'attached'});
  await check.waitFor();
  assert.doesNotMatch(await tools.innerText(),roles);
  await check.press('Enter');
  assert.match(await tools.innerText(),partial);
  assert.doesNotMatch(await tools.innerText(),roles);
  assert.equal(await panel.locator('[data-action="candidate-remove-one"],[data-action="candidate-clear-history"]').count(),0);
  await verifyReport(malformed);
  await shot(first,'report-partial',tools);
  await writeFixture(dolphin);
  await panel.locator('[data-action="candidate-clear-history"]').waitFor({state:'attached'});
  await show('海豚',dolphin);
  log('partial',{blockedUnreliableSummary:true,blockedDestructiveActions:true,rawUnchanged:true,readableAfterRecovery:true});

  // Reading another result is independent of authorising its replacement.
  const pending=first.waitForEvent('dialog');
  const saving=save.press('Enter');
  const prompt=await pending;
  assert.equal(prompt.type(),'confirm');
  assert.match(prompt.message(),/替换/);
  await prompt.dismiss();
  await saving;
  assert.equal(await save.evaluate(el=>document.activeElement===el),true);
  await verifyReport(dolphin);
  log('cancel',{oldBytesKept:true,focusReturned:true,unchangedReport:'fox'});

  // A later write must not alter active card consent or inject stored titles.
  const toggle=act(first,'candidate-share-toggle');
  const roleCard=first.locator('.mq-share-preview canvas[data-card-variant="role"]');
  await act(first,'candidate-share').press('Enter');
  assert.equal(await toggle.isChecked(),false);
  await toggle.check();
  await roleCard.waitFor();
  const previousCard=await roleCard.getAttribute('aria-label');
  assert.match(previousCard,/狐狸/);
  assert.doesNotMatch(previousCard,/海豚|狼|猫头鹰|狮子/);
  await writer.bringToFront();
  await finish(writer,'owl','AAAAAAAACB');
  const tie=await saveWriter('owl',true);
  assert.deepEqual(JSON.parse(tie)[0].winners.map(item=>item.key),['owl','dolphin','lion']);
  await first.bringToFront();
  await row(first).filter({hasText:'狮子'}).waitFor({state:'attached'});
  assert.equal(await toggle.isChecked(),true);
  assert.equal(await roleCard.getAttribute('aria-label'),previousCard);
  await act(first,'candidate-share-back').press('Enter');
  await check.waitFor();
  assert.doesNotMatch(await tools.innerText(),roles);
  await verifyReport(tie);
  await show('海豚',tie);
  for(const name of ['猫头鹰','海豚','狮子']) assert.ok((await tools.innerText()).includes(name));
  await shot(first,'report-tie',tools);
  await act(first,'candidate-share').press('Enter');
  assert.equal(await toggle.isChecked(),false);
  await act(first,'candidate-share-back').press('Enter');
  await check.waitFor();
  assert.doesNotMatch(await tools.innerText(),roles);
  await verifyReport(tie);
  await show('海豚',tie);
  log('tie-share',{allThree:true,shareConsentPreservedDuringUpdate:true,defaultRestoredOnReopen:true,unchangedReport:'fox'});

  const fresh=await context.newPage();
  await fresh.goto(home);
  await row(fresh).waitFor();
  await fresh.reload();
  await row(fresh).press('Enter');
  const restored=await fresh.locator('.mq-history-reader h2').innerText();
  for(const name of ['猫头鹰','海豚','狮子']) assert.ok(restored.includes(name));
  assert.ok(await raw(fresh)===tie);
  await fresh.close();
  log('reload',{realStoredTie:true,rawUnchanged:true});

  await catalogue.bringToFront();
  await panel.locator('[data-action="candidate-clear-history"]').press('Enter');
  await panel.locator('[data-action="candidate-remove-confirm"]').press('Enter');
  await panel.locator('[role="status"]').filter({hasText:'已清除'}).waitFor();
  await first.bringToFront();
  await check.waitFor();
  assert.doesNotMatch(await tools.innerText(),roles);
  await check.press('Enter');
  assert.doesNotMatch(await tools.innerText(),roles);
  await verifyReport(null);
  await shot(first,'report-cleared',tools);
  log('clear',{oldRetracted:true,stillEmpty:true,unchangedReport:'fox',detailOpen:true,pageErrors:fault.length});
} catch(error) {
  log('diagnostic',{tools:await tools.allInnerTexts(),historyButtons:await panel.locator('button').allInnerTexts()});
  throw error;
} finally { await context.close(); await browser.close(); await site.close(); }
