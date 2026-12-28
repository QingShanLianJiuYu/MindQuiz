import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';

const [scope, url, out, asset] = process.argv.slice(2);
assert.ok(['five', 'v32', 'workbench'].includes(scope));
assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/(candidate|content-inspector)\/$/);
const { chromium } = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const browser = await chromium.launch({ executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
const origin = new URL(url).origin;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const save = (name, bytes) => writeFile(resolve(out, name), bytes, { flag: 'wx' });
const errors = [];
const context = await browser.newContext({
  viewport: scope === 'workbench' ? { width: 320, height: 568 } : { width: 375, height: 812 },
  reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: scope !== 'workbench',
});
context.setDefaultTimeout(8000);
await context.route('**/*', route => {
  if (new URL(route.request().url()).origin === origin) return route.continue();
  errors.push('external');
  return route.abort();
});
context.on('page', p => p.on('pageerror', err => errors.push(err.name)));
const page = await context.newPage();
const shot = name => page.screenshot({ path: resolve(out, name + '.png') });
const action = id => page.locator('[data-action="' + id + '"]');
const press = id => action(id).press('Enter');
const history = () => page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.history'));
const checkAsset = async request => {
  const response = await request;
  assert.equal(response.status(), 200);
  assert.equal(sha(await response.body()), asset);
};

async function card(variant, download) {
  const role = variant === 'role';
  const canvas = page.locator('.mq-share-preview canvas[data-card-variant="' + variant + '"]');
  await canvas.waitFor();
  assert.equal(await action('candidate-share-toggle').isChecked(), role);
  assert.equal(await page.locator('#mq-share-scope').count(), Number(role));
  assert.equal(await canvas.getAttribute('data-card-art-fallback'), null);
  for (const text of [await canvas.getAttribute('aria-label'), await page.locator('.mq-share-preview figcaption').innerText()]) {
    assert.equal(text.includes('狐狸'), role);
    assert.doesNotMatch(text, /主分|辅分|7 分|先试另一条路/);
  }
  const png = Buffer.from(await canvas.evaluate(node => node.toDataURL().split(',')[1]), 'base64');
  if (!download) return sha(png);
  const [file] = await Promise.all([page.waitForEvent('download'), press('candidate-download')]);
  const bytes = await readFile(await file.path());
  assert.equal(file.suggestedFilename(), '心测-' + (role ? '角色卡' : '邀请卡') + '-灵魂动物.png');
  assert.equal(sha(bytes), sha(png));
  await save(variant + '.png', bytes);
  return { name: file.suggestedFilename(), sha256: sha(bytes), bytes: bytes.length };
}
async function catalog() {
  const request = page.waitForResponse(origin + '/js/candidate-entry.js');
  await page.goto(url + 'tests/spirit-animal');
  await checkAsset(request);
  assert.equal(await history(), null);
  for (const [type, answers] of [['fox','CDBADBBCAC'], ['dolphin','AAAAAACDCB']]) {
    await press(type === 'fox' ? 'start-test' : 'restart-test');
    for (const value of answers) {
      await page.locator('#modal-content [data-option-id$="-' + value + '"]').press('Enter');
      await press('next-question');
    }
    await page.locator('[data-result-key="' + type + '"]').waitFor();
    assert.equal(await page.locator('[data-result-key]').count(), 1);
    if (type === 'dolphin') break;
    assert.match(await page.locator('.mq-score-note').innerText(), /辅分/);
    await press('candidate-share');
    const invite = await card('invite', true);
    await action('candidate-share-toggle').press('Space');
    const role = await card('role', true);
    assert.notEqual(role.sha256, invite.sha256);
    await action('candidate-share-toggle').press('Space');
    assert.equal(await card('invite', false), invite.sha256);
    await press('candidate-share-back');
    assert.equal(await history(), null);
    await save('cards.json', JSON.stringify({ invite, role, withdrawal: true }, null, 2) + '\n');
    await press('candidate-save');
    await page.getByRole('button', { name: '已保存摘要', exact: true }).waitFor();
  }
  const prior = await history();
  assert.deepEqual(JSON.parse(prior).map(row => row.winners.map(w => w.key)), [['fox']]);
  const toggle = page.locator('[data-check-summary]');
  const text = page.locator('#mq-local-summary');
  await toggle.press('Enter');
  assert.match(await text.innerText(), /狐狸/);
  await page.keyboard.down('Enter');
  assert.equal(await text.textContent(), '');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  assert.equal(await text.textContent(), '');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert.ok(await toggle.evaluate(el => document.activeElement === el));
  await shot('retracted');
  await page.keyboard.press('Enter');
  assert.match(await text.innerText(), /狐狸/);
  await shot('explicit');
  assert.equal(await history(), prior);
  return { held: 'collapsed', deliberate: 'fox', unchanged: sha(prior) };
}
async function editor() {
  const request = page.waitForResponse(origin + '/content-workbench/editor.js');
  await page.goto(origin + '/content-workbench/');
  await checkAsset(request);
  const name = page.locator('[data-path=name]');
  const summary = page.locator('[data-path=summary]');
  await page.locator('#new-id').fill('desk');
  await page.locator('#blank').click();
  await name.fill('雨后书桌');
  await summary.fill('虚构的周末计划，留作工作台进度回读。');
  await page.locator('#validate').click();
  await page.locator('#feedback.error button').first().waitFor();
  const point = await page.locator('#save-progress').evaluate(async node => {
    await document.fonts.ready;
    node.scrollIntoView({ block: 'center', behavior: 'instant' });
    const box = node.getBoundingClientRect();
    window.receipts = [];
    document.addEventListener('click', e => { if (e.isTrusted) window.receipts.push(e.target.id); }, true);
    return [Math.round(box.left + 40), Math.round(box.bottom - 9)];
  });
  const [file] = await Promise.all([page.waitForEvent('download'), page.mouse.click(...point)]);
  await page.locator('#confirm-download').waitFor();
  const hit = await page.evaluate(p => document.elementFromPoint(...p).id, point);
  assert.equal(hit, 'confirm-download');
  await page.mouse.down({ clickCount: 2 });
  await page.mouse.up({ clickCount: 2 });
  assert.deepEqual(await page.evaluate(() => window.receipts), ['save-progress', 'confirm-download']);
  await assert.rejects(file.path(), /acceptDownloads|cancel/i);
  await page.keyboard.press('Enter');
  assert.match(await page.locator('#status').innerText(), /请检查下载/);
  await shot('denied');
  await page.locator('#new-id').fill('another-fiction');
  const prompts = [];
  page.on('dialog', async d => { prompts.push(d.message()); await d.dismiss(); });
  await page.locator('#blank').click();
  assert.equal(prompts.length, 1);
  assert.match(prompts[0], /未保存或核对/);
  assert.equal(await name.inputValue(), '雨后书桌');
  assert.equal(await summary.inputValue(), '虚构的周末计划，留作工作台进度回读。');
  await shot('retained');
  return { point, hit, denied: true, prompted: true, keptBoth: true };
}
try {
  const results = scope === 'workbench' ? await editor() : await catalog();
  assert.deepEqual(errors, []);
  await save('result.json', JSON.stringify({ scope, asset, chromium: browser.version(), ...results, errors }, null, 2) + '\n');
} finally {
  await browser.close();
}
