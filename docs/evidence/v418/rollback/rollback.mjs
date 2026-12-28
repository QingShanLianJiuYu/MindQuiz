import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

// Supply the V4.16 checkout + five build, V4.18 checkout + five build, then a new output directory.
const [oldSource, oldBuild, newSource, newBuild, directory] = process.argv.slice(2);
const engine = 'chromium';
const pw = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const sum = bytes => createHash('sha256').update(bytes).digest('hex');
const log = data => console.log(JSON.stringify(data));
const errors = [];
const revisions = {416:[oldSource,oldBuild],418:[newSource,newBuild]};
await mkdir(directory);
const browser = await pw[engine].launch({executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
const page = await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce'});
page.setDefaultTimeout(90000);
page.on('pageerror', e => errors.push(e.message));
page.on('response', r => {if (!r.ok()) errors.push([r.status(),new URL(r.url()).pathname]);});
let site;
async function swap(version) {
  const [source,root] = revisions[version];
  const profile = JSON.parse(await readFile('docs/evidence/v'+version+'/profiles.json'));
  const commit = execFileSync('git',['-C',source,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
  assert.equal(commit,profile.commit);
  const raw = await readFile(resolve(root,'artifact-manifest.json'));
  assert.equal(sum(raw),profile.profiles.find(p=>p.name==='five').manifest_sha256);
  const {startCandidateArtifact} = await import(pathToFileURL(resolve(source,'scripts/serve-candidate-artifact.mjs')));
  const origin = site?.origin;
  await page.goto('about:blank');
  if (site) await site.close();
  site = await startCandidateArtifact({root,port:origin ? Number(new URL(origin).port) : 0});
  if (origin) assert.equal(site.origin,origin);
  const content = page.waitForResponse(site.origin + '/js/productContent.js');
  await page.goto(site.url+'tests/happiness-source');
  const served = sum(await (await content).body());
  assert.equal(served,JSON.parse(raw).files.find(row=>row.path==='js/productContent.js').sha256);
  log({engine,browser:browser.version(),version,commit,manifest:sum(raw),sameOrigin:!!origin,productContent:served});
}
const modal = page.locator('#modal-content');
const act = key => modal.locator('[data-action="'+key+'"]');
const press = key => act(key).press('Enter');
const intro = () => page.goto(site.url+'tests/happiness-source');
const read = key => page.evaluate(k=>localStorage.getItem('mindquiz.p02-r01.'+k),key);
const history = () => read('history');
const draft = () => read('draft.happiness-source');
const select = n => modal.locator('[data-option-index="'+(Number(n)-1)+'"]').press('Enter');
async function finish(answers) {
  for (const n of answers) {await select(n);await press('next-question');}
  const entries = modal.locator('[data-result-key]');
  await entries.first().waitFor();
  assert.deepEqual(await entries.evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),['relational','serenity']);
  const scores = await entries.locator('.mq-score-note').allTextContents();
  assert.equal(scores.length,2);
  for (const note of scores) assert.match(note,/8 分/);
}
async function capture(name) {
  const file = name+'.png';
  const bytes = await page.screenshot({path:resolve(directory,file),animations:'disabled'});
  log({file,sha256:sum(bytes)});
}
async function save(v) {
  await press('candidate-save');
  await page.getByRole('button',{name:'已保存摘要'}).waitFor();
  const bytes = await history();
  const [row] = JSON.parse(bytes);
  assert.equal(row.version.report,'happiness-source-p02-r02-report-v'+v);
  assert.deepEqual(row.winners.map(r=>r.key),['relational','serenity']);
  return bytes;
}
async function summary(bytes,actions,label) {
  await page.goto(site.url);
  await page.locator('[data-action=candidate-history][data-record-id=happiness-source]').press('Enter');
  const reader = modal.locator('.mq-history-reader');
  await reader.waitFor();
  assert.ok((await reader.textContent()).includes(JSON.parse(bytes)[0].version.report));
  const buttons = reader.locator('[data-history-practice]');
  assert.equal(await buttons.count(),actions);
  if (actions) {
    await buttons.nth(0).press('Enter');
    assert.match(await reader.innerText(),JSON.parse(bytes)[0].version.report.endsWith('v4')?/问候一个你想联系的人/:/有空再回就好/);
    await buttons.nth(1).press('Enter');
    assert.match(await reader.innerText(),/慢慢喝杯水/);
  }
  assert.equal(await reader.locator('[data-result-key],.mq-breakdown').count(),0);
  assert.equal(await history(),bytes);
  await capture(label);
  log({label,actions,historyBytesPreserved:true});
}
async function partial() {
  await intro();
  await press('start-test');
  assert.equal(await modal.locator('[data-option-index="2"]').getAttribute('data-option-id'),'H-01-D');
  await select(3); await press('next-question');
  assert.equal(await modal.locator('[data-option-index="3"]').getAttribute('data-option-id'),'H-02-C');
  await select(4);
  await act('candidate-draft').check();
  await modal.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
  const bytes = await draft();
  assert.deepEqual(JSON.parse(bytes).choices,{'H-01':'H-01-D','H-02':'H-02-C'});
  return bytes;
}
async function resume(bytes,label) {
  await intro();
  await act('resume-test').waitFor();
  assert.equal(await draft(),bytes);
  await press('resume-test');
  assert.equal(await modal.locator('[data-quiz-current]').innerText(),'2');
  assert.equal(await modal.locator('[data-option-index="3"]').getAttribute('aria-pressed'),'true');
  await capture(label);
  log({label,saved:2,resumedAt:2,selected:4,draftBytesPreservedBeforeResume:true});
}
try {
  await swap(416);
  await press('start-test');
  await finish('344134');
  const old = await save(4);
  const v4draft = await partial();
  await swap(418);
  await summary(old,2,'418-v4-history');
  await resume(v4draft,'418-v4-draft');
  await press('next-question');
  await finish('4134');
  await page.waitForFunction(()=>!localStorage.getItem('mindquiz.p02-r01.draft.happiness-source'));
  assert.equal(await history(),old);
  const prompts = [];
  page.once('dialog',d=>{prompts.push(d.message());return d.dismiss();});
  await press('candidate-save');
  assert.equal(await history(),old);
  page.once('dialog',d=>{prompts.push(d.message());return d.accept();});
  const fresh = await save(5);
  assert.equal(prompts.length,2);
  const v5draft = await partial();
  await swap(416);
  await summary(fresh,0,'416-v5-history');
  await resume(v5draft,'416-v5-draft');
  const retained = await draft();
  assert.deepEqual(JSON.parse(retained).choices,JSON.parse(v5draft).choices);
  await swap(418);
  await summary(fresh,2,'418-v5-history');
  await resume(retained,'418-return');
  assert.equal(await history(),fresh);
  assert.deepEqual(errors,[]);
  log({result:'pass',sheet:'344134',declinedThenConfirmed:true,clearedOnCompletion:true,
    oldAndNewDraftsRead:true,rollbackHistory:true,rollbackPractices:0,restoredPractices:2,errors});
} finally {
  await browser.close();
  if (site) await site.close();
}
