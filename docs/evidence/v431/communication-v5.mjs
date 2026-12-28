// Run against a foreground five or v32 process started by the pinned launcher.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const [url, dir, output, engine, profiles] = process.argv.slice(2);
assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/candidate\/$/);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const load = async file => JSON.parse(await readFile(file));
const receipt = await load(join(dir, 'receipt.json'));
const pinned = await load(profiles);
assert.equal(receipt.source.commit, pinned.commit);
assert.equal(receipt.source.checkoutDirty, false);
assert.ok(['five','v32'].includes(receipt.profile));
assert.deepEqual(receipt.testIds,pinned.profiles.find(item=>item.name===receipt.profile).catalog);
const bytes = await readFile(join(dir, 'artifact', receipt.manifestFile));
assert.equal(sha(bytes), pinned.profiles.find(item => item.name === receipt.profile).manifest_sha256);
assert.equal(sha(bytes), receipt.manifestSha256);
const files = new Map(JSON.parse(bytes).files.map(row => [row.path, row.sha256]));
const expected = new Set(['js/candidate-entry.js','js/productStorage.js','js/productView.js',
  'js/productReportPresentation.js','js/productContent.js','css/product-candidate.css',
  'js/quizModal.js','js/productShare.js','js/productHistory.js']);
await mkdir(output);
const browsers = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const browser = await browsers[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const log = row => console.log(JSON.stringify(row));
try {
  const context = await browser.newContext({viewport:{width:375,height:812},locale:'zh-CN',reducedMotion:'reduce'});
  context.setDefaultTimeout(60000);
  const page = await context.newPage();
  const errors = [], assets = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', response => {
    const u = new URL(response.url()), path = u.pathname.slice(1);
    if (u.origin !== new URL(url).origin || response.status() !== 200) errors.push(path);
    if(expected.delete(path)){
      if(response.headers()['cache-control']!=='no-store')errors.push(path);
      assets.push(response.body().then(body => [path,sha(body)]));
    }
  });
  await page.addInitScript(() => {
    window.writes = [];
    Object.defineProperty(navigator, 'clipboard', { value:{ async writeText(value){window.writes.push(value);} } });
  });
  const modal = page.locator('#modal-content');
  const capture=async file=>log({file,sha256:sha(await page.screenshot({path:join(output,file),animations:'disabled'}))});
  async function review(digits) {
    const [key,title,lead,name,score]={
      '444314':['direct','当场说清自己的立场','第 5、6 题，你当场表明立场，说明自己暂时用不上礼物、说出和讲者的分歧。','先讲重点',8],
      '121141':['direct','直接说出要点','第 1、2 题，你直接说出建议的方案和时间、哪个数字要核对。','先讲重点',8],
      '134333':['amiable','找个机会私下说','第 2、5、6 题，你选择私下商量怎么核对数字、说明礼物是否用得上、请教讲者。','先听清彼此需求',10],
      '412111':['amiable','先听听对方怎么想','第 1、3、4 题，你先问受影响的伙伴怎么看、朋友需要什么支持、对方最担心什么。','先听清彼此需求',10],
    }[digits];
    const row=modal.locator('[data-result-key='+key+']');
    await row.waitFor();
    assert.equal(await modal.locator('[data-result-key]').count(),1);
    assert.equal(await modal.locator('.mq-report-heading h2').innerText(),title);
    assert.equal(await modal.locator('.mq-report-heading .mq-lead').innerText(),lead);
    assert.equal(await row.locator('[data-result-heading]').innerText(),'这些选择怎样计分？');
    const note=await row.locator('.mq-score-note').innerText();
    assert.ok(note.startsWith('这一组选择计入「'+name+'」。'+score+' 分'));
    assert.equal(await modal.evaluate(e=>e.scrollWidth<=e.clientWidth),true);
    log({digits,key,title,lead,name,score});
    await capture('lead-'+digits+'.png');
    return {title,lead};
  }
  const press = name => modal.locator('[data-action="'+name+'"]').press('Enter');
  const opt = n => modal.locator('[data-option-index="'+(n-1)+'"]').press('Enter');
  const history = () => page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.history'));
  await page.goto(url+'tests/communication-style');
  await press('start-test');
  await opt(4);
  const draft = modal.locator('[data-action=candidate-draft]');
  await draft.press('Space');
  await modal.getByText(/本机已保存进度/).waitFor();
  const key = 'mindquiz.p02-r01.draft.communication-style';
  const raw = () => page.evaluate(k => localStorage.getItem(k), key);
  const old = await raw();
  const writer = await context.newPage();
  await writer.goto(url);
  await writer.evaluate(k => new Promise(ready => {
    window.hold = navigator.locks.request(k, () => new Promise(done => {window.release=done;ready();}));
  }),key);
  await page.bringToFront();
  await press('next-question');
  await modal.getByText(/进度正忙/).waitFor();
  assert.equal(await raw(),old);
  assert.equal(await draft.isChecked(),false);
  await writer.evaluate(()=>{window.release();return window.hold;});
  await writer.close();
  await opt(4);
  assert.equal(await raw(),old);
  await draft.press('Space');
  await modal.getByText(/本机已保存进度/).waitFor();
  assert.equal(Object.keys(JSON.parse(await raw()).choices).length,2);
  const matched=Object.fromEntries(await Promise.all(assets));
  assert.equal(expected.size,0);
  for(const [file,hash] of Object.entries(matched)) assert.equal(hash,files.get(file));
  log({source:pinned.commit,profile:receipt.profile,digest:sha(bytes),engine,version:browser.version(),matched});
  await page.reload();
  await press('resume-test');
  assert.equal(await modal.locator('[data-quiz-answered]').innerText(),'2');
  assert.equal(await modal.locator('[data-option-index="3"]').getAttribute('aria-pressed'),'true');
  for(const d of '4314') { await press('next-question'); await opt(Number(d)); }
  await press('next-question');
  const direct=modal.locator('[data-result-key=direct]');
  const picker=direct.locator('select');
  await picker.waitFor();
  assert.equal(await raw(),null);
  assert.match(await direct.locator('.mq-score-note').innerText(),/8 分/);
  const {title,lead}=await review('444314');
  assert.equal(await picker.inputValue(),'C-05-A');
  const line=direct.locator('.mq-action-note p');
  assert.match(await line.innerText(),/用不上/);
  await picker.selectOption('C-06-D');
  const text=await line.innerText();
  assert.match(text,/不同看法/);
  await picker.evaluate(n=>n.scrollIntoView({block:'center'}));
  await capture('opener.png');
  assert.deepEqual(await page.evaluate(()=>window.writes),[]);
  await press('candidate-copy-action');
  assert.deepEqual(await page.evaluate(()=>window.writes),[text]);
  await press('candidate-share');
  await modal.locator('.mq-share-preview canvas').waitFor();
  assert.equal(await modal.locator('.mq-share-preview figcaption strong').innerText(),'你的沟通风格是什么？');
  for(const token of [text,title,lead,'先讲重点'])assert.ok(!(await modal.innerText()).includes(token));
  await press('candidate-share-back');
  assert.equal(await picker.inputValue(),'C-06-D');
  await press('candidate-save');
  await modal.getByText(/已保存结果摘要到本机历史/).waitFor();
  const saved=await history();
  const records=JSON.parse(saved);
  assert.equal(records.length,1);
  assert.deepEqual(records[0].version,{content:'communication-style-p02-r01-content-v1',
    scoring:'p02-r01-weighted-highest-ties-v1',report:'communication-style-p02-r02-report-v5'});
  assert.deepEqual(records[0].winners,[{key:'direct',name:'先讲重点'}]);
  assert.deepEqual(Object.keys(records[0]).sort(),['completedAt','testId','testName','version','winners']);
  assert.ok(!saved.includes(title)&&!saved.includes(lead));
  assert.ok(!saved.includes(text) && !saved.includes('C-06-D'));
  await page.goto(url+'#history-section');
  await page.locator('[data-action=candidate-history][data-record-id=communication-style]').press('Enter');
  await modal.locator('button[data-history-practice]').press('Enter');
  assert.match(await modal.innerText(),/今晚发。你最担心哪一步/);
  for(const token of [text,title,lead])assert.ok(!(await modal.innerText()).includes(token));
  for(const digits of ['121141','134333','412111']){
    await page.goto(url+'tests/communication-style');
    await press('start-test');
    for(const d of digits){await opt(Number(d));await press('next-question');}
    await review(digits);
    assert.equal(await raw(),null);
    assert.equal(await history(),saved);
  }
  assert.deepEqual(errors,[]);
  log({digits:'444314',afterBusy:2,resumed:2,cleared:true,changed:['C-05-A','C-06-D'],
    simulatedWrites:1,invitationOnly:true,history:'generic v5',contrasts:2,errors});
} finally { await browser.close(); }
