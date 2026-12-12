import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const [directory, expectedDigest, engine] = process.argv.slice(2);
assert.ok(['chromium','webkit'].includes(engine));
const root=resolve(directory,'a');
const bytes=await readFile(resolve(root,'artifact-manifest.json'));
const digest=createHash('sha256').update(bytes).digest('hex');
assert.equal(digest,expectedDigest);
const { startCandidateArtifact }=await import(pathToFileURL(resolve(directory,'source/scripts/serve-candidate-artifact.mjs')));
const require=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const browser=await require('playwright')[engine].launch();
const site=await startCandidateArtifact({root});
const timezoneId='Asia/Shanghai';
const context=await browser.newContext({timezoneId,locale:'zh-CN',viewport:{width:375,height:812},serviceWorkers:'block'});
const page=await context.newPage();
const log=row=>console.log(JSON.stringify(row));
const historyKey='mindquiz.p02-r01.history';
let blocked=0, errors=0;
await context.route('**/*', route=>{
  const request=route.request();
  if(request.method()==='GET' && new URL(request.url()).origin===site.origin) return route.continue();
  blocked++;
  return route.abort();
});
page.on('pageerror',()=>errors++);
page.setDefaultTimeout(7000);
const modal=page.locator('#modal-content');
const action=name=>modal.locator('[data-action="'+name+'"]');
const records=page.locator('#history-container [data-action="candidate-history"]');
const storage=()=>page.evaluate(()=>[localStorage.length,sessionStorage.length]);
const clock=()=>page.evaluate(()=>new Date().toISOString());
const reportTime='2026-12-09T23:55:00+08:00';
const saveTime='2026-12-10T08:12:00+08:00';
const heading=async selector=>modal.locator(selector).innerText();
try {
  log({engine,version:browser.version(),playwright:require('playwright/package.json').version,node:process.version,digest,timezoneId,reportTime,saveTime});
  await page.clock.setFixedTime(new Date(reportTime));
  await page.goto(site.url+'tests/spirit-animal');
  assert.deepEqual(await storage(),[0,0]);
  await action('start-test').click();
  for(let n=1;n<=10;n++){
    assert.equal(await modal.locator('[data-quiz-current]').innerText(),String(n));
    const option=action('select-option').nth((3*n+2)%4);
    await option.click();
    assert.equal(await option.getAttribute('aria-pressed'),'true');
    await action('next-question').click();
  }
  await modal.locator('[data-result-key]').first().waitFor();
  const reportHint=await heading('.mq-report-tools .mq-save-hint');
  assert.equal(await clock(),new Date(reportTime).toISOString());
  assert.deepEqual(await storage(),[0,0]);
  await page.clock.setFixedTime(new Date(saveTime));
  assert.equal(await clock(),new Date(saveTime).toISOString());
  assert.deepEqual(await storage(),[0,0]);
  await action('candidate-save').click();
  const receipt=modal.locator('.mq-report-tools [role="status"]').filter({hasText:'已保存结果摘要'});
  await receipt.waitFor();
  const stored=await page.evaluate(key=>{
    const rows=JSON.parse(localStorage.getItem(key));
    const row=rows[0];
    return {count:rows.length,completedAt:row.completedAt,fields:Object.keys(row).sort(),
      answersPresent:/"(?:answers|choices|optionIds)"|A-\d{2}-[A-D]/.test(JSON.stringify(row))};
  },historyKey);
  assert.equal(stored.count,1);
  assert.equal(stored.answersPresent,false);
  assert.equal(stored.completedAt,new Date(saveTime).toISOString());
  assert.notEqual(stored.completedAt,new Date(reportTime).toISOString());
  const saveReceipt=await receipt.innerText();
  await action('close-modal').first().click();
  await records.waitFor();
  await page.goto(site.url+'#history-section');
  await records.waitFor();
  assert.equal(await records.count(),1);
  const listNote=await page.locator('#history-container li small').innerText();
  await records.click();
  const reader=modal.locator('.mq-history-reader');
  await reader.waitFor();
  const historyHint=await reader.locator(':scope > p').filter({hasText:'这条摘要'}).innerText();
  const dateInReader=await reader.locator(':scope > p').evaluateAll(lines=>{
    const stamps=lines.map(n=>n.innerText.match(/2026年\d{1,2}月\d{1,2}日\s*\d{1,2}:\d{2}/)?.[0]).filter(Boolean);
    return stamps;
  });
  const dateInList=listNote.match(/2026年\d{1,2}月\d{1,2}日\s*\d{1,2}:\d{2}/)?.[0];
  log({reportHint,saveReceipt,stored,historyHint,dateInList,dateInReader,implicitSave:false});
  await action('close-modal').first().click();
  await reader.waitFor({state:'hidden'});
  await page.locator('#history-container [data-action="candidate-clear-history"]').click();
  await page.locator('#history-container [role="status"]').filter({hasText:'已清除本机历史'}).waitFor();
  await page.reload();
  await page.locator('#history-container h2').waitFor();
  assert.equal(await records.count(),0);
  assert.deepEqual(await storage(),[0,0]);
  assert.equal(errors,0);
  assert.equal(blocked,0);
  const labelMatches=[reportHint,historyHint].map(text=>text.includes('保存时间')&&!text.includes('完成时间'));
  log({afterClear:await storage(),errors,blocked,labelMatches});
  assert.match(dateInList,/2026年12月10日\s*0?8:12/);
  assert.deepEqual(dateInReader,[dateInList]);
  assert.ok(labelMatches.every(Boolean),'Report and history labels must identify the time of saving');
} finally {
  await context.close();
  await browser.close();
  await site.close();
}
