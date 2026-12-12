import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';

const [dir, engine] = process.argv.slice(2);
assert.ok(['chromium', 'webkit'].includes(engine));
const cwd = resolve(dir);
const runtime = createRequire(process.env.QA_BROWSER_DIR ?
  resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url)('playwright')[engine];
const print = row => console.log(JSON.stringify({ engine, ...row }));
const receipt = JSON.parse(await readFile(resolve(dir, 'receipt.json')));
const checked = JSON.parse(execFileSync(process.execPath, ['start.mjs', '--check'], { cwd }));
assert.deepEqual(checked, { profile: 'five', tests: 5, verifiedFiles: 46 });
assert.equal(receipt.source.commit, '75f82bd775e215bd125bffe5ff4d0448f8cee853');
assert.equal(receipt.manifestSha256, '0d56da58fc778f96b7db3e04299756a620116cb210c888b45ce1a96c070dc828');
assert.equal(receipt.source.checkoutDirty, false);
print({ checked, source: receipt.source.commit, manifest: receipt.manifestSha256 });
const child = spawn(process.execPath, ['start.mjs'], { cwd, stdio: ['ignore', 'pipe', 'inherit'] });
const done = once(child, 'exit');
let browser;
try {
  const [url] = await once(createInterface({ input: child.stdout }), 'line');
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/candidate\/$/);
  const origin = new URL(url).origin;
  browser = await runtime.launch({
    executablePath: engine === 'webkit' ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE,
  });
  const ctx = await browser.newContext({
    viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, acceptDownloads: true,
    reducedMotion: 'reduce',
  });
  const errors = [];
  const downloads = [];
  const page = await ctx.newPage();
  page.setDefaultTimeout(7500);
  page.on('pageerror', e => errors.push(e.message));
  page.on('download', d => downloads.push(d.suggestedFilename()));
  await ctx.route('**/*', route => {
    const request = route.request();
    const u = new URL(request.url());
    if (u.origin === origin && !u.search && request.method() === 'GET') return route.continue();
    errors.push('Unexpected request');
    return route.abort();
  });
  // Hold only delivery of a real encoded PNG. Do not stub the renderer or downloader.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    window.encoded = [];
    HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
      original.call(this, blob => window.encoded.push(() => callback(blob)), ...args);
    };
  });
  const action = value => page.locator('[data-action="' + value + '"]');
  const toggle = action('candidate-share-toggle');
  const preview = variant => page.locator('.mq-share-preview canvas[data-card-variant="' + variant + '"]');
  const start = async () => {
    await action('candidate-download').tap();
    await page.waitForFunction(() => window.encoded.length === 1);
    assert.equal(await action('candidate-download').isDisabled(), true);
  };
  const release = async () => page.evaluate(async () => {
    window.encoded.shift()();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.goto(url);
  await page.locator('[data-action="open-intro"][data-test-id="spirit-animal"]').waitFor();
  assert.equal(await page.locator('[data-action="open-intro"]').count(), 5);
  await page.locator('[data-action=open-intro][data-test-id=spirit-animal]').tap();
  await action('start-test').tap();
  for (const c of 'CDBADBBCAC') {
    const option = page.locator('[data-option-index="' + 'ABCD'.indexOf(c) + '"]');
    await option.tap();
    assert.equal(await option.getAttribute('aria-pressed'), 'true');
    await action('next-question').tap();
  }
  assert.equal(await page.locator('.mq-report-heading h2').innerText(), '狐狸');
  const fox = page.locator('[data-result-key=fox]');
  const firstReason = await fox.locator('.mq-result-rationale').innerText();
  assert.ok(firstReason.includes('想把有点冷场的气氛聊开') && firstReason.includes('智囊团'));
  const ledger = fox.locator('.mq-breakdown');
  assert.equal(await ledger.evaluate(el => el.open), false);
  await ledger.locator('summary').tap();
  await ledger.locator('li').first().waitFor();
  const credits = await ledger.locator('li b').allTextContents();
  assert.deepEqual(credits,['辅分 +2','辅分 +2','辅分 +1','辅分 +1','辅分 +1']);
  if (process.env.MQ_TOUR_DIR) {
    await fox.locator('[data-result-heading]').evaluate(n => n.scrollIntoView());
    await page.screenshot({path:resolve(process.env.MQ_TOUR_DIR, engine + '-reason.png'),animations:'disabled'});
  }
  print({ foxScore:7, actualEvidence:true, credits });
  await ledger.locator('summary').tap();
  await action('candidate-share').tap();
  assert.equal(await toggle.isChecked(), false);
  await preview('invite').waitFor();
  assert.equal(await action('candidate-copy-link').count(), 0);
  const invitation = await preview('invite').evaluate(canvas => canvas.toDataURL());
  const caption = await page.locator('.mq-share-preview figcaption').innerText();
  assert.doesNotMatch(caption, /狐狸/);
  assert.match(caption, /如果我们在森林里迷了路，.*？[\s\S]*找地标.*喊齐同伴[\s\S]*先互猜，再揭晓。/u);
  const scope = page.locator('#mq-share-scope');
  assert.equal(await scope.count(), 0);
  print({ conversation: 'forest', choices: 2, scopeHidden: true });
  for (const recheck of [false, true]) {
    await toggle.tap();
    await preview('role').waitFor();
    await start();
    await toggle.tap();
    if (recheck) await toggle.tap();
    await preview(recheck ? 'role' : 'invite').waitFor();
    await release();
    assert.deepEqual(downloads, []);
    assert.ok(await action('candidate-download').isEnabled());
    print({ cancelledRole: true, recheck, staleDownloads: downloads.length });
    if (recheck) await toggle.tap();
  }
  for (const variant of ['invite', 'role']) {
    if (variant === 'role') await toggle.tap();
    await preview(variant).waitFor();
    if (variant === 'role') {
      assert.ok((await scope.innerText()).includes('狐狸'));
      assert.equal(await action('candidate-download').getAttribute('aria-describedby'), 'mq-share-scope');
      print({ namedBeforeDownload: true });
    } else assert.equal(await scope.count(), 0);
    const buttonName = variant === 'invite' ? '下载邀请卡' : '下载角色卡';
    assert.equal(await action('candidate-download').innerText(), buttonName);
    if (process.env.MQ_CARD_SCREEN_DIR) await page.screenshot({
      path: resolve(process.env.MQ_CARD_SCREEN_DIR, engine + '-' + variant + '.png'), animations: 'disabled',
    });
    const rendered = await preview(variant).evaluate(canvas => canvas.toDataURL());
    assert.equal(rendered === invitation, variant === 'invite');
    await start();
    const pending = page.waitForEvent('download');
    await release();
    const saved = await pending;
    assert.equal(await saved.failure(), null);
    await page.getByText('图片已交给浏览器下载。').waitFor();
    assert.equal(await action('candidate-download').innerText(), buttonName);
    assert.equal(saved.suggestedFilename(), (variant === 'invite' ? '心测-邀请卡-灵魂动物.png' : '心测-角色卡-灵魂动物.png'));
    const bytes = await readFile(await saved.path());
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16), 960);
    const match = await preview(variant).evaluate(async (canvas, data) => {
      const image = document.createElement('img');
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      if (image.naturalWidth !== canvas.width || image.naturalHeight !== canvas.height) return false;
      const copy = document.createElement('canvas');
      const w = copy.width = canvas.width;
      const h = copy.height = canvas.height;
      copy.getContext('2d').drawImage(image, 0, 0);
      const pixels = c => c.getContext('2d').getImageData(0, 0, w, h).data;
      const actual = pixels(copy);
      return pixels(canvas).every((value, i) => value === actual[i]);
    }, bytes.toString('base64'));
    assert.equal(match, true);
    print({ variant, filename: saved.suggestedFilename(), width: bytes.readUInt32BE(16),
      height: bytes.readUInt32BE(20), size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), match });
  }
  await action('candidate-share-back').tap();
  await action('candidate-share').tap();
  await preview('invite').waitFor();
  assert.equal(await toggle.isChecked(), false);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, encoded.length]), [0, 0, 0]);
  assert.equal(downloads.length, 2);
  assert.deepEqual(errors, []);
  print({ version: browser.version(), freshInvite: true, downloads: downloads.length, noStorage: true, errors });
  // Continue on the very same device after a successful download.
  await action('candidate-share-back').tap();
  await action('candidate-save').tap();
  await page.getByRole('button', { name: '已保存摘要' }).waitFor();
  await page.locator('.mq-report-tools [role="status"]').filter({hasText:'小行动'}).waitFor();
  const historyKey = 'mindquiz.p02-r01.history';
  const stored = target => target.evaluate(key => localStorage.getItem(key), historyKey);
  const before = await stored(page);
  const [row] = JSON.parse(before);
  assert.deepEqual(Object.keys(row).sort(), ['completedAt','testId','testName','version','winners']);
  assert.deepEqual(row.winners,[{key:'fox',name:'狐狸'}]);
  assert.equal(row.version.report, 'spirit-animal-p02-r02-report-v3');
  await page.close();
  const reopen = async () => {
    const tab = await ctx.newPage();
    tab.on('pageerror', e => errors.push(e.message));
    tab.on('download', d => downloads.push(d.suggestedFilename()));
    tab.setDefaultTimeout(8500);
    await tab.goto(url);
    await tab.locator('[href="#history-section"]').first().tap();
    await tab.locator('[data-action="candidate-history"]').waitFor();
    return tab;
  };
  const next = await reopen();
  const capture = name => process.env.MQ_TOUR_DIR ? next.screenshot({
    path:resolve(process.env.MQ_TOUR_DIR, engine + '-' + name + '.png'),animations:'disabled',
  }) : null;
  const open = next.locator('[data-action="candidate-history"]');
  await capture('history');
  await open.tap();
  const reader = next.locator('.mq-history-reader');
  const practice = reader.locator('[data-history-practice]');
  await practice.waitFor();
  assert.equal(await practice.getAttribute('aria-expanded'),'false');
  assert.equal(await reader.locator('[data-result-key],[data-action=candidate-share],.mq-breakdown').count(),0);
  await capture('closed');
  await practice.tap();
  assert.equal(await practice.getAttribute('aria-expanded'),'true');
  const wanted = '下次一个小计划卡住，问一句「除了等回复，我还能找谁确认？」只试一条备选。';
  assert.ok((await reader.innerText()).includes(wanted));
  assert.equal(before,await stored(next));
  await capture('open');
  await next.reload();
  await open.tap();
  assert.equal(await practice.getAttribute('aria-expanded'),'false');
  await practice.tap();
  const cleaner = await reopen();
  await cleaner.locator('[data-action=candidate-clear-history]').tap();
  const cancel = cleaner.locator('[data-action=candidate-remove-cancel]');
  assert.ok(await cancel.evaluate(node=>node===document.activeElement));
  assert.equal(await stored(cleaner),before);
  await cancel.tap();
  assert.ok((await reader.innerText()).includes(wanted));
  await cleaner.locator('[data-action=candidate-clear-history]').tap();
  await cleaner.locator('[data-action=candidate-remove-confirm]').tap();
  await cleaner.locator('#history-container [role=status]').filter({hasText:'已清除本机历史中的全部 1 条摘要'}).waitFor();
  await next.bringToFront();
  await reader.getByText('这条摘要已在其他页面清除',{exact:true}).waitFor();
  assert.equal(await reader.locator('button').count(),0);
  assert.ok(!(await reader.innerText()).includes(wanted));
  assert.equal(null,await stored(next));
  await capture('expired');
  assert.deepEqual(await next.evaluate(() => [localStorage.length, sessionStorage.length]),[0,0]);
  assert.equal(downloads.length,2);
  assert.deepEqual(errors,[]);
  print({ touch:true, cancelPreserved:true, confirmed:true, reopenedOnSameOrigin:true, disappearedAfterClear:true, collapsedAfterRefresh:true,
    savedFields:Object.keys(row).sort(), extraDownloads:downloads.length-2, errors });
  await ctx.close();
} finally {
  try { await browser?.close(); } finally {
    child.kill('SIGINT');
    const [code, signal] = await done;
    print({ code, signal });
    assert.equal(code, 0);
  }
}
