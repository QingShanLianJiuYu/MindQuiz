// Foreground RC15 process, fresh isolated Chromium context and synthetic answers only.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const [url,dir,out,engine,profiles]=process.argv.slice(2);
assert.match(url,/^http:\/\/127\.0\.0\.1:\d+\/candidate\/$/);
const digest=x=>createHash('sha256').update(x).digest('hex');
const json=async f=>JSON.parse(await readFile(f));
const log=row=>console.log(JSON.stringify(row));
const receipt=await json(join(dir,'receipt.json'));
const pinned=await json(profiles);
assert.equal(receipt.source.commit,pinned.commit);
assert.equal(receipt.source.checkoutDirty,false);
assert.ok(['five','v32'].includes(receipt.profile));
const fixed=pinned.profiles.find(p=>p.name===receipt.profile);
const manifest=await readFile(join(dir,'artifact',receipt.manifestFile));
assert.equal(digest(manifest),fixed.manifest_sha256);
assert.equal(digest(manifest),receipt.manifestSha256);
assert.deepEqual(receipt.testIds,fixed.catalog);
const files=new Map(JSON.parse(manifest).files.map(row=>[row.path,row.sha256]));
await mkdir(out);
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
try{
 const page=await browser.newPage({viewport:{width:375,height:812},locale:'zh-CN',reducedMotion:'reduce'});
 page.setDefaultTimeout(90000);
 const origin=new URL(url).origin;
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{const u=new URL(r.url());if(u.origin!==origin||r.status()!==200)errors.push([u.pathname,r.status()]);});
 const paths=['js/candidate-entry.js','js/productStorage.js','js/productHistory.js','js/productTeamContent.js',
  'js/productContent.js','js/productView.js','js/productReportPresentation.js','js/quizModal.js','css/product-candidate.css'];
 const checks=paths.map(async path=>{
   const r=await page.waitForResponse(origin+'/'+path);
   assert.equal(r.status(),200);
   assert.equal(r.headers()['cache-control'],'no-store');
   const actual=digest(await r.body());
   assert.equal(actual,files.get(path),path);
   return [path,actual];
 });
 await page.addInitScript(()=>{
   window.writes=[];
   Object.defineProperty(navigator,'clipboard',{value:{async writeText(s){window.writes.push(s);}}});
 });
 const [resources]=await Promise.all([Promise.all(checks),page.goto(url)]);
 log({source:pinned.commit,profile:receipt.profile,digest:digest(manifest),engine,version:browser.version(),matched:Object.fromEntries(resources)});
 const id='meeting-role',name='团队协作时，你愿意先做什么？',modal=page.locator('#modal-content');
 const control=a=>modal.locator('[data-action="'+a+'"]');
 const press=a=>control(a).press('Enter');
 const read=k=>page.evaluate(key=>localStorage.getItem(key),'mindquiz.p02-r01.'+k);
 const draft=()=>read('draft.'+id), history=()=>read('history');
 const savedKeys=()=>page.evaluate(()=>Object.keys(localStorage).sort());
 const finder=page.locator('#history-container [data-action=candidate-find-drafts]');
 const panel=page.locator('#mq-draft-results');
 const items=panel.locator('[data-action=candidate-draft-intro]');
 async function shot(file) {
   const bytes=await page.screenshot({path:join(out,file),animations:'disabled'});
   log({file,sha256:digest(bytes)});
 }
 async function closed() {
   await finder.waitFor();
   assert.equal(await finder.getAttribute('aria-expanded'),'false');
   assert.equal(await items.count(),0);
   assert.equal(await panel.isVisible(),false);
   assert.equal(await panel.textContent(),'');
   assert.ok(!(await page.locator('#history-container').innerText()).includes(name));
 }
 async function choose(n){
   await modal.locator('[data-option-index="'+(n-1)+'"]').press('Enter');
   await press('next-question');
 }
 await closed();
 assert.deepEqual(await savedKeys(),[]);
 await page.locator('.mq-test[data-test-id=meeting-role]').press('Enter');
 await press('start-test');
 await choose(3);await choose(1);
 assert.equal(await modal.locator('[data-quiz-current]').innerText(),'3');
 assert.equal(await control('candidate-draft').isChecked(),false);
 await control('candidate-draft').press('Space');
 await modal.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
 const bytes=await draft(),record=JSON.parse(bytes);
 assert.deepEqual(record.choices,{'T-01':'T-01-C','T-02':'T-02-C'});
 assert.equal(record.questionId,'T-03');
 assert.equal(record.contentVersion,'meeting-role-p03-r01-content-v1');
 assert.equal(record.scoringVersion,'meeting-role-p03-r01-scoring-v1');
 assert.ok(record.expiresAt>Date.now());
 await press('close-modal');
 await page.locator('#quiz-exit-message').filter({hasText:'已保存'}).waitFor();
 await page.locator('[data-confirm=exit]').press('Enter');
 await page.locator('#test-modal').waitFor({state:'hidden'});
 await page.locator('.mq-site-nav a[href="#history-section"]').press('Enter');
 await page.waitForURL(url+'#history-section');
 await page.reload();
 await closed();
 assert.deepEqual(await savedKeys(),['mindquiz.p02-r01.draft.meeting-role']);
 assert.equal(await draft(),bytes);
 await finder.scrollIntoViewIfNeeded();
 await shot('team-hidden.png');
 for(const method of ['Space','Enter']){
   await finder.press(method);
   await items.first().waitFor();
   assert.equal(await finder.getAttribute('aria-expanded'),'true');
   assert.deepEqual(await items.allInnerTexts(),[name]);
   assert.equal((await panel.innerText()).trim(),name);
   assert.equal(await draft(),bytes);
   if(method==='Space'){
     await finder.press('Escape');
     await closed();
   }
 }
 await items.first().scrollIntoViewIfNeeded();
 await shot('team-found.png');
 await items.first().press('Enter');
 await page.waitForURL(url+'tests/'+id);
 await control('resume-test').waitFor();
 await modal.locator('#test-modal-title:focus').waitFor();
 assert.equal(await modal.locator('#test-modal-title').innerText(),name);
 assert.match((await modal.locator('.mq-resume-count').innerText()).replace(/\s+/g,' '),/已答 2 \/ 5 题 · 回到第 3 题/);
 assert.equal(await draft(),bytes);
 await shot('team-intro.png');
 await press('resume-test');
 assert.equal(await modal.locator('[data-quiz-current]').innerText(),'3');
 assert.equal(await modal.locator('[data-quiz-answered]').innerText(),'2');
 assert.equal(await control('candidate-draft').isChecked(),true);
 assert.equal(await draft(),bytes);
 assert.equal(await history(),null);
 log({saved:2,resumedAt:3,nameOnly:true,closedByDefault:true,escapeCollapsed:true,unchangedThroughResume:true});
 for(const n of [2,1,5])await choose(n);
 const row=modal.locator('[data-result-key=verification]');
 const picker=row.getByRole('combobox',{name:/选件事，试着记一笔.*核实信息/});
 await picker.waitFor();
 assert.equal(await draft(),null);
 assert.equal(await modal.locator('[data-result-key]').count(),1);
 assert.match(await row.locator('.mq-score-note').innerText(),/3 分/);
 assert.deepEqual(await picker.locator('option').evaluateAll(opts=>opts.map(o=>o.value)),['T-01-C','T-02-C','T-05-C']);
 const line=row.locator('.mq-action-note p');
 assert.match(await line.innerText(),/场地.*待核对/);
 await picker.selectOption('T-02-C');
 assert.match(await line.innerText(),/工具.*人/);
 await picker.selectOption('T-05-C');
 const text=await line.innerText();
 assert.match(text,/清单.*实际库存.*待核对/);
 assert.equal(await row.locator('[data-practice-choice]').innerText(),'第 5 题你选了「核对清单里的现有数量和实际库存」。');
 await picker.evaluate(n=>n.scrollIntoView({block:'center'}));
 await shot('team-stock.png');
 assert.deepEqual(await page.evaluate(()=>window.writes),[]);
 await row.locator('[data-action=candidate-copy-action]').press('Enter');
 await row.locator('.mq-action-note [role=status]').filter({hasText:'已复制'}).waitFor();
 assert.deepEqual(await page.evaluate(()=>window.writes),[text]);
 await press('candidate-share');
 await modal.locator('canvas').waitFor();
 assert.ok(!(await modal.innerText()).includes(text));
 await page.keyboard.press('Escape');
 assert.equal(await picker.inputValue(),'T-05-C');
 assert.equal(await line.innerText(),text);
 await press('candidate-save');
 await modal.locator('.mq-report-tools [role=status]').filter({hasText:/已保存.*通用建议/}).waitFor();
 const raw=await history();
 const rows=JSON.parse(raw);
 assert.equal(rows.length,1);
 assert.equal(rows[0].version.report,'meeting-role-p03-r01-report-v3');
 assert.deepEqual(rows[0].winners,[{key:'verification',name:'核实信息'}]);
 assert.ok(!raw.includes(text)&&!raw.includes('T-0'));
 assert.deepEqual(await savedKeys(),['mindquiz.p02-r01.history']);
 await page.goto(url+'#history-section');
 await finder.press('Enter');
 await page.locator('#mq-draft-message').filter({hasText:'没有可续答的进度'}).waitFor();
 assert.equal(await items.count(),0);
 await page.locator('[data-action=candidate-history][data-record-id=meeting-role]').press('Enter');
 await modal.locator('button[data-history-practice]').first().press('Enter');
 assert.match(await modal.innerText(),/有出处.*待核对/);
 assert.ok(!(await modal.innerText()).includes(text));
 assert.equal(await history(),raw);
 assert.deepEqual(errors,[]);
 log({digits:'31215',winner:'verification',score:3,changed:['T-01-C','T-02-C','T-05-C'],inventory:true,
      simulatedWrites:1,shareTextExcluded:true,escape:true,clearedOnCompletion:true,emptyLookupAfterCompletion:true,history:'generic v3',errors});
}finally{await browser.close();}
