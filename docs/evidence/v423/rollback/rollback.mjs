import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

// Supply the V4.20 checkout + five build, V4.23 checkout + five build, then a new output directory.
const [oldSource, oldBuild, newSource, newBuild, directory] = process.argv.slice(2);
const engine = 'chromium';
const pw = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const sum = bytes => createHash('sha256').update(bytes).digest('hex');
const log = data => console.log(JSON.stringify(data));
const errors = [];
const revisions = {420:[oldSource,oldBuild],423:[newSource,newBuild]};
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
  const expected = ['js/productContent.js','js/productSocialContent.js','js/productStorage.js','js/productView.js','js/productReportPresentation.js','css/product-candidate.css','js/candidate-entry.js'];
  const proofs = expected.map(async asset => {
    const r = await page.waitForResponse(site.origin + '/' + asset);
    assert.equal(r.status(),200);
    assert.equal(r.headers()['cache-control'],'no-store');
    const observed = sum(await r.body());
    assert.equal(observed,JSON.parse(raw).files.find(row=>row.path===asset).sha256);
    return [asset,observed];
  });
  const [files] = await Promise.all([Promise.all(proofs),page.goto(site.url+'tests/ei-person')]);
  log({engine,browser:browser.version(),version,commit,manifest:sum(raw),sameOrigin:!!origin,files:Object.fromEntries(files)});
}
const modal = page.locator('#modal-content');
const act = key => modal.locator('[data-action="'+key+'"]');
const press = key => act(key).press('Enter');
const intro = () => page.goto(site.url+'tests/ei-person');
const read = key => page.evaluate(k=>localStorage.getItem('mindquiz.p02-r01.'+k),key);
const history = () => read('history');
const draft = () => read('draft.ei-person');
const select = n => modal.locator('[data-option-index="'+(Number(n)-1)+'"]').press('Enter');
const generic = /五分钟自己待着.*另留五分钟/;
const noDetails = /SR-0[1-7]|先旁听一小段|散场后先到一旁|先去旁听一小段/;
const exactCue = '第 6 题你选了「先去旁听一小段感兴趣的交流，退出后安静待几分钟」。';
async function finish(answers, version) {
  for (const n of answers) { await select(n); await press('next-question'); }
  const entries = modal.locator('[data-result-key]');
  await entries.first().waitFor();
  assert.deepEqual(await entries.evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),['mixed']);
  assert.match(await entries.locator('.mq-score-note').innerText(), /4 分/);
  const picker = entries.locator('select');
  const line = entries.locator('.mq-action-note p');
  if (version===1) {
    assert.equal(await picker.count(),0);
    assert.match(await line.innerText(),generic);
  } else {
    assert.equal(await picker.inputValue(),'SR-01-D');
    assert.deepEqual(await picker.locator('option').evaluateAll(opts=>opts.map(o=>o.value)),
        ['SR-01-D','SR-04-A','SR-06-D','SR-07-C']);
    assert.match(await line.innerText(),/先.*安静.*再.*聊/);
    await picker.selectOption('SR-07-C');
    assert.match(await line.innerText(),/先后顺序由你自己定/);
    await picker.selectOption('SR-06-D');
    const chosen = await line.innerText();
    assert.match(chosen,/先.*旁听.*再.*安静/);
    assert.equal(await entries.locator('[data-practice-choice]').innerText(),exactCue);
    const breakdown=entries.locator('.mq-breakdown');
    await breakdown.locator('summary').press('Enter');
    assert.equal(await breakdown.evaluate(n=>n.open),true);
    const original = new URL(page.url()).pathname;
    for (const type of ['candidate-share','open-recommend']) {
      const button=act(type).first();
      const topic=await button.getAttribute('data-test-id');
      await button.press('Enter');
      if(type==='candidate-share') {
        await modal.locator('canvas').waitFor();
        assert.doesNotMatch(await modal.innerText(),noDetails);
        assert.equal(await act('candidate-share-toggle').count(),0);
      } else {
        await modal.locator('[data-report-return]').waitFor();
        await act('start-test').waitFor();
        assert.ok(topic && topic!=='ei-person');
        assert.ok(new URL(page.url()).pathname.includes('/tests/'+topic));
      }
      assert.equal(await entries.count(),0);
      await page.keyboard.down('Escape');
      await button.waitFor();
      await page.keyboard.down('Escape');
      await page.keyboard.up('Escape');
      assert.equal(await button.evaluate(n=>n===document.activeElement),true);
      assert.equal(await button.getAttribute('data-test-id'),topic);
      assert.equal(await picker.inputValue(),'SR-06-D');
      assert.equal(await line.innerText(),chosen);
      assert.equal(await entries.locator('[data-practice-choice]').innerText(),exactCue);
      assert.equal(await breakdown.evaluate(n=>n.open),true);
      assert.equal(new URL(page.url()).pathname,original);
      log({preview:type,escapeOnce:true,focus:true,breakdownOpen:true,selectionPreserved:true});
    }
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
  assert.deepEqual(row.winners,[{key:'mixed',name:'把恢复分成两段'}]);
  assert.doesNotMatch(bytes,noDetails);
  assert.equal(row.version.report,'ei-person-p03-r01-report-v'+v);

  return bytes;
}
async function summary(bytes,actions,label) {
  await page.goto(site.url);
  await page.locator('[data-action=candidate-history][data-record-id=ei-person]').press('Enter');
  const reader = modal.locator('.mq-history-reader');
  await reader.waitFor();
  assert.ok((await reader.textContent()).includes(JSON.parse(bytes)[0].version.report));
  const buttons = reader.locator('[data-history-practice]');
  assert.equal(await buttons.count(),actions);
  if (actions) {
    await buttons.first().press('Enter');
    assert.match(await reader.innerText(),generic);
  } else assert.doesNotMatch(await reader.innerText(),generic);
  assert.doesNotMatch(await reader.innerText(),noDetails);
  assert.equal(await reader.locator('[data-result-key],.mq-breakdown').count(),0);
  assert.equal(await history(),bytes);
  await capture(label);
  log({label,actions,historyBytesPreserved:true});
}
async function partial() {
  await intro();
  await press('start-test');
  assert.equal(await modal.locator('[data-option-index="3"]').getAttribute('data-option-id'),'SR-01-D');
  await select(4); await press('next-question');
  assert.equal(await modal.locator('[data-option-index="0"]').getAttribute('data-option-id'),'SR-02-A');
  await select(1);
  await act('candidate-draft').check();
  await modal.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
  const bytes = await draft();
  assert.deepEqual(JSON.parse(bytes).choices,{'SR-01':'SR-01-D','SR-02':'SR-02-A'});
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
  assert.equal(await modal.locator('[data-option-index="0"]').getAttribute('aria-pressed'),'true');
  assert.equal(await act('candidate-draft').isChecked(),true);
  assert.equal(await draft(),bytes);
  await capture(label);
  log({label,saved:2,resumedAt:2,selected:1,draftBytesPreservedBeforeResume:true,expiryPreserved:true});
}
async function clearOnReturn(old,summaryBytes) {
  // Delay just this lock callback while holding the real browser lock.
  // The application still performs every storage write and its own checks.
  const key='mindquiz.p02-r01.draft.ei-person';
  await page.evaluate(k=>{
    const locks=navigator.locks;
    const request=locks.request.bind(locks);
    locks.request=(name,options,fn)=>{
      if(name!==k) return request(name,options,fn);
      delete locks.request;
      return request(name,options,async lock=>{
        if(!lock) throw Error('No granted Web Lock');
        await new Promise(resolve=>{ window.releaseChange=resolve; });
        return fn(lock);
      });
    };
  },key);
  await select(2);
  await page.waitForFunction(()=>typeof window.releaseChange==='function');
  assert.equal(await page.evaluate(async key=>(await navigator.locks.query()).held.filter(x=>x.name===key).length,key),1);
  const notice=modal.locator('[data-candidate-draft-status]');
  await act('candidate-draft').press('Space');
  assert.equal(await act('candidate-draft').isChecked(),false);
  assert.match(await notice.innerText(),/正在清除/);
  assert.equal(await draft(),old);
  await page.evaluate(()=>window.releaseChange());
  await notice.filter({hasText:'已清除本机草稿'}).waitFor();
  assert.equal(await modal.locator('.mq-draft').getAttribute('aria-busy'),null);
  assert.equal(await act('retry-draft-clear').count(),0);
  assert.equal(await draft(),null);
  assert.equal(await history(),summaryBytes);
  await notice.evaluate(n=>n.scrollIntoView({block:'center'}));
  await capture('423-cleared');
  await page.reload();
  await act('start-test').waitFor();
  assert.equal(await act('resume-test').count(),0);
  assert.equal(await draft(),null);
  assert.equal(await history(),summaryBytes);
  log({consent:'off',nativeLockDelayed:true,cleared:true,noResumeAfterReload:true,summaryUnchanged:true});
}
try {
  await swap(420);
  await press('start-test');
  await finish('4141143',1);
  const old = await save(1);
  const v1draft = await partial();
  await swap(423);
  await summary(old,1,'423-v1-history');
  await resume(v1draft,'423-v1-draft');
  await press('next-question');
  await finish('41143',2);
  await page.waitForFunction(()=>!localStorage.getItem('mindquiz.p02-r01.draft.ei-person'));
  assert.equal(await history(),old);
  const prompts = [];
  page.once('dialog',d=>{prompts.push(d.message());return d.dismiss();});
  await press('candidate-save');
  assert.equal(await history(),old);
  page.once('dialog',d=>{prompts.push(d.message());return d.accept();});
  const fresh = await save(2);
  assert.equal(prompts.length,2);
  const v2draft = await partial();
  await swap(420);
  await summary(fresh,0,'420-v2-history');
  await resume(v2draft,'420-v2-draft');
  const retained = await draft();
  assert.equal(retained,v2draft);
  await swap(423);
  await summary(fresh,1,'423-v2-history');
  await resume(retained,'423-return');
  assert.equal(await history(),fresh);
  await clearOnReturn(retained,fresh);
  assert.deepEqual(errors,[]);
  log({result:'pass',sheet:'4141143',winner:'mixed',score:4,choices:['SR-01-D','SR-07-C','SR-06-D'],
    declinedThenConfirmed:true,clearedOnCompletion:true,oldAndNewDraftsRead:true,
    rollbackHistory:true,rollbackPractices:0,restoredPractices:1,errors});
} finally {
  await browser.close();
  if (site) await site.close();
}
