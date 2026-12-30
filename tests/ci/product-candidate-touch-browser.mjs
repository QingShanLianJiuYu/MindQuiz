import { createHash } from 'node:crypto';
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
const startHit = profile === 'five' ? 'A-01-D' : 'A-01-A';
const digest = data => createHash('sha256').update(data).digest('hex');
const guard = digest(await readFile(join(root, 'js/quizModal.js')));
const manifest = digest(await readFile(join(root, profile === 'five' ? 'artifact-manifest.json' : 'internal-manifest.json')));
const script = digest(await readFile(new URL(import.meta.url)));

async function verifyLoaded() {
  const page = await browser.newPage();
  try {
    const loaded = page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/js/quizModal.js'));
    await page.goto(site.origin + '/candidate/tests/spirit-animal/');
    const response = await loaded;
    assert.equal(response.status(), 200);
    const loadedGuard = digest(await response.body());
    assert.equal(loadedGuard, guard);
    console.log(JSON.stringify({ profile, engine: engine.name(), version: browser.version(), manifest, script, loadedGuard }));
  } finally { await page.close(); }
}

// Observe the actual event targets, including WebKit's compatibility mouse
// clicks. Do not poll the browser between the presses.
async function doubleTap(page, [x, y], dx = 0) {
  // Await completion: concurrent touchStart events can precede both clicks.
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x + dx, y);
}

async function observe(page) {
  await page.evaluate(() => {
    window.presses = [];
    const label = el => el?.closest('[data-option-id]')?.dataset.optionId ||
      el?.closest('[data-action]')?.dataset.action || (el?.matches('[data-quiz-heading]') ? 'heading' : el?.tagName);
    for (const type of ['pointerdown', 'click']) {
      document.addEventListener(type, e => {
        if (e.isTrusted) window.presses.push({
          type, pointer: e.pointerType, detail: e.detail, x: e.clientX, y: e.clientY,
          time: e.timeStamp, target: label(e.target), focus: label(document.activeElement),
          question: document.querySelector('[data-quiz-current]')?.textContent ?? null,
        });
      }, true);
    }
  });
}

async function trace(page, scenario, input, count = 2) {
  const { events, selected, focus } = await page.evaluate(() => ({
    events: window.presses,
    selected: document.querySelector('[aria-pressed=true][data-option-id]')?.dataset.optionId ?? null,
    focus: document.activeElement.matches('[data-quiz-heading]') ? 'heading' :
      document.activeElement.dataset.optionId || document.activeElement.tagName,
  }));
  const clicks = events.filter(e => e.type === 'click');
  const gaps = clicks.slice(1).map((c, i) => c.time - clicks[i].time);
  console.log(JSON.stringify({ profile, engine: engine.name(), scenario, input, events, gaps, selected, focus }));
  assert.equal(events.length, count * 2, 'Missing trusted press');
  for (let i = 0; i < count; i++) {
    assert.equal(events[i * 2].type, 'pointerdown');
    assert.equal(events[i * 2].pointer, input);
    assert.equal(events[i * 2 + 1].type, 'click');
  }
  if (input === 'touch') assert.ok(gaps.every(ms => ms >= 0 && ms <= 350), 'Outside repeat window');
  return clicks;
}

async function headingAndAnswer(page, question, answered, option) {
  const modal = page.locator('#modal-content');
  assert.equal(await modal.locator('[data-quiz-current]').innerText(), String(question));
  assert.ok(await modal.locator('[data-quiz-heading]').evaluate(el => el === document.activeElement));
  await page.keyboard.press('Enter');
  assert.equal(await modal.locator('[data-quiz-current]').innerText(), String(question));
  assert.equal(await modal.locator('[data-quiz-answered]').innerText(), String(answered));
  assert.deepEqual(await modal.locator('[data-option-id][aria-pressed=true]').evaluateAll(
    nodes => nodes.map(n => n.dataset.optionId)), option ? [option] : []);
}

async function repeatedInput(kind) {
  const mouse = kind === 'mouseBack';
  const back = kind === 'back' || mouse;
  const page = await browser.newPage({ viewport: back ? { width: 320, height: 450 } : { width: 375, height: 667 },
    hasTouch: !mouse, isMobile: !mouse, reducedMotion: 'reduce' });
  try {
    const action = key => page.locator('[data-action="' + key + '"]');
    await page.goto(site.origin + '/candidate/tests/spirit-animal/');
    const press = el => mouse ? el.click() : el.tap();
    if (back) {
      await press(action('start-test'));
      await press(page.locator('[data-option-id="A-01-C"]'));
      await press(action('next-question'));
      await press(page.locator('[data-option-id="A-02-B"]'));
    }
    const name = back ? 'go-back' : 'start-test';
    const button = action(name);
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    const x = Math.floor(box.x + box.width / 2), y = Math.floor(box.y + box.height / 2);
    const dx = kind === 'outside' ? 7 : kind === 'edge' ? 6 : 0;
    const triple = kind === 'triple';
    await observe(page);
    if (mouse) await page.mouse.dblclick(x, y);
    else if (triple) {
      const started = performance.now();
      for (const offset of [0, 210, 420]) {
        const delay = started + offset - performance.now();
        if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
        await page.touchscreen.tap(x, y);
      }
    } else {
      await doubleTap(page, [x, y], dx);
    }
    const hits = await trace(page, kind, mouse ? 'mouse' : 'touch', triple ? 3 : 2);
    assert.equal(hits[0].target, name);
    const landed = back ? 'A-01-B' : startHit;
    assert.ok(hits.slice(1).every(hit => hit.target === landed && hit.question === '1'));
    if (triple) assert.ok(hits[2].time - hits[0].time > 350);
    const option = page.locator('[data-option-id="' + landed + '"]');
    if (dx !== 7) {
      await headingAndAnswer(page, 1, back ? 2 : 0, back ? 'A-01-C' : null);
      await page.waitForTimeout(410);
      if (mouse) await page.mouse.click(x, y);
      else await page.touchscreen.tap(x, y);
    }
    assert.equal(await option.getAttribute('aria-pressed'), 'true');
  } finally { await page.close(); }
}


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

// A narrow desktop window puts an answer under Start or Next on redraw.
async function mouseAdvance(id, width, height, move) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  try {
    const modal = page.locator('#modal-content');
    const action = name => modal.locator('[data-action="' + name + '"]');
    await page.goto(site.origin + '/candidate/tests/' + id + '/');
    const next = move === 'next-question';
    if (next) {
      await action('start-test').press('Enter');
      await modal.locator('[data-option-index="0"]').press('Enter');
    }
    const target = action(move);
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    const x = Math.floor(box.x + box.width / 2), y = Math.floor(box.y + box.height / 2);
    await observe(page);
    await page.mouse.dblclick(x, y);
    const hits = await trace(page, move, 'mouse');
    assert.equal(hits[0].target, move);
    assert.equal(hits[0].detail, 1);
    assert.equal(hits[1].detail, 2);
    assert.equal(hits[1].target, next ? 'C-02-D' : startHit);
    assert.equal(hits[1].question, next ? '2' : '1');
    assert.equal(await modal.locator('[data-quiz-current]').innerText(), next ? '2' : '1');
    const picked = modal.locator('[data-option-index][aria-pressed="true"]');
    assert.equal(await picked.count(), 0, 'Double-click answered a new question');
    assert.ok(await modal.locator('[data-quiz-heading]').evaluate(el => el === document.activeElement));
    await page.keyboard.press('Enter');
    assert.equal(await modal.locator('[data-quiz-answered]').innerText(), next ? '1' : '0');
    await page.mouse.click(x, y);
    assert.equal(await picked.count(), 1);
    assert.equal(await modal.locator('[data-quiz-answered]').innerText(), next ? '2' : '1');
    console.log(JSON.stringify({ profile, engine: engine.name(), mouseAdvance: move, width, deliberate: true }));
  } finally { await page.close(); }
}

async function repeatStart() {
  const viewport = { width: 375, height: 667 };
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const modal = page.locator('#modal-content');
  const start = modal.locator('[data-action="start-test"]');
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
    await observe(page);
    await doubleTap(page, point);
    const observed = await trace(page, 'start', 'touch');
    assert.equal(observed[1].target, startHit);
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
    const deliberate = modal.locator('[data-option-id="A-01-C"]');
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

async function saveTwoAnswers(page, mouse = false) {
  const press = button => mouse ? button.click() : button.tap();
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
  await press(action('start-test'));
  await press(action('candidate-draft'));
  // Opt-in announces success. Later questions redraw the panel, so check
  // the completed write itself after every transition.
  await modal.locator('[data-candidate-draft-status]').filter({ hasText: '本机已保存进度' }).waitFor();
  await saved('A-01', {});
  await press(option('A-01-C'));
  await saved('A-01', { 'A-01': 'A-01-C' });
  await press(action('next-question'));
  await saved('A-02', { 'A-01': 'A-01-C' });
  await press(option('A-02-B'));
  return saved('A-02', { 'A-01': 'A-01-C', 'A-02': 'A-02-B' });
}

async function finishDraft(page, mouse) {
  const modal = page.locator('#modal-content');
  const press = el => mouse ? el.click() : el.tap();
  const action = name => modal.locator('[data-action="' + name + '"]');
  await page.reload();
  await press(action('resume-test'));
  const idle = () => modal.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  await idle();
  assert.equal(await modal.locator('[data-option-id="A-02-B"]').getAttribute('aria-pressed'), 'true');
  for (const n of '21422313') {
    await press(action('next-question'));
    await idle();
    await press(modal.locator('[data-option-index="' + (Number(n) - 1) + '"]'));
    await idle();
  }
  await press(action('next-question'));
  const entry = modal.locator('[data-result-key]');
  await modal.locator('.mq-report-heading').waitFor();
  const report = await entry.allTextContents();
  assert.ok(report.length && report.every(body => body.includes('分')));
  assert.equal(await readDraft(page), null);
  const scores = await modal.locator('.mq-breakdown').allTextContents();
  assert.ok(scores.length && scores.every(text => text.includes('分')));
  return { report, scores, body: await modal.locator('.mq-stage').textContent() };
}

async function repeatResume(mouse = false) {
  const viewport = { width: 320, height: 568 };
  const page = await browser.newPage({ viewport, hasTouch: !mouse, isMobile: !mouse, reducedMotion: 'reduce' });
  const modal = page.locator('#modal-content');
  try {
    const before = await saveTwoAnswers(page, mouse);
    await page.reload();
    const resume = modal.locator('[data-action="resume-test"]');
    await resume.scrollIntoViewIfNeeded();
    const box = await resume.boundingBox();
    const point = [Math.floor(box.x + box.width / 2), Math.floor(box.y + box.height - 4)];
    await observe(page);
    if (mouse) await page.mouse.dblclick(...point);
    else {
      await doubleTap(page, point);
    }
    const hits = await trace(page, 'resume', mouse ? 'mouse' : 'touch');
    assert.deepEqual(hits.map(h => h.target), ['resume-test', 'A-02-A']);
    assert.equal(hits[1].question, '2');
    const gap = hits[1].time - hits[0].time;
    if (mouse) assert.equal(hits[1].detail, 2);
    else assert.ok(gap <= 350, JSON.stringify(hits));
    await modal.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    await page.evaluate(key => navigator.locks.request(key, () => {}), draftKey);
    const unchanged = await readDraft(page) === before;
    console.log(JSON.stringify({ input: mouse ? 'mouse' : 'touch', unchanged }));
    assert.ok(unchanged, 'Repeated resume changed draft bytes');
    await headingAndAnswer(page, 2, 2, 'A-02-B');
    await modal.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    await page.evaluate(key => navigator.locks.request(key, () => {}), draftKey);
    assert.equal(await readDraft(page), before);
    const report = await finishDraft(page, mouse);
    const control = await browser.newPage({ viewport, hasTouch: !mouse, isMobile: !mouse, reducedMotion: 'reduce' });
    try {
      await saveTwoAnswers(control, mouse);
      assert.deepEqual(report, await finishDraft(control, mouse));
      console.log(JSON.stringify({ mouse, identicalReport: digest(JSON.stringify(report)), expiresUnchanged: true }));
    } finally { await control.close(); }
    console.log(JSON.stringify({ profile, engine: engine.name(), viewport, repeatResume: true, mouse, gap, draftPreserved: true, result: 'pass' }));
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
    await observe(page);
    await doubleTap(page, point);
    const [first, second] = await trace(page, 'stale', 'touch');
    const target = second.target;
    assert.equal(first.target, 'start-test');
    assert.equal(target, 'restart-test');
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

async function repeatNext(width, height, inset = 0) {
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
  const point = [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2 - inset];
  await observe(page);
  await doubleTap(page, point);
  const hits = await trace(page, 'next-' + width + '-' + inset, 'touch');
  assert.equal(hits[0].target, 'next-question');
  // Keep the centre test for Chromium touch adjustment. On WebKit the centre
  // hits a gap, so a second run near the top edge must hit the actual answer.
  if (width === 320 || inset) {
    assert.equal(hits[1].target, 'C-02-D');
    await headingAndAnswer(page, 2, 1, null);
  }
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
  await verifyLoaded();
  const failures = [];
  const scenarios = {
    mouseStart: () => mouseAdvance('spirit-animal', 375, 667, 'start-test'),
    mouseNext: () => mouseAdvance('communication-style', 320, 600, 'next-question'),
    heldActivation, numericShortcuts, repeatStart, repeatResume,
    mouseResume: () => repeatResume(true), repeatStaleStart,
    shortNext: () => repeatNext(320, 600), tallNext: () => repeatNext(390, 844),
    tallOption: () => repeatNext(390, 844, 14),
    back: () => repeatedInput('back'), mouseBack: () => repeatedInput('mouseBack'),
    triple: () => repeatedInput('triple'),
    edge: () => repeatedInput('edge'), outside: () => repeatedInput('outside'),
  };
  for (const [name, run] of Object.entries(scenarios)) {
    try {
      await run();
      console.log(JSON.stringify({ name, passed: true }));
    } catch (error) {
      console.error(JSON.stringify({ name, passed: false, reason: error.message }));
      failures.push(error);
    }
  }
  if (failures.length) throw new AggregateError(failures, 'Candidate interaction failures');
} finally {
  await browser?.close();
  await site.close();
}
