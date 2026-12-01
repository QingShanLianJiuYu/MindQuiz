import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium } = requireBrowser('playwright');
const site = await startProductCandidate({ enableResearch: true, enableCareer: true });
let browser;

async function expectFocus(target) {
  assert.equal(await target.evaluate(el => el === document.activeElement), true,
    'expected focus on ' + await target.innerText());
}

try {
  browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
  for (const [test, url] of [['big-five', site.researchUrl], ['career-interests', site.careerUrl]]) {
    for (const view of [{ width: 1440, height: 900 }, { width: 640, height: 700 }]) {
      const narrow = view.width === 640;
      const context = await browser.newContext({ viewport: view, forcedColors: narrow ? 'active' : 'none', reducedMotion: 'reduce' });
      try {
        const page = await context.newPage();
        await page.route('**/*', route => new URL(route.request().url()).origin === site.origin ? route.continue() : route.abort());
        assert.equal((await page.goto(url)).status(), 200);
        const modal = page.getByRole('dialog');
        const heading = modal.locator('[data-quiz-heading]');
        const start = modal.locator('[data-action="start-test"]');
        const back = modal.locator('[data-action="close-modal"]');
        const details = modal.locator('.mq-scale-source');
        const summary = details.locator('summary');
        const links = details.locator('a[href]');
        await heading.waitFor();
        await expectFocus(heading);
        if (narrow) await page.evaluate(() => document.documentElement.style.zoom = 2);

        await page.keyboard.press('Tab');
        await expectFocus(start);
        await page.keyboard.press('Tab');
        await expectFocus(summary);
        assert.equal(await details.evaluate(el => el.open), false);
        await page.keyboard.press('Tab');
        await expectFocus(back);
        await page.keyboard.press('Shift+Tab');
        await expectFocus(summary);

        await page.keyboard.press('Enter');
        assert.equal(await details.evaluate(el => el.open), true);
        const linkCount = await links.count();
        assert.ok(linkCount >= 2);
        for (let index = 0; index < linkCount; index += 1) {
          await page.keyboard.press('Tab');
          await expectFocus(links.nth(index));
        }
        await page.keyboard.press('Tab');
        await expectFocus(back);
        await page.keyboard.press('Shift+Tab');
        await expectFocus(links.last());
        await page.keyboard.press('Escape');
        await modal.waitFor({ state: 'hidden' });
        assert.equal(page.url(), site.url);
        console.log(JSON.stringify({ test, view: [view.width, view.height], links: linkCount, closedWrap: true,
          openWrap: true, zoom: narrow ? 2 : 1, forcedColors: narrow, exit: true, result: 'pass' }));
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser?.close();
  await site.close();
}
