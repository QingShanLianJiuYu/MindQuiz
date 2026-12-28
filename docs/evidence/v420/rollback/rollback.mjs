import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

// Supply the V4.18 checkout + five build, V4.20 checkout + five build, then a new output directory.
const [oldSource, oldBuild, newSource, newBuild, directory] = process.argv.slice(2);
const engine = 'chromium';
const pw = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const sum = bytes => createHash('sha256').update(bytes).digest('hex');
const log = data => console.log(JSON.stringify(data));
const errors = [];
const revisions = {418:[oldSource,oldBuild],420:[newSource,newBuild]};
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
  assert.equal(execFileSync('git',['-C',source,'status','--porcelain','-uall'],{encoding:'utf8'}),'');
  const raw = await readFile(resolve(root,'artifact-manifest.json'));
  assert.equal(sum(raw),profile.profiles.find(p=>p.name==='five').manifest_sha256);
  const {startCandidateArtifact} = await import(pathToFileURL(resolve(source,'scripts/serve-candidate-artifact.mjs')));
  const origin = site?.origin;
  await page.goto('about:blank');
  if (site) await site.close();
  site = await startCandidateArtifact({root,port:origin ? Number(new URL(origin).port) : 0});
  if (origin) assert.equal(site.origin,origin);
  const expected = ['js/productContent.js','js/productStorage.js','js/productView.js','js/productReportPresentation.js','css/product-candidate.css','js/candidate-entry.js'];
  const proofs = expected.map(async asset => {
    const r = await page.waitForResponse(site.origin + '/' + asset);
    assert.equal(r.status(),200);
    assert.equal(r.headers()['cache-control'],'no-store');
    const observed = sum(await r.body());
    assert.equal(observed,JSON.parse(raw).files.find(row=>row.path===asset).sha256);
    return [asset,observed];
  });
  const [files] = await Promise.all([Promise.all(proofs),page.goto(site.url+'tests/communication-style')]);
  log({engine,browser:browser.version(),version,commit,manifest:sum(raw),sameOrigin:!!origin,files:Object.fromEntries(files)});
}
const modal = page.locator('#modal-content');
const act = key => modal.locator('[data-action="'+key+'"]');
const press = key => act(key).press('Enter');
const intro = () => page.goto(site.url+'tests/communication-style');
const read = key => page.evaluate(k=>localStorage.getItem('mindquiz.p02-r01.'+k),key);
const history = () => read('history');
const draft = () => read('draft.communication-style');
const select = n => modal.locator('[data-option-index="'+(Number(n)-1)+'"]').press('Enter');
const generic = /今晚发。你最担心哪一步/;
async function finish(answers, version) {
  for (const n of answers) {await select(n);await press('next-question');}
  const entries = modal.locator('[data-result-key]');
  await entries.first().waitFor();
  assert.deepEqual(await entries.evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),['direct']);
  assert.match(await entries.locator('.mq-score-note').innerText(), /8 分/);
  const picker = entries.locator('select');
  const line = entries.locator('.mq-action-note p');
  if (version===3) {
    assert.equal(await picker.count(),0);
    assert.match(await line.innerText(),generic);
  } else {
    assert.equal(await picker.inputValue(),'C-05-A');
    assert.match(await line.innerText(),/这份礼物我暂时用不上/);
    await picker.selectOption('C-06-D');
    assert.match(await line.innerText(),/我有个不同看法/);
  }
  await line.evaluate(x=>x.scrollIntoView({block:'center'}));
  await capture('report-v'+version);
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
  assert.equal(JSON.parse(bytes).length,1);
  assert.deepEqual(Object.keys(row).sort(), ['completedAt','testId','testName','version','winners']);
  assert.deepEqual(row.winners,[{key:'direct',name:'先讲重点'}]);
  assert.doesNotMatch(bytes,/C-0[1-6]|我有个不同看法|这份礼物我暂时用不上/);
  assert.equal(row.version.report,'communication-style-p02-r02-report-v'+v);

  return bytes;
}
async function summary(bytes,actions,label) {
  await page.goto(site.url);
  await page.locator('[data-action=candidate-history][data-record-id=communication-style]').press('Enter');
  const reader = modal.locator('.mq-history-reader');
  await reader.waitFor();
  assert.ok((await reader.textContent()).includes(JSON.parse(bytes)[0].version.report));
  const buttons = reader.locator('[data-history-practice]');
  assert.equal(await buttons.count(),actions);
  if (actions) {
    await buttons.first().press('Enter');
    assert.match(await reader.innerText(),generic);
  } else assert.doesNotMatch(await reader.innerText(),generic);
  assert.doesNotMatch(await reader.innerText(),/我有个不同看法|这份礼物我暂时用不上/);
  assert.equal(await reader.locator('[data-result-key],.mq-breakdown').count(),0);
  assert.equal(await history(),bytes);
  await capture(label);
  log({label,actions,historyBytesPreserved:true});
}
async function partial() {
  await intro();
  await press('start-test');
  assert.equal(await modal.locator('[data-option-index="3"]').getAttribute('data-option-id'),'C-01-D');
  await select(4); await press('next-question');
  assert.equal(await modal.locator('[data-option-index="3"]').getAttribute('data-option-id'),'C-02-D');
  await select(4);
  await act('candidate-draft').check();
  await modal.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
  const bytes = await draft();
  assert.deepEqual(JSON.parse(bytes).choices,{'C-01':'C-01-D','C-02':'C-02-D'});
  return bytes;
}
async function resume(bytes,label) {
  await intro();
  await act('resume-test').waitFor();
  assert.equal(await draft(),bytes);
  await press('resume-test');
  assert.equal(await modal.locator('[data-quiz-current]').innerText(),'2');
  assert.equal(await modal.locator('[data-quiz-answered]').innerText(),'2');
  const restored = JSON.parse(await draft());
  const previous = JSON.parse(bytes);
  assert.deepEqual(restored.choices,previous.choices);
  assert.equal(restored.questionId,previous.questionId);
  assert.equal(restored.expiresAt,previous.expiresAt);
  assert.equal(await modal.locator('[data-option-index="3"]').getAttribute('aria-pressed'),'true');
  await capture(label);
  log({label,saved:2,resumedAt:2,selected:4,draftBytesPreservedBeforeResume:true});
}
try {
  await swap(418);
  await press('start-test');
  await finish('444314',3);
  const old = await save(3);
  const v3draft = await partial();
  await swap(420);
  await summary(old,1,'420-v3-history');
  await resume(v3draft,'420-v3-draft');
  await press('next-question');
  await finish('4314',4);
  await page.waitForFunction(()=>!localStorage.getItem('mindquiz.p02-r01.draft.communication-style'));
  assert.equal(await history(),old);
  const prompts = [];
  page.once('dialog',d=>{prompts.push(d.message());return d.dismiss();});
  await press('candidate-save');
  assert.equal(await history(),old);
  page.once('dialog',d=>{prompts.push(d.message());return d.accept();});
  const fresh = await save(4);
  assert.equal(prompts.length,2);
  const v4draft = await partial();
  await swap(418);
  await summary(fresh,0,'418-v4-history');
  await resume(v4draft,'418-v4-draft');
  const retained = await draft();
  assert.deepEqual(JSON.parse(retained).choices,JSON.parse(v4draft).choices);
  await swap(420);
  await summary(fresh,1,'420-v4-history');
  await resume(retained,'420-return');
  assert.equal(await history(),fresh);
  assert.deepEqual(errors,[]);
  log({result:'pass',sheet:'444314',winner:'direct',score:8,choices:['C-05-A','C-06-D'],
    declinedThenConfirmed:true,clearedOnCompletion:true,oldAndNewDraftsRead:true,
    rollbackHistory:true,rollbackPractices:0,restoredPractices:1,errors});
} finally {
  await browser.close();
  if (site) await site.close();
}
