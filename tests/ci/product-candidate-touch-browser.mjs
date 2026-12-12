import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const [artifact, profile = 'five'] = process.argv.slice(2);
assert.ok(artifact, 'Supply an independently verified artifact directory.');
const require = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = require('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;

const root = resolve(artifact);
const site = profile === 'five' ? await startCandidateArtifact({ root }) : await startInternalCandidate(root, { profile });
let browser;
async function repeatNext(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
  const modal = page.locator('#modal-content');
  const action = name => modal.locator(`[data-action="${name}"]`).first();
  const selected = modal.locator('[data-action="select-option"][aria-pressed="true"]');
  const question = modal.locator('[data-quiz-current]');
  const answered = modal.locator('[data-quiz-answered]');

  await page.goto(site.origin + '/candidate/tests/communication-style/');
  await action('start-test').tap();
  await action('select-option').tap();
  const next = action('next-question');
  await next.scrollIntoViewIfNeeded();
  const bounds = await next.boundingBox();
  const point = [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2];
  await page.touchscreen.tap(...point);
  const newTarget = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[data-action]')?.dataset.action, point);
  // The shorter screen hits a button directly. On a taller screen Chromium
  // can adjust a touch in the gap onto the last option of the new question.
  if (width === 320) assert.equal(newTarget, 'select-option', 'The second tap must actually hit an option in the newly drawn question.');
  await page.touchscreen.tap(...point);
  assert.equal(await question.innerText(), '2');
  assert.equal(await answered.innerText(), '1', 'A tap intended for Next must never record an answer on the newly drawn question.');
  assert.equal(await selected.count(), 0);

  await next.press('Enter');
  assert.match(await modal.locator('#candidate-question-error').innerText(), /请先选择/);
  const option = action('select-option');
  await option.tap();
  assert.equal(await option.getAttribute('aria-pressed'), 'true');
  assert.equal(await answered.innerText(), '2');
  await next.press('Enter');
  assert.equal(await question.innerText(), '3');
  assert.equal(await answered.innerText(), '2');
  assert.equal(await selected.count(), 0);
  console.log(JSON.stringify({ profile, engine: engine.name(), viewport: [width, height], point, result: 'pass' }));
  await page.close();
}

try {
  browser = await engine.launch({ executablePath });
  await repeatNext(320, 600);
  await repeatNext(390, 844);
} finally {
  await browser?.close();
  await site.close();
}
