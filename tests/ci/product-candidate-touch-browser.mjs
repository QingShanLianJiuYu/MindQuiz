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
async function repeatStart() {
  const viewport = { width: 375, height: 667 };
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const modal = page.locator('#modal-content');
  const start = modal.locator('[data-action="start-test"]');
  const options = modal.locator('[data-action="select-option"]');
  const answered = modal.locator('[data-quiz-answered]');
  try {
    await page.goto(site.origin + '/candidate/tests/spirit-animal/');
    await start.scrollIntoViewIfNeeded();
    const box = await start.boundingBox();
    const point = [Math.floor(box.x + box.width / 2), Math.floor(box.y + box.height / 2)];
    await page.touchscreen.tap(...point);
    const underFinger = await page.evaluate(([x, y]) => {
      const button = document.elementFromPoint(x, y)?.closest('[data-action="select-option"]');
      return button?.dataset.optionIndex;
    }, point);
    assert.notEqual(underFinger, undefined, 'The start button must have given way to a real answer target');
    await page.touchscreen.tap(...point);
    assert.equal(await answered.innerText(), '0', 'Repeated Start must not answer the first question');
    assert.equal(await modal.locator('[aria-pressed="true"][data-action="select-option"]').count(), 0);
    const deliberate = options.nth(underFinger === '0' ? 1 : 0);
    await deliberate.tap();
    assert.equal(await deliberate.getAttribute('aria-pressed'), 'true');
    assert.equal(await answered.innerText(), '1');
    console.log(JSON.stringify({ profile, engine: engine.name(), viewport, repeatStart: true, underFinger, result: 'pass' }));
  } finally {
    await page.close();
  }
}

async function repeatResume() {
  const viewport = { width: 320, height: 568 };
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const modal = page.locator('#modal-content');
  const action = name => modal.locator(`[data-action="${name}"]`).first();
  const option = id => modal.locator(`[data-option-id="${id}"]`);
  const saved = async (question, choices) => {
    await modal.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    const raw = await page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.draft.spirit-animal'));
    const record = JSON.parse(raw);
    assert.equal(record.questionId, question);
    assert.deepEqual(record.choices, choices);
    return raw;
  };
  try {
    await page.goto(site.origin + '/candidate/tests/spirit-animal/');
    await action('start-test').tap();
    await action('candidate-draft').tap();
    // Opt-in announces success. Later questions redraw the panel, so check
    // the completed write itself after every transition.
    await modal.locator('[data-candidate-draft-status]').filter({ hasText: '本机已保存进度' }).waitFor();
    await saved('A-01', {});
    await option('A-01-C').tap();
    await saved('A-01', { 'A-01': 'A-01-C' });
    await action('next-question').tap();
    await saved('A-02', { 'A-01': 'A-01-C' });
    await option('A-02-B').tap();
    const before = await saved('A-02', { 'A-01': 'A-01-C', 'A-02': 'A-02-B' });
    await page.reload();
    const resume = action('resume-test');
    await resume.scrollIntoViewIfNeeded();
    const box = await resume.boundingBox();
    const point = [Math.floor(box.x + box.width / 2), Math.floor(box.y + box.height - 4)];
    await page.touchscreen.tap(...point);
    const target = await page.evaluate(([x, y]) =>
      document.elementFromPoint(x, y)?.closest('[data-option-id]')?.dataset.optionId, point);
    assert.equal(target, 'A-02-A', 'the repeated touch would land on another answer');
    await page.touchscreen.tap(...point);
    await modal.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    assert.equal(await option('A-02-B').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.draft.spirit-animal')), before);
    console.log(JSON.stringify({ profile, engine: engine.name(), viewport, repeatResume: true, draftPreserved: true, result: 'pass' }));
  } finally {
    await page.close();
  }
}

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
  await repeatStart();
  await repeatResume();
  await repeatNext(320, 600);
  await repeatNext(390, 844);
} finally {
  await browser?.close();
  await site.close();
}
