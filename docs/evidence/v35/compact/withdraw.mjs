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
assert.equal(receipt.source.commit, '86e0f4cab5f0def4a6ad58f916bd59c8a9ec3122');
assert.equal(receipt.manifestSha256, '2b5c7dc2b108120b21f7ac5439eb73cff6e17798e40da24f7772399f2d448883');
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
  await action('candidate-share').tap();
  assert.equal(await toggle.isChecked(), false);
  await preview('invite').waitFor();
  assert.equal(await action('candidate-copy-link').count(), 0);
  const invitation = await preview('invite').evaluate(canvas => canvas.toDataURL());
  assert.doesNotMatch(await page.locator('.mq-share-preview figcaption').innerText(), /狐狸/);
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
  await ctx.close();
} finally {
  try { await browser?.close(); } finally {
    child.kill('SIGINT');
    const [code, signal] = await done;
    print({ code, signal });
    assert.equal(code, 0);
  }
}
