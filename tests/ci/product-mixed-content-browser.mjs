import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const [artifact, profile = 'v32'] = process.argv.slice(2);
assert.ok(artifact, 'Supply the verified internal artifact.');
const require = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = require('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = await startInternalCandidate(artifact, { profile });
let browser;
try {
  browser = await engine.launch({ executablePath });
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
  const modal = page.locator('#modal-content');
  const action = name => modal.locator(`[data-action="${name}"]`).first();
  await page.goto(site.origin + '/candidate/');
  await page.getByRole('navigation', { name: '按主题浏览' }).waitFor();
  assert.equal(await page.locator('#tests-section .mq-test').count(), 12);
  assert.equal(await page.locator('#tests-section .mq-section-head p').innerText(), '免登录 · 小测、练习和故事');
  assert.match(await page.locator('.mq-hero p').innerText(), /原创故事.*认知练习.*日常选择/);
  assert.match(await page.locator('#candidate-privacy').innerText(), /练习.*故事.*仅支持保存的内容/s);
  const station = page.locator('[data-test-id="twilight-station-story"]');
  assert.match(await station.locator('.mq-metadata').innerText(), /^8 幕/);
  await station.click();
  assert.equal(await action('start-test').innerText(), '走进车站');
  assert.match(await modal.locator('.mq-facts').innerText(), /幕数.*8 幕.*故事尾声/s);
  await action('start-test').click();
  const next = action('next-question');
  for (let scene = 1; scene <= 8; scene += 1) {
    assert.match(await modal.locator('.mq-progress label').innerText(), new RegExp(`第 ${scene} 幕 / 共 8 幕`));
    assert.equal(await next.innerText(), scene === 8 ? '读尾声' : '下一幕');
    await action('select-option').click();
    await next.click();
  }
  await action('restart-test').waitFor();
  assert.equal(await action('restart-test').innerText(), '从头再选');
  assert.equal(await modal.locator('.mq-report-heading .mq-category').innerText(), '故事尾声');
  assert.equal(await action('candidate-save').count(), 0);

  await page.goto(site.origin + '/candidate/research/observation-challenge/');
  await action('start-test').click();
  for (let round = 1; round <= 4; round += 1) {
    assert.match(await modal.locator('.mq-progress label').innerText(), new RegExp(`第 ${round} 回合 / 共 4 回合`));
    assert.equal(await next.innerText(), round === 4 ? '查看本次核对' : '下一回合');
    await action('select-option').click();
    await next.click();
  }
  assert.equal(await modal.locator('[data-observation-count]').innerText(), '1');
  await modal.getByRole('link', { name: '试试找规律' }).click();
  await page.waitForURL('**/candidate/research/logic-challenge/');
  await action('start-test').waitFor();

  await page.goto(site.origin + '/candidate/research/study-recall-practice/');
  await page.getByRole('button', { name: '直接看对照' }).click();
  await page.getByRole('link', { name: '试试数字顺序记忆' }).click();
  await page.waitForURL('**/candidate/research/sequence-memory/');
  await page.locator('[data-memory-stage="intro"]').waitFor();
  await page.getByRole('heading', { name: '怎样练习' }).waitFor();

  await page.goto(site.origin + '/candidate/research/daily-reset-reflection/');
  await page.getByRole('button', { name: '一起看两种做法' }).click();
  assert.equal(await page.locator('[data-reset-plan]').count(), 2);
  assert.match(await page.locator('.reset-sheet').innerText(), /可以先不选/);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  console.log(JSON.stringify({ profile, engine: engine.name(), kinds: ['weighted-story', 'observation', 'study', 'reflection'], result: 'pass' }));
} finally {
  await browser?.close();
  await site.close();
}
