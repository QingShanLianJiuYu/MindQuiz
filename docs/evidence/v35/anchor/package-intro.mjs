import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';

const [dir, engine, output] = process.argv.slice(2);
assert.ok(['chromium', 'webkit'].includes(engine));
const cwd = resolve(dir);
const runtime = createRequire(process.env.QA_BROWSER_DIR ?
  resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url)('playwright')[engine];
const print = row => console.log(JSON.stringify({ engine, ...row }));
const receipt = JSON.parse(await readFile(resolve(dir, 'receipt.json')));
const checked = JSON.parse(execFileSync(process.execPath, ['start.mjs', '--check'], { cwd }));
assert.deepEqual(checked, { profile: 'five', tests: 5, verifiedFiles: 46 });
assert.equal(receipt.source.commit, 'f66d9178676bb41db198bd3df9ef64459d838d98');
assert.equal(receipt.manifestSha256, '13cabde7554b455e7a30d6aed5d06f78faee17b789962eb1895d803dc3dfdb72');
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
    viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true, acceptDownloads: true,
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
  const action = name => page.locator('#modal-content [data-action="'+name+'"]');
  await page.goto(url);
  await page.locator('.mq-test[data-test-id="spirit-animal"]').tap();
  await action('start-test').tap();
  for (const letter of 'CDBADBBCAC') {
    await page.locator('[data-option-id$="-'+letter+'"]').press('Enter');
    await action('next-question').press('Enter');
  }
  const report = page.locator('[data-result-key="fox"]');
  await report.waitFor();
  const before = await report.textContent();
  const links = action('open-recommend');
  assert.deepEqual(await links.evaluateAll(nodes => nodes.map(el => el.dataset.testId)),
    ['communication-style','happiness-source','ei-person','meeting-role']);
  const team = links.last();
  await team.tap();
  await action('start-test').waitFor();
  await page.evaluate(() => document.fonts.ready);
  const y = await action('start-test').evaluate(el => {
    const r=el.getBoundingClientRect();
    return [r.top,r.bottom,el.contains(document.elementFromPoint(r.left+2,r.bottom-3))];
  });
  assert.ok(y[0]>0 && y[1]<=568 && y[2]);
  const data = await page.screenshot({path:resolve(output,engine+'-320-team.png')});
  await page.locator('[data-report-return]').tap();
  await report.waitFor();
  assert.equal(await report.textContent(),before);
  assert.ok(await team.evaluate(el=>el===document.activeElement));
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(errors,[]);
  assert.deepEqual(downloads,[]);
  print({version:browser.version(),recovered:true,y,downloads,errors,image:createHash('sha256').update(data).digest('hex')});
  await ctx.close();
} finally {
  try { await browser?.close(); } finally {
    child.kill('SIGINT');
    const [code, signal] = await done;
    print({ code, signal });
    assert.equal(code, 0);
  }
}
