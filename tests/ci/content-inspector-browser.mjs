import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startContentInspector } from '../../scripts/serve-content-inspector.mjs';

const [candidate, baseline, profile = 'v31', baselineProfile = profile === 'v32' ? 'v31' : 'v3', ...extra] = process.argv.slice(2);
const matrix = {
  'v31:v3': {
    title: '版本对照 V3 → V3.1',
    deltaCounts: '新增 2 项，变更 1 项，移除 0 项',
    deltaDetails: /印样里，哪一格变了？[\s\S]+退潮邮亭[\s\S]+续练策略[\s\S]+上限 12 组/,
  },
  'v32:v31': {
    title: '版本对照 V3.1 → V3.2',
    deltaCounts: '新增 0 项，变更 3 项，移除 0 项',
    deltaDetails: /呈现[\s\S]*tide-letter-rc24-presentation-v1/,
  },
};
const comparisonExpected = matrix[`${profile}:${baselineProfile}`];
assert.ok(candidate && baseline && comparisonExpected && !extra.length,
  'Usage: node tests/ci/content-inspector-browser.mjs <candidate> <baseline> [v31 v3 | v32 v31]');
const manifestSha256 = createHash('sha256').update(await readFile(join(candidate, 'internal-manifest.json'))).digest('hex');
const evidence = process.env.MQ_INSPECTOR_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = await startContentInspector({ profile, directory: candidate, baseline: { profile: baselineProfile, directory: baseline } });
let browser;

async function journey(name, viewport, touch) {
  const context = await browser.newContext({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    const requests = [];
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    context.on('request', request => requests.push([request.method(), new URL(request.url())]));
    page.setDefaultTimeout(8000);
    await page.goto(site.url);
    const entry = page.locator('#entries');
    const select = page.locator('#detail');
    const task = control => touch ? control.tap() : control.press('Enter');
    const click = control => touch ? control.tap() : control.click();
    const image = path => evidence ? page.screenshot({ path: join(evidence, `${engine.name()}-${name}-${path}.png`) }) : null;
    await page.getByText('登记校验通过').waitFor();
    assert.match(await page.locator('#scope').innerText(), /12 个候选目录条目，1 项关联练习/);
    assert.equal(await entry.getByRole('button').count(), 13);
    assert.equal(await page.getByRole('button', { pressed: true }).count(), 1);
    await select.locator('img').evaluate(img => img.decode());
    await image('overview');

    const digest = page.locator('#artifact-label > details');
    await task(digest.locator('summary'));
    assert.equal(await digest.locator('code').innerText(), manifestSha256);
    await task(digest.locator('summary'));

    const comparison = page.locator('#comparison > summary');
    assert.equal(await comparison.innerText(), comparisonExpected.title);
    await task(comparison);
    const comparisonBody = page.locator('#comparison-body');
    assert.equal(await comparisonBody.locator('.diff-totals').innerText(), comparisonExpected.deltaCounts);
    if (comparisonExpected.deltaDetails) {
      assert.match(await comparisonBody.innerText(), comparisonExpected.deltaDetails);
    } else {
      assert.equal(await comparisonBody.locator('.diff-row').count(), 0);
    }
    await image('version-comparison');
    await task(comparison);
    const search = page.getByRole('searchbox', { name: '搜索' });
    await search.fill('NOT A REAL ITEM');
    assert.equal(await entry.getByRole('button').count(), 0);
    await page.getByText('没有符合条件的条目。', { exact: false }).waitFor();
    await task(page.getByRole('button', { name: '清除筛选' }));
    assert.equal(await search.evaluate(node => node === document.activeElement), true);
    assert.equal(await entry.getByRole('button').count(), 13);

    await page.getByLabel('内容类型').selectOption('observation');
    assert.equal(await entry.getByRole('button').count(), 1);
    const card = entry.getByRole('button', { name: /印样里/ });
    if (!touch) {
      await page.getByLabel('对照范围').focus();
      await page.keyboard.press('Tab');
      assert.equal(await card.evaluate(node => node === document.activeElement), true);
    }
    await task(card);
    const detailHeading = select.getByRole('heading', { name: '印样里，哪一格变了？' });
    assert.equal(await detailHeading.evaluate(node => node === document.activeElement), true);
    assert.match(await select.innerText(), /按各题正确项核对/);
    await select.getByText('observation-challenge-rc20-r02-content-v1', { exact: true }).waitFor();
    assert.equal(await select.getByText('待确认', { exact: true }).count(), 4);
    await select.locator('img').evaluate(img => img.decode());
    await click(select.getByText('查看材料 ID（4 道题）'));
    await select.getByText('OBS-04', { exact: true }).waitFor();
    await select.getByText('docs/evidence/rc20/observation/content-review.md', { exact: true }).first().waitFor();
    await image('observation-detail');

    await page.getByLabel('内容类型').selectOption('');
    await page.getByLabel('候选范围').selectOption('related');
    assert.equal(await entry.getByRole('button').count(), 1);
    assert.equal(await select.locator('img').count(), 0);
    assert.match(await select.innerText(), /仅关联入口/);

    await page.getByLabel('候选范围').selectOption('');
    await page.getByLabel('对照范围').selectOption('changed');
    if (profile === 'v31') {
      assert.equal(await entry.getByRole('button').count(), 1);
      assert.match(await entry.innerText(), /记忆/);
      await task(select.getByRole('button', { name: /读完一小段/ }));
      assert.match(await select.innerText(), /读完一小段，试着讲出来/);
    } else {
      assert.equal(await entry.getByRole('button').count(), 3);
      await task(entry.getByRole('button', { name: /退潮邮亭/ }));
      await select.getByText('tide-letter-rc24-presentation-v1', { exact: true }).waitFor();
      assert.equal(await comparisonBody.getByText('相关内容', { exact: true }).count(), 2);
      await page.getByLabel('对照范围').selectOption('new');
      assert.equal(await entry.getByRole('button').count(), 0);
      await task(page.getByRole('button', { name: '清除筛选' }));
      await search.fill('observation-challenge');
      assert.equal(await entry.getByRole('button').count(), 1);
      await task(select.getByRole('button', { name: /逻辑/ }));
      assert.match(await select.innerText(), /logic-challenge-p03-r03-content-v1/);
      assert.equal(await search.inputValue(), '');
    }
    assert.equal(await page.getByLabel('对照范围').inputValue(), '');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(errors, []);
    assert.ok(requests.every(([method, url]) => method === 'GET' && url.origin === site.origin && url.pathname.startsWith('/content-inspector/')));
    console.log(JSON.stringify({ browser: engine.name(), version: browser.version(), name, viewport,
      profile, baselineProfile, manifestSha256,
      catalog: 12, related: 1, missingFilter: true, coverDecoded: true, evidencePathVisible: true,
      keyboardOrTouch: true, versionDelta: comparisonExpected.deltaCounts, requests: requests.length, result: 'pass' }));
  } finally {
    await context.close();
  }
}

try {
  browser = await engine.launch({ executablePath });
  await journey('keyboard', { width: 1280, height: 900 }, false);
  await journey('touch', { width: 320, height: 660 }, true);
} finally {
  if (browser) await browser.close();
  await site.close();
}
