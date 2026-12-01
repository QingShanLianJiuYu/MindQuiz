import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { samples } from './questions.js';
import { reports } from './reports.js';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE ?? 'playwright');
const origin = new URL(process.env.MINDQUIZ_PROTO_URL ?? 'http://127.0.0.1:8774/');
const evidencePath = resolve(process.env.MINDQUIZ_EVIDENCE_DIR ?? './evidence-local');
await mkdir(evidencePath, { recursive: true });

const devices = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'mobile', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox'],
});
const results = [];

async function capture(page, name) {
  await page.locator('h1').waitFor();
  await page.locator('main img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, name + ' overflow');
  await page.screenshot({ path: resolve(evidencePath, name + '.png'), animations: 'disabled' });
}

try {
  for (const direction of ['a', 'b', 'c']) {
    for (const { name, ...device } of devices) {
      const context = await browser.newContext({ ...device, locale: 'zh-CN', reducedMotion: 'reduce', acceptDownloads: true });
      const page = await context.newPage();
      const pageErrors = [];
      const foreignRequests = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      page.on('request', request => {
        const url = new URL(request.url());
        if (url.protocol === 'http:' && url.origin !== origin.origin || url.protocol === 'https:') {
          foreignRequests.push(url.origin + url.pathname);
        }
      });

      for (const sample of samples) {
        const prefix = direction + '-' + name;
        const shot = sample.id === 'spirit-animal';
        const url = new URL(origin);
        url.searchParams.set('direction', direction);
        url.hash = 'home';
        await page.goto(url.href);
        assert.equal(await page.locator('.sample-item').count(), 3);
        assert.equal(await page.locator('body').getAttribute('data-direction'), direction);
        if (shot) await capture(page, prefix + '-01-home');
        await page.locator(`a[href="#test/${sample.id}"]`).click();
        await page.getByRole('button', { name: '开始答题' }).waitFor();
        if (shot) await capture(page, prefix + '-02-detail');
        await page.getByRole('button', { name: '开始答题' }).click();
        await page.getByRole('radio').first().waitFor();
        assert.ok(await page.getByRole('button', { name: '下一题' }).isDisabled());
        assert.ok(await page.getByRole('button', { name: '上一题' }).isDisabled());
        if (shot) await capture(page, prefix + '-03-quiz');

        for (let index = 0; index < sample.questions.length; index += 1) {
          const question = sample.questions[index];
          assert.equal(await page.locator('h1').textContent(), question.text);
          await page.getByRole('radio').first().check();
          const label = index === sample.questions.length - 1 ? '查看结果' : '下一题';
          await page.getByRole('button', { name: label }).click();
        }

        await page.getByRole('link', { name: '预览分享' }).waitFor();
        const result = await page.locator('h1').textContent();
        const allowed = sample.id === 'spirit-animal'
          ? Object.values(sample.results).map(entry => entry.name)
          : Object.values(reports[sample.id]).map(entry => entry.headline);
        assert.ok(allowed.includes(result));
        assert.equal(await page.locator('.more .sample-item').count(), 2);
        assert.equal(await page.evaluate(() => localStorage.length), 0);
        if (shot) await capture(page, prefix + '-04-report');

        await page.getByRole('link', { name: '预览分享' }).click();
        await page.getByRole('button', { name: '下载卡片' }).waitFor();
        if (sample.id === 'happiness-source') assert.equal(await page.locator('#share-result').count(), 0);
        else assert.ok(!(await page.locator('#share-result').isChecked()));
        if (shot) {
          await capture(page, prefix + '-05-share');
          const [download] = await Promise.all([
            page.waitForEvent('download'),
            page.getByRole('button', { name: '下载卡片' }).click(),
          ]);
          const pngPath = resolve(evidencePath, prefix + '-download.png');
          await download.saveAs(pngPath);
          const png = await readFile(pngPath);
          assert.equal(png.subarray(1, 4).toString(), 'PNG');
          assert.ok(png.length > 1000);
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        results.push({ direction, viewport: name, sample: sample.id, status: 'passed',
          mainJourney: 'home → detail → complete answers → report → share', result,
          screenshotStages: shot ? 5 : 0, pngVerified: shot });
      }

      assert.deepEqual(pageErrors, []);
      assert.deepEqual(foreignRequests, []);
      await context.close();
    }
  }
} finally {
  await browser.close();
}

await writeFile(resolve(evidencePath, 'core-paths.json'), JSON.stringify(results, null, 2) + '\n');
console.log(results.length + ' journeys passed, 30 viewport captures and 6 PNG downloads verified');
