import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const [artifact] = process.argv.slice(2);
assert.ok(artifact, 'Supply the verified V3.1 artifact directory.');
const require = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = require('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = await startInternalCandidate(artifact, { profile: 'v31' });
const weighted = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role',
  'relationship-plans', 'twilight-station-story'];
let browser;
try {
  browser = await engine.launch({ executablePath });
  const page = await browser.newPage({ viewport: { width: 320, height: 600 }, isMobile: true, hasTouch: true });
  const start = page.locator('#modal-content [data-action="start-test"]');
  const positions = {};
  for (const id of weighted) {
    await page.goto(site.origin + '/candidate/tests/' + id + '/');
    await start.waitFor();
    const { y, height } = await start.boundingBox();
    assert.ok(y >= 0 && y + height <= 600, `Start is not visible without scrolling for ${id}.`);
    assert.ok(height >= 44);
    positions[id] = Math.round(y + height);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const detailsFirst = () => start.evaluate(button => Boolean(button.closest('.mq-actions').previousElementSibling?.matches('.mq-intro-copy')));
  await page.waitForFunction(() => document.querySelector('.mq-intro-copy + .mq-actions'));
  assert.equal(await detailsFirst(), true);
  await start.focus();
  await page.setViewportSize({ width: 320, height: 600 });
  await page.waitForFunction(() => document.querySelector('.mq-save-hint + .mq-intro-copy'));
  assert.equal(await start.evaluate(node => node === document.activeElement), true);
  await page.keyboard.press('Enter');
  await page.locator('[data-quiz-current]').waitFor();
  assert.equal(await page.locator('[data-quiz-current]').innerText(), '1');
  console.log(JSON.stringify({ engine: engine.name(), visibleStarts: weighted.length, positions, liveResizeKeyboard: true, result: 'pass' }));
} finally {
  await browser?.close();
  await site.close();
}
