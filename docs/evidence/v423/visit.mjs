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
const bytes = await readFile(join(dir, 'artifact', receipt.manifestFile));
assert.equal(sha(bytes), pinned.profiles.find(item => item.name === receipt.profile).manifest_sha256);
assert.equal(sha(bytes), receipt.manifestSha256);
const files = new Map(JSON.parse(bytes).files.map(row => [row.path, row.sha256]));
const expected = new Set(['js/candidate-entry.js','js/productStorage.js','js/productView.js',
  'js/productReportPresentation.js','js/productContent.js','js/productSocialContent.js','css/product-candidate.css']);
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
    if (expected.delete(path)) assets.push(response.body().then(body => [path,sha(body)]));
  });
  await page.addInitScript(() => {
    window.writes = [];
    Object.defineProperty(navigator, 'clipboard', { value:{ async writeText(value){window.writes.push(value);} } });
  });
  const modal = page.locator('#modal-content');
  const press = name => modal.locator('[data-action="'+name+'"]').press('Enter');
  const opt = n => modal.locator('[data-option-index="'+(n-1)+'"]').press('Enter');
  const history = () => page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.history'));
  await page.goto(url+'tests/ei-person');
  await press('start-test');
  await opt(1);
  const draft = modal.locator('[data-action=candidate-draft]');
  const key = 'mindquiz.p02-r01.draft.ei-person';
  const raw = () => page.evaluate(k => localStorage.getItem(k),key);
  await draft.press('Space');
  await modal.getByText(/本机已保存进度/).waitFor();
  const old = await raw();
  assert.equal(JSON.parse(old).choices['SR-01'],'SR-01-A');
  const matched = Object.fromEntries(await Promise.all(assets));
  assert.equal(expected.size,0);
  for(const [file,hash] of Object.entries(matched)) assert.equal(hash,files.get(file));
  log({source:pinned.commit,profile:receipt.profile,digest:sha(bytes),engine,version:browser.version(),matched});
  // Pause delivery of a granted native lock, then cancel while the write is pending.
  await page.evaluate(key => {
    const request = navigator.locks.request.bind(navigator.locks);
    navigator.locks.request = (k,opts,callback) => {
      if (key !== k) return request(k,opts,callback);
      delete navigator.locks.request;
      return request(k,opts,lock => new Promise(resolve=>{
        if (!lock) throw Error('Expected a granted lock');
        window.resume = () => resolve(callback(lock));
      }));
    };
  },key);
  await opt(4);
  await page.waitForFunction(()=>!!window.resume);
  await draft.press('Space');
  assert.match(await modal.locator('[data-candidate-draft-status]').innerText(),/正在清除/);
  assert.equal(await raw(),old);
  await page.evaluate(()=>window.resume());
  const cleared = modal.getByText(/已清除本机草稿/);
  await cleared.waitFor();
  assert.equal(await raw(),null);
  assert.equal(await draft.isChecked(),false);
  await cleared.evaluate(el=>el.scrollIntoView({block:'center'}));
  await page.screenshot({path:join(output,'cleared.png')});
  await page.reload();
  await press('start-test');
  for (const d of '4141143') {
    await opt(Number(d));
    await press('next-question');
  }
  const entry = modal.locator('[data-result-key=mixed]');
  const picker = entry.getByRole('combobox',{name:/挑个时候歇一歇/});
  const line = entry.locator('.mq-action-note p');
  assert.match(await line.innerText(),/先.*安静.*再.*聊/);
  await picker.selectOption('SR-06-D');
  const text = await line.innerText();
  assert.match(text,/先.*旁听.*再.*安静/);
  assert.equal(await entry.locator('[data-practice-choice]').innerText(),
    '第 6 题你选了「先去旁听一小段感兴趣的交流，退出后安静待几分钟」。');
  await picker.evaluate(el=>el.scrollIntoView({block:'center'}));
  await page.screenshot({path:join(output,'social.png')});
  await press('candidate-copy-action');
  assert.deepEqual(await page.evaluate(()=>window.writes),[text]);
  await press('candidate-share');
  await modal.locator('canvas').waitFor();
  assert.ok(!(await modal.innerText()).includes(text));
  await page.keyboard.press('Escape');
  assert.equal(await picker.inputValue(),'SR-06-D');
  assert.equal(await line.innerText(),text);
  await press('candidate-save');
  await modal.locator('.mq-report-tools [role=status]').filter({hasText:/已保存.*通用建议/}).waitFor();
  const saved = await history();
  assert.equal(JSON.parse(saved)[0].version.report,'ei-person-p03-r01-report-v2');
  assert.ok(!saved.includes(text) && !saved.includes('SR-0'));
  await page.goto(url+'#history-section');
  await page.locator('[data-action=candidate-history][data-record-id=ei-person]').press('Enter');
  await modal.locator('button[data-history-practice]').first().press('Enter');
  assert.match(await modal.innerText(),/五分钟自己待着/);
  assert.ok(!(await modal.innerText()).includes(text));
  assert.deepEqual(errors,[]);
  log({digits:'4141143',delayedLock:true,cleared:true,changed:['SR-01-D','SR-06-D'],
    simulatedWrites:1,invitationOnly:true,escape:true,history:'generic v2',errors});
} finally { await browser.close(); }
