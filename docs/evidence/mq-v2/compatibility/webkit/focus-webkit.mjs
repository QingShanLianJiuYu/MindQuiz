import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { startProductCandidate } from './focus-source/scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(resolve(process.env.QA_BROWSER_DIR || '/workspace/scratch/mindquiz-dev/tools', 'package.json'));
const { webkit } = requireBrowser('playwright');

const sha = 'fc8a0c77bcac479fbb460986348a371664ec676a';
const site = await startProductCandidate({ enableResearch: true, enableCareer: true });
const browser = await webkit.launch({ headless: true, executablePath: webkit.executablePath() });
const profiles = [{ label:'desktop', width:1440,height:900 }, {label:'css-zoom',width:640,height:700}, {label:'css-zoom-forced-colors',width:640,height:700}];
const print = proof => console.log(JSON.stringify({ source: sha, engine:'WebKit', version:browser.version(), ...proof }));
const cssState = page => page.evaluate(() => ({
  zoom: getComputedStyle(document.documentElement).zoom,
  supportsCssZoom: CSS.supports('zoom', '2'),
  forcedColorsActive: matchMedia('(forced-colors: active)').matches,
  forcedColorsInactive: matchMedia('(forced-colors: none)').matches,
  width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth,
}));
let failures = 0;
try {
  const colorContext = await browser.newContext({ forcedColors: 'active' }).catch(error => {
    print({ check: 'forced-colors capability', supported: false, error: error.message });
    return null;
  });
  if (colorContext) {
    try {
      const page = await colorContext.newPage();
      await page.goto('data:text/html,<p>forced colors probe</p>');
      const css = await cssState(page);
      print({ check: 'forced-colors capability', requested: 'active', supported: css.forcedColorsActive, ...css });
    } catch (error) {
      print({ check: 'forced-colors capability', supported: false, error: error.message });
    } finally { await colorContext.close(); }
  }
  for (const [test, url] of [['big-five', site.researchUrl], ['career-interests', site.careerUrl]]) {
    for (const {label,width,height} of profiles) {
      const context = await browser.newContext({ viewport: {width,height}, reducedMotion: 'reduce', forcedColors: label.endsWith('forced-colors') ? 'active' : 'none' });
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      const trace = [];
      let css;
      try {
        await page.route('**/*', route => new URL(route.request().url()).origin === site.origin ? route.continue() : route.abort());
        assert.equal((await page.goto(url)).status(), 200);
        const modal = page.getByRole('dialog');
        const heading = modal.locator('[data-quiz-heading]');
        const start = modal.locator('[data-action="start-test"]');
        const back = modal.locator('[data-action="close-modal"]');
        const details = modal.locator('.mq-scale-source');
        const summary = details.locator('summary');
        const links = details.locator('a[href]');
        async function focus(step, node) {
          const actual = await page.evaluate(() => ({
            tag: document.activeElement.tagName, action: document.activeElement.dataset.action,
            text: document.activeElement.textContent.trim().slice(0, 65),
            tabindex: document.activeElement.getAttribute('tabindex'),
          }));
          trace.push({ step, ...actual });
          assert.equal(await node.evaluate(el => el === document.activeElement), true, step);
        }
        await heading.waitFor();
        await focus('heading', heading);
        if(label.startsWith('css-zoom')) await page.evaluate(() => document.documentElement.style.zoom = 2);
        css = await cssState(page);
        if (label.startsWith('css-zoom')) assert.equal(css.zoom, '2');
        if (label.endsWith('forced-colors')) assert.equal(css.forcedColorsActive, true);
        await page.keyboard.press('Tab');
        await focus('forward start', start);
        await page.keyboard.press('Tab');
        await focus('forward closed summary', summary);
        assert.equal(await details.evaluate(el => el.open), false);
        await page.keyboard.press('Tab');
        await focus('forward return from closed summary', back);
        await page.keyboard.press('Shift+Tab');
        await focus('backward closed summary', summary);
        await page.keyboard.press('Enter');
        assert.equal(await details.evaluate(el => el.open), true);
        const linkCount = await links.count();
        assert.ok(linkCount >= 2);
        for (let index = 0; index < linkCount; index += 1) {
          await page.keyboard.press('Tab');
          await focus('forward open source link ' + (index + 1), links.nth(index));
        }
        await page.keyboard.press('Tab');
        await focus('forward return after links', back);
        await page.keyboard.press('Shift+Tab');
        await focus('backward open source link ' + linkCount, links.last());
        await page.keyboard.press('Escape');
        await modal.waitFor({ state:'hidden' });
        assert.equal(page.url(), site.url);
        print({ test, profile:label, viewport:[width,height], links:linkCount, css, trace, escapedToDirectory:true, result:'pass' });
      } catch (error) {
        ++failures;
        print({ test, profile:label, viewport:[width,height], css, trace, error:error.message, result:'fail' });
        await page.screenshot({ path: new URL(`screenshots/focus-${test}-${label}-failure.png`,import.meta.url).pathname }).catch(() => {});
      } finally { await context.close(); }
    }
  }
  print({ check:'focus summary', failures });
  if (failures) process.exitCode = 1;
} finally {
  await browser.close();
  await site.close();
}
