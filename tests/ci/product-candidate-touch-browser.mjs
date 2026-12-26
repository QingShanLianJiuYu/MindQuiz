import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
async function heldActivation() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const action = name => page.locator('[data-action="' + name + '"]');
  const key = 'mindquiz.p02-r01.history';
  const raw = () => page.evaluate(k => navigator.locks.request(k, () => localStorage.getItem(k)), key);
  async function repeatAfterTab(trigger, confirm) {
    await trigger.focus();
    await page.keyboard.down('Enter');
    await page.keyboard.press('Tab');
    assert.ok(await confirm.evaluate(node => document.activeElement === node));
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.ok(await confirm.isVisible(), 'auto-repeat after a focus move must leave the decision pending');
    assert.ok(await confirm.evaluate(node => document.activeElement === node));
  }
  try {
    await page.goto(site.origin + '/candidate/tests/spirit-animal');
    await action('start-test').press('Enter');
    await page.keyboard.press('3');
    const leave = page.locator('[data-confirm=exit]');
    await repeatAfterTab(action('close-modal'), leave);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[aria-pressed=true][data-option-index]').getAttribute('data-option-index'), '2');
    for (const digit of '3421422313') {
      await page.keyboard.press(digit);
      await action('next-question').press('Enter');
    }
    await action('candidate-share').press('Enter');
    await action('candidate-share-toggle').press('Space');
    const canvas = page.locator('canvas[data-card-variant=role]');
    const png = await canvas.evaluate(node => node.toDataURL().split(',')[1]);
    const downloads = [];
    page.on('download', file => downloads.push(file));
    const download = action('candidate-download');
    const ready = () => page.locator('[data-action=candidate-download]:enabled:focus').waitFor();
    await download.focus();
    await Promise.all([page.waitForEvent('download'), page.keyboard.down('Enter')]);
    await ready();
    await page.keyboard.down('Enter');
    await ready();
    await page.keyboard.up('Enter');
    await Promise.all([page.waitForEvent('download'), download.press('Enter')]);
    await ready();
    assert.equal(downloads.length, 2, 'only independent key presses may download the selected card');
    for (const item of downloads) {
      assert.equal(item.suggestedFilename(), '心测-角色卡-灵魂动物.png');
      assert.equal((await readFile(await item.path())).toString('base64'), png);
    }
    await action('candidate-share-back').press('Enter');
    const details = page.locator('[data-result-key=fox] .mq-breakdown');
    await details.locator('summary').press('Enter');
    await action('candidate-save').press('Enter');
    // Saving also disables the button while the storage lock is pending.
    await page.getByRole('button', { name: '已保存摘要', exact: true }).waitFor();
    assert.ok(await action('candidate-save').isDisabled());
    assert.ok(await details.evaluate(node => node.open), 'saving a summary preserves the full scoring view');
    await page.goto(site.origin + '/candidate/#history-section');
    const initial = await raw();
    assert.ok(initial);
    assert.deepEqual(JSON.parse(initial).map(entry => entry.testId), ['spirit-animal']);
    const confirm = action('candidate-remove-confirm');
    await repeatAfterTab(action('candidate-clear-history'), confirm);
    assert.equal(await raw(), initial);
    await confirm.press('Enter');
    await confirm.waitFor({ state: 'detached' });
    assert.equal(await raw(), null);
    console.log(JSON.stringify({ profile, engine: engine.name(), heldActivation: true, result: 'pass' }));
  } finally { await page.close(); }
}

async function numericShortcuts() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const action = name => page.locator('#modal-content [data-action="' + name + '"]');
  const picked = () => page.locator('[data-option-index][aria-pressed=true]').evaluateAll(
    nodes => nodes.map(node => Number(node.dataset.optionIndex) + 1));
  try {
    for (const [id, count] of [['meeting-role', 5], ['spirit-animal', 4]]) {
      await page.goto(site.origin + '/candidate/tests/' + id);
      await action('start-test').press('Enter');
      assert.equal(await action('select-option').count(), count);
      await page.keyboard.press('4');
      assert.deepEqual(await picked(), [4]);
      for (const chord of ['Control+1', 'Alt+2', 'Meta+3']) {
        await page.keyboard.press(chord);
        assert.deepEqual(await picked(), [4], 'a modified key must not change an answer: ' + chord);
      }
      const ignored = await page.evaluate(() => {
        const dispatch = options => {
          const event = new KeyboardEvent('keydown', { key: '2', bubbles: true, cancelable: true, ...options });
          return document.activeElement.dispatchEvent(event);
        };
        const composing = dispatch({ isComposing: true });
        const ime = dispatch({ keyCode: 229 });
        document.activeElement.addEventListener('keydown', event => event.preventDefault(), { once: true });
        const consumed = dispatch({});
        return { composing, ime, consumed };
      });
      assert.deepEqual(ignored, { composing: true, ime: true, consumed: false });
      assert.deepEqual(await picked(), [4]);
      await page.keyboard.press('5');
      assert.deepEqual(await picked(), [count], 'digit 5 selects only a displayed fifth option');
      await action('next-question').press('Enter');
      await page.keyboard.press('5');
      assert.deepEqual(await picked(), count === 5 ? [5] : []);
      await page.keyboard.press('ArrowLeft');
      assert.deepEqual(await picked(), [count]);
      await action('close-modal').press('Enter');
      await page.locator('[data-confirm="cancel"]').waitFor();
      await page.keyboard.press('2');
      await page.keyboard.press('Escape');
      assert.deepEqual(await picked(), [count]);
      await page.reload();
    }
    console.log(JSON.stringify({ profile, engine: engine.name(), numericShortcuts: [5, 4], result: 'pass' }));
  } finally { await page.close(); }
}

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
    // Observe the hit target inside the page. A round trip between the taps
    // can turn a rapid gesture into two distinct actions on a busy runner.
    await page.evaluate(([x, y]) => {
      window.startEvents = [];
      for (const type of ['pointerdown', 'click']) {
        document.addEventListener(type, event => {
          if (!event.isTrusted) return;
          const hit = document.elementFromPoint(x, y)?.closest('[data-action]');
          window.startEvents.push({ type, time: event.timeStamp, action: hit?.dataset.action,
            option: hit?.dataset.optionIndex, x: event.clientX, y: event.clientY });
        }, { capture: true });
      }
    }, point);
    await page.touchscreen.tap(...point);
    await page.touchscreen.tap(...point);
    const events = await page.evaluate(() => window.startEvents);
    const touches = events.filter(event => event.type === 'pointerdown');
    const clicks = events.filter(event => event.type === 'click');
    const context = JSON.stringify(events);
    assert.deepEqual(touches.map(event => event.action), ['start-test', 'select-option'], context);
    assert.equal(clicks.length, 2, context);
    const underFinger = touches[1].option;
    assert.notEqual(underFinger, undefined, 'The start button must have given way to a real answer target');
    const gap = clicks[1].time - clicks[0].time;
    assert.ok(gap <= 350, 'Expected two taps within the repeat window: ' + context);
    assert.equal(await answered.innerText(), '0', 'Repeated Start must not answer the first question: ' + context);
    assert.equal(await modal.locator('[aria-pressed="true"][data-action="select-option"]').count(), 0);
    const deliberate = options.nth(underFinger === '0' ? 1 : 0);
    await deliberate.tap();
    assert.equal(await deliberate.getAttribute('aria-pressed'), 'true');
    assert.equal(await answered.innerText(), '1');
    console.log(JSON.stringify({ profile, engine: engine.name(), viewport, repeatStart: true, underFinger, gap, result: 'pass' }));
  } finally {
    await page.close();
  }
}

const draftKey = 'mindquiz.p02-r01.draft.spirit-animal';
const readDraft = page => page.evaluate(key => localStorage.getItem(key), draftKey);

async function saveTwoAnswers(page) {
  const modal = page.locator('#modal-content');
  const action = name => modal.locator(`[data-action="${name}"]`).first();
  const option = id => modal.locator(`[data-option-id="${id}"]`);
  const saved = async (question, choices) => {
    await modal.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    const raw = await readDraft(page);
    const record = JSON.parse(raw);
    assert.equal(record.questionId, question);
    assert.deepEqual(record.choices, choices);
    return raw;
  };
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
  return saved('A-02', { 'A-01': 'A-01-C', 'A-02': 'A-02-B' });
}

async function repeatResume() {
  const viewport = { width: 320, height: 568 };
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const modal = page.locator('#modal-content');
  try {
    const before = await saveTwoAnswers(page);
    await page.reload();
    const resume = modal.locator('[data-action="resume-test"]');
    await resume.scrollIntoViewIfNeeded();
    const box = await resume.boundingBox();
    const point = [Math.floor(box.x + box.width / 2), Math.floor(box.y + box.height - 4)];
    await page.touchscreen.tap(...point);
    const target = await page.evaluate(([x, y]) =>
      document.elementFromPoint(x, y)?.closest('[data-option-id]')?.dataset.optionId, point);
    assert.equal(target, 'A-02-A', 'the repeated touch would land on another answer');
    await page.touchscreen.tap(...point);
    await modal.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    assert.equal(await modal.locator('[data-option-id="A-02-B"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await readDraft(page), before);
    console.log(JSON.stringify({ profile, engine: engine.name(), viewport, repeatResume: true, draftPreserved: true, result: 'pass' }));
  } finally {
    await page.close();
  }
}

async function repeatStaleStart() {
  const viewport = { width: 320, height: 568 };
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    if (engine === chromium) {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
    }
    await page.goto(site.origin + '/candidate/tests/spirit-animal/');
    const start = page.locator('[data-action="start-test"]');
    await start.waitFor();
    if (engine === webkit) await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });

    const other = await context.newPage();
    const before = await saveTwoAnswers(other);
    await page.bringToFront();
    assert.equal(await readDraft(page), before);
    // Large text stacks Continue and Clear. Scroll until Start is fully visible at the bottom.
    const point = await start.evaluate(button => {
      button.scrollIntoView({ block: 'end', behavior: 'instant' });
      const box = button.getBoundingClientRect();
      window.startTouches = [];
      document.addEventListener('pointerdown', event => {
        if (event.isTrusted && event.pointerType === 'touch') {
          window.startTouches.push([event.target.closest('[data-action]')?.dataset.action, event.timeStamp]);
        }
      }, { capture: true });
      return [Math.floor(box.x + box.width / 2), Math.floor(box.y + box.height / 2)];
    });
    await page.touchscreen.tap(...point);
    const target = await page.evaluate(([x, y]) =>
      document.elementFromPoint(x, y)?.closest('[data-action]')?.dataset.action, point);
    assert.equal(target, 'restart-test', 'The stale Start must be replaced by the Clear action under the finger');
    await page.touchscreen.tap(...point);
    const touches = await page.evaluate(() => window.startTouches);
    assert.deepEqual(touches.map(([action]) => action), ['start-test', 'restart-test']);
    const gap = touches[1][1] - touches[0][1];
    assert.ok(gap <= 350, 'The second touch must be within the repeat window');
    // Wait behind any asynchronous clear before checking the bytes or reloading.
    await page.evaluate(key => navigator.locks?.request(key, () => {}), draftKey);
    assert.equal(await readDraft(page), before, 'Repeating Start on an old tab must not clear the new draft');
    assert.equal(await readDraft(other), before);
    await page.reload();
    await page.locator('[data-action="resume-test"]').tap();
    assert.equal(await page.locator('[data-quiz-current]').innerText(), '2');
    assert.equal(await page.locator('[data-quiz-answered]').innerText(), '2');
    assert.equal(await page.locator('[data-option-id="A-02-B"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await readDraft(page), before);
    console.log(JSON.stringify({ profile, engine: engine.name(), viewport, repeatStaleStart: true, point, target, gap, draftPreserved: true, result: 'pass' }));
  } finally {
    await context.close();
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
  await heldActivation();
  await numericShortcuts();
  await repeatStart();
  await repeatResume();
  await repeatStaleStart();
  await repeatNext(320, 600);
  await repeatNext(390, 844);
} finally {
  await browser?.close();
  await site.close();
}
