import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source] = process.argv.slice(2);
assert.ok(artifact, 'Provide a standalone candidate directory and optionally its source checkout.');
const root = resolve(artifact);
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const manifest = await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json'));
const scripts = source ? pathToFileURL(resolve(source, 'scripts') + '/') : new URL('../../scripts/', import.meta.url);
const server = internal
  ? await (await import(new URL('serve-internal-candidate.mjs', scripts))).startInternalCandidate(root, { profile: 'v32' })
  : await (await import(new URL('serve-candidate-artifact.mjs', scripts))).startCandidateArtifact({ root });
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const browser = await engine.launch({ executablePath });
const id = 'spirit-animal';
const fox = 'CDBADBBCAC';
const control = (page, action) => page.locator('#modal-content [data-action="' + action + '"]');
const draft = page => control(page, 'candidate-draft');
const select = (page, letter) => page.locator('[data-option-id$="-' + letter + '"]').press('Enter');
const press = (page, action) => control(page, action).press('Enter');
const intro = (page, test = id) => page.goto(server.origin + '/candidate/tests/' + test);

// Only the application writes drafts. Compare its exact bytes without logging answers.
const read = (page, test = id) => page.evaluate(key => localStorage.getItem(key), 'mindquiz.p02-r01.draft.' + test);
const saved = page => page.locator('[data-candidate-draft-status]').filter({ hasText: '本机已保存进度' }).waitFor();
async function checkProgress(page, question, answered, selected = null) {
  assert.equal(await page.locator('[data-quiz-current]').innerText(), String(question));
  assert.equal(await page.locator('[data-quiz-answered]').innerText(), String(answered));
  const picked = page.locator('[data-option-id][aria-pressed=true]');
  if (selected) assert.ok((await picked.getAttribute('data-option-id')).endsWith('-' + selected));
  else assert.equal(await picked.count(), 0);
}

async function prepare(page, count, retain = true, test = id, navigate = true) {
  if (navigate) await intro(page, test);
  await press(page, 'start-test');
  for (let i = 0; i < count; i++) {
    if (i) await press(page, 'next-question');
    await select(page, fox[i]);
  }
  if (retain) {
    await draft(page).check();
    await saved(page);
  }
  const raw = await read(page, test);
  assert.equal(Boolean(raw), retain);
  return raw;
}

// WebKit can collect the LockManager wrapper (and its own request method)
// between two Playwright calls. Hold the exact wrapper through the input,
// then release it. Each hook still restores the native method on first use.
async function triggerWithLockHook(page, manager, trigger) {
  try {
    await page.requestGC();
    assert.ok(await manager.evaluate(locks =>
      locks === navigator.locks && Object.hasOwn(locks, 'request')), 'Lost the draft lock hook before input');
    await trigger();
  } finally {
    await manager.dispose();
  }
}

async function lateRemoval(page) {
  const old = await prepare(page, fox.length);
  const manager = await page.evaluateHandle(key => {
    const locks = navigator.locks;
    const request = locks.request.bind(locks);
    locks.request = (name, ...args) => {
      if (name !== key) return request(name, ...args);
      delete locks.request;
      return new Promise((resolve, reject) => {
        window.denyRemoval = () => reject(new DOMException('Removal denied', 'SecurityError'));
      });
    };
    return locks;
  }, 'mindquiz.p02-r01.draft.' + id);
  await triggerWithLockHook(page, manager, () => draft(page).press('Space'));
  await page.waitForFunction(() => typeof window.denyRemoval === 'function');
  await press(page, 'next-question');
  assert.equal(await control(page, 'candidate-save').count(), 0);
  await page.evaluate(() => window.denyRemoval());
  await page.locator('[data-draft-clear-warning]').waitFor();
  assert.equal(await read(page), old);
  await control(page, 'open-recommend').first().press('Enter');
  await page.getByRole('button', { name: '返回上一份报告' }).press('Enter');
  await page.locator('[data-draft-clear-warning]').waitFor();
  assert.equal(await read(page), old);
}

// A changed value is visible before the writer's native lock is released.
// These cases exercise a completed replacement. The busy cases separately
// exercise retrying while the other page still holds the lock.
async function completedReplacement(writer, optionId) {
  await writer.waitForFunction(([key, value]) => JSON.parse(localStorage.getItem(key)).choices['A-02'] === value,
    ['mindquiz.p02-r01.draft.' + id, optionId]);
  await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  assert.equal(await draft(writer).isChecked(), true);
  const replacement = await read(writer);
  assert.equal(JSON.parse(replacement).choices['A-02'], optionId);
  return replacement;
}

async function refusedClear(first, writer, scenario) {
  const previous = await prepare(first, 2);
  await first.evaluate(key => {
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function (name) {
      if (this !== localStorage || name !== key) return remove.call(this, name);
      Storage.prototype.removeItem = remove;
      throw new DOMException('One refused removal', 'SecurityError');
    };
  }, 'mindquiz.p02-r01.draft.' + id);
  await draft(first).press('Space');
  const receipt = first.locator('[data-candidate-draft-status]');
  await receipt.filter({ hasText: /未允许清除|未能清除/ }).waitFor();
  assert.equal(await draft(first).isChecked(), false);
  assert.equal(await read(first), previous);
  await press(first, 'next-question');
  await select(first, fox[2]);
  assert.equal(await read(first), previous, 'Declining storage stops automatic writes');
  const retry = control(first, 'retry-draft-clear');
  if (scenario === 'refused-finish') {
    for (let index = 3; index < fox.length; index++) {
      await press(first, 'next-question');
      await select(first, fox[index]);
    }
    await press(first, 'next-question');
    const warning = first.locator('[data-draft-clear-warning]');
    await control(first, 'candidate-save').waitFor();
    assert.equal(await warning.count(), 1, 'Finishing must not conceal a failed clear');
    await press(first, 'candidate-save');
    await first.getByText(/已保存结果摘要到本机历史/).waitFor();
    assert.match(await warning.innerText(), /介绍页/);
    await press(first, 'candidate-share');
    await press(first, 'candidate-share-back');
    await warning.waitFor();
    assert.equal(await warning.count(), 1);
    assert.equal(await read(first), previous);
    return;
  }
  assert.equal(await retry.count(), 1, 'Offer a retry without enabling draft writes');
  if (scenario === 'refused-replaced') {
    await intro(writer);
    await press(writer, 'resume-test');
    await select(writer, 'A');
    const replacement = await completedReplacement(writer, 'A-02-A');
    assert.notEqual(replacement, previous);
    await first.bringToFront();
    await retry.press('Enter');
    await receipt.filter({ hasText: /其他页面/ }).waitFor();
    assert.equal(await read(first), replacement);
  } else {
    await draft(first).focus();
    await first.keyboard.press('Tab');
    assert.ok(await retry.evaluate(node => node === document.activeElement));
    await first.keyboard.press('Space');
    await receipt.filter({ hasText: '已清除' }).waitFor();
    // Two distinct key presses are not a held-key repeat. Never put an
    // opt-in checkbox under the next activation after a successful retry.
    await first.keyboard.press('Space');
    assert.equal(await draft(first).isChecked(), false, 'A second Space must not save the new answer');
    assert.equal(await read(first), null);
    assert.ok(await receipt.evaluate(node => node === document.activeElement));
    await press(first, 'go-back');
    await checkProgress(first, 2, 3, fox[1]);
    assert.equal(await read(first), null);
  }
  assert.equal(await retry.count(), 0);
  assert.equal(await draft(first).isChecked(), false);
}

async function staleIntro(first, writer) {
  await intro(first);
  await control(first, 'start-test').waitFor();
  await prepare(writer, 6);
  await press(writer, 'go-back');
  await press(writer, 'go-back');
  await checkProgress(writer, 4, 6, fox[3]);
  await writer.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.questionId === 'A-04', 'mindquiz.p02-r01.draft.' + id);
  const latest = await read(writer);
  assert.ok(latest);
  await control(first, 'start-test').click();
  assert.ok(await read(first) === latest, 'Starting from a stale introduction deleted the other draft');
  await control(first, 'resume-test').waitFor();
  const text = await first.locator('#modal-content').innerText();
  assert.match(text, /已答\s*6\s*\/\s*10\s*题/);
  assert.match(text, /第\s*4\s*题/);
  await press(first, 'resume-test');
  assert.ok(await draft(first).isChecked());
  await checkProgress(first, 4, 6, fox[3]);
  await press(first, 'go-back');
  for (let q = 3; q <= 6; q++) {
    if (q > 3) await press(first, 'next-question');
    await checkProgress(first, q, 6, fox[q - 1]);
  }
}

async function idleAfterSave(first, writer, clear) {
  const previous = await prepare(first, 2);
  await draft(first).focus();
  const before = await first.locator('#modal-content').evaluate(node => node.scrollTop);
  await prepare(writer, 1, true, 'communication-style');
  assert.ok(await draft(first).isChecked(), 'A different quiz must not revoke the current receipt');
  await intro(writer);
  await press(writer, 'resume-test');
  await first.evaluate(key => {
    window.draftChanged = new Promise(done => {
      function receive(event) {
        if (event.isTrusted && event.key === key && event.storageArea === localStorage) {
          window.removeEventListener('storage', receive);
          done(true);
        }
      }
      window.addEventListener('storage', receive);
    });
  }, 'mindquiz.p02-r01.draft.' + id);
  if (clear) await draft(writer).uncheck();
  else await select(writer, 'B');
  await first.waitForFunction(() => window.draftChanged);
  const latest = await read(writer);
  assert.notEqual(latest, previous);
  assert.equal(Boolean(latest), !clear);
  assert.equal(await draft(first).isChecked(), false, 'An idle page must retire its obsolete saved receipt');
  const receipt = await first.locator('[data-candidate-draft-status]').innerText();
  assert.match(receipt, /停止保存/);
  assert.doesNotMatch(receipt, /本机已保存进度/);
  assert.ok(await draft(first).evaluate(el => document.activeElement === el));
  assert.equal(await first.locator('#modal-content').evaluate(node => node.scrollTop), before);
  await checkProgress(first, 2, 2, fox[1]);
  await first.keyboard.press('Escape');
  await first.locator('.confirm-dialog [data-confirm=cancel]').press('Enter');
  await checkProgress(first, 2, 2, fox[1]);
  await press(first, 'next-question');
  await checkProgress(first, 3, 2);
  assert.equal(await read(first), latest);
  assert.equal(await read(writer), latest);
}

async function resumeSaving(page) {
  await prepare(page, 2);
  await draft(page).uncheck();
  await page.locator('[data-candidate-draft-status]').filter({ hasText: '已清除本机草稿' }).waitFor();
  assert.equal(await read(page), null);
  await press(page, 'next-question');
  await draft(page).check();
  await saved(page);
  const notices = await page.locator('#modal-content .mq-notice').allInnerTexts();
  assert.ok(await read(page));
  assert.equal(notices.length, 1, 'Only the latest draft receipt should remain: ' + notices.join(' / '));
  assert.doesNotMatch(notices[0], /已清除|停止保存/);
}

async function staleAnswer(first, writer, action) {
  const finish = action === 'finish' || action === 'finish-saved';
  const previous = await prepare(first, finish ? 10 : 2, action !== 'finish');
  await intro(writer);
  await press(writer, previous ? 'resume-test' : 'start-test');
  await select(writer, 'B');
  if (!previous) {
    await draft(writer).check();
    await saved(writer);
  } else {
    await writer.waitForFunction(([key, before]) => localStorage.getItem(key) !== before,
      ['mindquiz.p02-r01.draft.' + id, previous]);
  }
  const latest = await read(writer);
  assert.ok(latest && latest !== previous, 'The other page must actually change the draft');
  if (finish) {
    await press(first, 'next-question');
    await first.locator('[data-result-key="fox"]').waitFor();
    assert.match(await first.locator('.mq-report-tools .mq-save-hint').innerText(),
      /结果摘要只包含.*保存时间.*续答进度单独保存/);
  } else if (action === 'edit') await select(first, 'A');
  else if (action === 'disable') await draft(first).uncheck();
  else await press(first, action);
  if (!finish) await first.locator('[role="status"]').filter({ hasText: '停止保存' }).first().waitFor();
  assert.ok(await read(first) === latest, action + ' changed another page’s saved progress');
  if (!finish) {
    if (action === 'go-back') await checkProgress(first, 1, 2, fox[0]);
    else if (action === 'next-question') await checkProgress(first, 3, 2);
    else await checkProgress(first, 2, 2, action === 'edit' ? 'A' : fox[1]);
    assert.equal(await draft(first).isChecked(), false);
    const status = first.locator('#modal-content [role="status"]');
    await status.filter({ hasText: /进度/ }).first().waitFor();
    await first.keyboard.press('Escape');
    const exit = await first.locator('.confirm-dialog p').innerText();
    assert.doesNotMatch(exit, /需要重新开始/);
    assert.match(exit, /未保存的选择.*丢失/);
    assert.ok(await read(first) === latest, 'Stored draft must not change');
    assert.doesNotMatch((await status.allInnerTexts()).join(' '), /本机已保存进度|已清除本机草稿/);
  }
}

async function revisedResume(first, writer, remove) {
  await prepare(writer, 2);
  await intro(first);
  await control(first, 'resume-test').waitFor();
  const progress = first.locator('.mq-resume-count');
  assert.match(await progress.innerText(), /第 2 题/);
  if (remove) {
    await draft(writer).uncheck();
    await writer.locator('[data-candidate-draft-status]').filter({ hasText: '已清除本机草稿' }).waitFor();
  } else {
    await press(writer, 'next-question');
    await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  }
  const latest = await read(writer);
  assert.equal(Boolean(latest), !remove);
  await press(first, 'resume-test');
  assert.equal(await first.locator('[data-quiz-current]').count(), 0, 'Do not jump to an unseen draft');
  assert.match(await first.locator('#modal-content').innerText(), /本机进度已改变/);
  assert.ok(await read(first) === latest, 'Stored draft must not change');
  if (remove) {
    await control(first, 'start-test').waitFor();
    assert.equal(await control(first, 'resume-test').count(), 0);
    return;
  }
  assert.match(await progress.innerText(), /第 3 题/);
  await press(first, 'resume-test');
  await checkProgress(first, 3, 2);
  assert.ok(await read(first) === latest, 'Stored draft must not change');
}

async function revisedRestart(first, writer) {
  const original = await prepare(writer, 2);
  await intro(first);
  await control(first, 'restart-test').waitFor();
  await select(writer, 'A');
  await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  const updated = await read(writer);
  assert.ok(updated && original !== updated);
  await press(first, 'restart-test');
  await first.locator('[role="status"]').filter({ hasText: '本机进度已改变' }).waitFor();
  assert.ok(await read(first) === updated, 'Discarding an older version must not clear a more recent one');
  await press(first, 'resume-test');
  await checkProgress(first, 2, 2, 'A');
}

async function largeReceipt(page) {
  await prepare(page, 2, false);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const control = draft(page);
  const receipt = page.locator('[data-candidate-draft-status]');
  async function check(text, checked) {
    await receipt.filter({ hasText: text }).waitFor();
    assert.equal(await control.isChecked(), checked);
    const bounds = await control.evaluate(node => {
      const box = node.getBoundingClientRect();
      const reply = document.querySelector('[data-candidate-draft-status]').getBoundingClientRect();
      return { focused: document.activeElement === node, top: box.top, bottom: reply.bottom, height: innerHeight };
    });
    assert.ok(bounds.focused && bounds.top >= 0 && bounds.bottom <= bounds.height, JSON.stringify(bounds));
  }
  await press(page, 'next-question');
  await press(page, 'go-back');
  // Arrive at the checkbox by Tab, without scrolling the receipt into view.
  for (let i = 0; i < 10 && !await control.evaluate(node => document.activeElement === node); i++) {
    await page.keyboard.press('Tab');
  }
  assert.ok(await control.evaluate(node => document.activeElement === node));
  await page.keyboard.press('Space');
  await check('本机已保存进度', true);
  await page.keyboard.press('Space');
  await check('已清除本机草稿', false);
  assert.equal(await read(page), null);
  await page.keyboard.press('Space');
  await check('本机已保存进度', true);
  const raw = await read(page);
  assert.ok(raw);
  await page.evaluate(key => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, value) {
      if (k === key && this === localStorage) throw new DOMException('QA', 'QuotaExceededError');
      return write.call(this, k, value);
    };
  }, 'mindquiz.p02-r01.draft.' + id);
  await page.keyboard.press('1');
  await check('不能保存', false);
  await checkProgress(page, 2, 2, 'A');
  assert.equal(await read(page), raw);
  await page.keyboard.press('Escape');
  await assertExitInView(page);
  await page.keyboard.press('Escape');
  assert.ok(await control.evaluate(node => document.activeElement === node));
}

async function assertExitInView(page) {
  const dialog = page.locator('.confirm-box');
  const measures = await dialog.evaluate(box => {
    const bounds = box.getBoundingClientRect();
    const inside = node => {
      const r = node.getBoundingClientRect();
      return r.top >= Math.max(0, bounds.top) && r.bottom <= Math.min(innerHeight, bounds.bottom) &&
        r.left >= Math.max(0, bounds.left) && r.right <= Math.min(innerWidth, bounds.right) &&
        (node.tagName !== 'BUTTON' || r.height >= 44);
    };
    return {
      enlarged: parseFloat(getComputedStyle(box.querySelector('p')).fontSize) >= 32,
      visible: [...box.querySelectorAll('h3, p, button')].map(inside),
      horizontalOverflow: box.scrollWidth > box.clientWidth,
    };
  });
  assert.deepEqual(measures, { enlarged: true, visible: [true, true, true, true], horizontalOverflow: false });
}

async function revisedExit(first, writer, scenario) {
  const original = await prepare(first, 2);
  if (scenario === 'exit-continue') {
    const current = first.locator('[data-option-id="A-02-D"]');
    await current.focus();
    const stay = first.locator('.confirm-dialog [data-confirm="cancel"]');
    await first.keyboard.down('Escape');
    assert.ok(await stay.evaluate(el => el === document.activeElement));
    await first.keyboard.down('Escape');
    await first.keyboard.up('Escape');
    assert.ok(await stay.isVisible(), 'Holding Escape must not dismiss the exit notice');
    assert.ok(await stay.evaluate(el => el === document.activeElement));
    await first.keyboard.press('Escape');
    assert.equal(await first.locator('.confirm-dialog').count(), 0);
    assert.ok(await current.evaluate(el => el === document.activeElement));
    await checkProgress(first, 2, 2, fox[1]);
    assert.equal(await read(first), original);
    console.log(JSON.stringify({ heldEscape: true, freshCancel: true, draftPreserved: true }));
  }
  const enlarged = scenario === 'exit-large';
  if (enlarged) await first.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await press(first, 'close-modal');
  if (enlarged) await assertExitInView(first);
  const dialog = first.locator('.confirm-dialog');
  const exit = dialog.locator('[data-confirm="exit"]');
  const stay = dialog.locator('[data-confirm="cancel"]');
  assert.match(await dialog.locator('p').innerText(), /可以在测试介绍页继续/);

  // The other page changes the draft *after* the promise was shown. Confirm
  // directly after the writer's receipt, without waiting for a storage event.
  await intro(writer);
  await press(writer, 'resume-test');
  await checkProgress(writer, 2, 2, fox[1]);
  const repeat = scenario === 'exit-repeat';
  let latest = null;
  if (repeat) {
    await select(writer, 'A');
    await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    latest = await read(writer);
    assert.ok(latest && latest !== original);
  } else {
    await draft(writer).uncheck();
    await writer.locator('[data-candidate-draft-status]').filter({ hasText: '已清除本机草稿' }).waitFor();
    assert.equal(await read(writer), null);
  }
  await first.bringToFront();
  if (repeat) {
    const box = await exit.boundingBox();
    const point = [Math.floor(box.x + box.width / 2), Math.floor(box.y + box.height / 2)];
    await first.touchscreen.tap(...point);
    const target = await first.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[data-confirm]')?.textContent, point);
    assert.equal(target, '放弃并退出');
    await first.touchscreen.tap(...point);
  } else {
    await exit.press('Enter');
  }
  assert.ok(await dialog.isVisible(), 'An outdated promise to resume must not authorize exit');
  const warning = await dialog.locator('p').innerText();
  assert.match(warning, /无法确认/);
  assert.match(warning, /本机进度/);
  assert.doesNotMatch(warning, /可以在测试介绍页继续/);
  if (enlarged) await assertExitInView(first);
  assert.ok(await stay.evaluate(node => document.activeElement === node));
  await checkProgress(first, 2, 2, fox[1]);
  assert.equal(await draft(first).isChecked(), false);
  assert.equal(await read(first), latest);

  if (scenario !== 'exit-confirm') {
    await first.keyboard.press('Enter');
    await dialog.waitFor({ state: 'detached' });
    await checkProgress(first, 2, 2, fox[1]);
    assert.match(await first.locator('[data-candidate-draft-status]').innerText(), /停止保存/);
    await press(first, 'go-back');
    await checkProgress(first, 1, 2, fox[0]);
    await first.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  } else {
    await exit.press('Enter');
    await dialog.waitFor({ state: 'detached' });
    await first.locator('#test-modal').waitFor({ state: 'hidden' });
  }
  for (const page of [first, writer]) assert.equal(await read(page), latest);
}

async function largeExit(page) {
  await prepare(page, 1, false);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await press(page, 'close-modal');
  const exit = page.locator('[data-confirm="exit"]');
  await assertExitInView(page);
  await page.setViewportSize({ width: 568, height: 320 });
  await page.waitForFunction(() => innerWidth === 568 && innerHeight === 320);
  await page.keyboard.press('Tab');
  assert.ok(await exit.evaluate(node => document.activeElement === node));
  await assertExitInView(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.waitForFunction(() => innerWidth === 320 && innerHeight === 568);
  await assertExitInView(page);
  await exit.scrollIntoViewIfNeeded();
  const rect = await exit.boundingBox();
  assert.ok(rect.y >= 0 && rect.y + rect.height <= page.viewportSize().height, 'Exit must be reachable at double text size');
  await exit.tap();
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
}

async function staleEmptyIntro(page, writer) {
  const clock = page.context().clock;
  await clock.setFixedTime(new Date('2026-01-01T00:00:00Z'));
  await intro(page);
  await control(page, 'start-test').waitFor();
  const { expiresAt } = JSON.parse(await prepare(writer, 2));
  await writer.close();
  await clock.setFixedTime(new Date(expiresAt));
  await press(page, 'start-test');
  await page.locator('.mq-intro-main [role=status]').filter({ hasText: '已过期' }).waitFor();
  assert.equal(await read(page), null);
  await press(page, 'start-test');
  await select(page, 'A');
  await draft(page).press('Space');
  await saved(page);
  const fresh = JSON.parse(await read(page));
  assert.equal(fresh.expiresAt, expiresAt + 86400000);
  await intro(page);
  await press(page, 'resume-test');
  await checkProgress(page, 1, 1, 'A');
}

async function refusedExpiry(page) {
  const clock = page.context().clock;
  await clock.setFixedTime(new Date('2026-01-01T00:00:00Z'));
  const original = await prepare(page, fox.length);
  await clock.setFixedTime(new Date(JSON.parse(original).expiresAt));
  await page.evaluate(() => {
    Storage.prototype.removeItem = () => { throw new DOMException('Refused', 'SecurityError'); };
  });
  await page.keyboard.press('Escape');
  await page.locator('#quiz-exit-message').filter({ hasText: '未能清除' }).waitFor();
  await page.keyboard.press('Escape');
  await control(page, 'retry-draft-clear').waitFor();
  await press(page, 'next-question');
  await page.locator('[data-draft-clear-warning]').waitFor();
  assert.equal(await read(page), original);
}

async function busyExpiry(writer, other, introOnly) {
  const clock = writer.context().clock;
  await clock.setFixedTime(new Date('2026-01-01T00:00:00Z'));
  const original = await prepare(writer, 2);
  const { expiresAt } = JSON.parse(original);
  if (!introOnly) {
    await intro(other);
    await press(other, 'resume-test');
    await clock.setFixedTime(new Date(expiresAt - 1));
    await other.keyboard.press('Escape');
    await other.locator('#quiz-exit-message').filter({ hasText: '已保存' }).waitFor();
  }
  await clock.setFixedTime(new Date(expiresAt));
  const key = 'mindquiz.p02-r01.draft.' + id;
  await writer.evaluate(key => new Promise(ready => {
    window.heldDraft = navigator.locks.request(key, () => new Promise(done => {
      window.releaseDraft = done;
      ready();
    }));
  }), key);
  try {
    if (introOnly) {
      await intro(other);
      await other.locator('.mq-intro-main [role=status]').filter({ hasText: '正在使用或已经改变' }).waitFor();
      assert.equal(await control(other, 'resume-test').count(), 0);
    } else {
      await other.locator('[data-confirm=exit]').press('Enter');
      await other.locator('#quiz-exit-message').filter({ hasText: '无法确认' }).waitFor();
      assert.ok(await other.locator('[data-confirm=cancel]:focus').count());
      await other.keyboard.press('Escape');
      await checkProgress(other, 2, 2, fox[1]);
      assert.equal(await draft(other).isChecked(), false);
    }
    assert.equal(await read(other), original);
    assert.equal(await read(writer), original);
  } finally {
    await writer.evaluate(() => { window.releaseDraft(); return window.heldDraft; });
  }
  await select(writer, 'B');
  await writer.locator('.mq-draft:not([aria-busy=true])').waitFor();
  await saved(writer);
  const fresh = await read(writer);
  assert.equal(JSON.parse(fresh).expiresAt, expiresAt + 86400000);
  await intro(other);
  await press(other, 'resume-test');
  await checkProgress(other, 2, 2, 'B');
  assert.equal(await read(other), fresh);
}

async function expiredExit(page, writer, scenario) {
  const clock = page.context().clock;
  await clock.setFixedTime(new Date('2026-01-01T00:00:00Z'));
  const stored = JSON.parse(await prepare(page, 2));
  const opened = scenario === 'expired-open';
  if (opened) {
    await clock.setFixedTime(new Date(stored.expiresAt - 1));
    await page.keyboard.press('Escape');
    assert.match(await page.locator('#quiz-exit-message').innerText(), /已保存/);
  }
  await clock.setFixedTime(new Date(stored.expiresAt));
  if (opened) {
    await page.locator('[data-confirm=exit]').press('Enter');
    assert.ok(await page.locator('[data-confirm=cancel]:focus').count());
  } else await page.keyboard.press('Escape');
  await page.locator('#quiz-exit-message').filter({ hasText: '已过期' }).waitFor();
  assert.equal(await read(page), null);
  assert.match(await page.locator('#quiz-exit-message').innerText(), /过期/);
  await page.locator('[data-confirm=cancel]').press('Enter');
  await checkProgress(page, 2, 2, fox[1]);
  assert.equal(await draft(page).isChecked(), false);
  assert.match(await page.locator('[data-candidate-draft-status]').innerText(), /过期/);
  await press(page, 'next-question');
  await select(page, fox[2]);
  assert.equal(await read(page), null, 'No automatic renewal on the next answer');
  if (scenario === 'expired-replaced') {
    const fresh = await prepare(writer, 1);
    await draft(page).press('Space');
    await page.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    assert.equal(await draft(page).isChecked(), false);
    assert.equal(await read(page), fresh, 'Do not overwrite a new draft after expiry');
    return;
  }
  await draft(page).press('Space');
  await saved(page);
  const fresh = JSON.parse(await read(page));
  assert.equal(fresh.expiresAt, stored.expiresAt + 86400000);
  assert.equal(Object.keys(fresh.choices).length, 3);
  await intro(page);
  await press(page, 'resume-test');
  await checkProgress(page, 3, 3, fox[2]);
}

async function restart(first, writer, repeated = false) {
  const other = 'communication-style';
  const keep = await prepare(writer, 1, true, other);
  const current = await prepare(writer, 2);
  await intro(first);
  await control(first, 'restart-test').waitFor();
  assert.ok(await read(first) === current);
  const clear = control(first, 'restart-test');
  if (repeated) {
    // Deliver two activations in one task, before either lock can resolve.
    await clear.evaluate(button => { button.click(); button.click(); });
    await first.locator('[data-action=start-test],[data-quiz-current]').first().waitFor();
    assert.equal(await control(first, 'start-test').count(), 0, 'a second activation must not create a false conflict');
  } else {
    await clear.click();
  }
  await checkProgress(first, 1, 0);
  assert.equal(await draft(first).isChecked(), false);
  assert.ok(await read(writer) === null, 'One explicit restart must discard the reviewed draft');
  assert.ok(await read(writer, other) === keep, 'Restart discarded a different test’s draft');
}

// Hold a real Web Lock without changing the draft. A reader may retry after
// release, but that action still belongs to the version seen by this reader.
async function interrupted(first, writer, scenario) {
  const key = 'mindquiz.p02-r01.draft.' + id;
  const finish = ['busy-complete', 'update-denied'].includes(scenario);
  const old = await prepare(first, finish ? 10 : 2);
  const output = first.locator('[data-candidate-draft-status]');
  const retry = control(first, 'retry-draft-clear');
  const warning = first.locator('[data-draft-clear-warning]');
  if (scenario === 'update-denied') {
    await first.evaluate(key => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (this !== localStorage || name !== key) return set.call(this, name, value);
        Storage.prototype.setItem = set;
        throw new DOMException('Refuse one change', 'QuotaExceededError');
      };
    }, key);
    await select(first, 'A');
    await output.filter({ hasText: /不能保存/ }).waitFor();
    await checkProgress(first, 10, 10, 'A');
    assert.equal(await draft(first).isChecked(), false);
    assert.equal(await read(first), old);
    await press(first, 'next-question');
    await warning.filter({ hasText: /之前的进度.*介绍页/ }).waitFor();
    await press(first, 'candidate-save');
    await first.getByText(/已保存结果摘要到本机历史/).waitFor();
    await press(first, 'candidate-share');
    await press(first, 'candidate-share-back');
    assert.match(await warning.innerText(), /之前的进度/);
    await control(first, 'open-recommend').first().press('Enter');
    await first.getByRole('button', { name: '返回上一份报告' }).press('Enter');
    assert.match(await warning.innerText(), /之前的进度/);
    assert.equal(await read(first), old);
    await intro(first);
    await press(first, 'resume-test');
    await checkProgress(first, 10, 10, fox[9]);
    return;
  }
  await intro(writer);
  await control(writer, 'resume-test').waitFor();
  await writer.evaluate(key => new Promise(ready => {
    window.heldDraft = navigator.locks.request(key, () => new Promise(done => {
      window.releaseDraft = done;
      ready();
    }));
  }), key);
  const removing = scenario === 'busy-clear' || scenario === 'busy-newer';
  try {
    if (finish) {
      await press(first, 'next-question');
      await warning.filter({ hasText: /未能清除/ }).waitFor();
    } else {
      if (removing) await draft(first).press('Space');
      else await select(first, 'A');
      await output.filter({ hasText: '正忙' }).waitFor();
      assert.doesNotMatch(await output.innerText(), /已在别处更改|已清除|保存成功/);
      assert.equal(await draft(first).isChecked(), false);
      assert.equal(await retry.count(), Number(removing));
    }
    assert.equal(await read(first), old);
  } finally {
    await writer.evaluate(() => { window.releaseDraft(); return window.heldDraft; });
  }
  assert.equal(await read(writer), old);
  if (finish) return;
  if (scenario === 'busy-newer' || scenario === 'busy-removed') {
    if (removing) {
      await press(writer, 'resume-test');
      await select(writer, 'C');
      await completedReplacement(writer, 'A-02-C');
    } else {
      await press(writer, 'restart-test');
      await checkProgress(writer, 1, 0);
    }
    const changed = await read(writer);
    assert.notEqual(changed, old);
    assert.equal(Boolean(changed), removing);
    await first.bringToFront();
    if (removing) await retry.press('Enter');
    else await draft(first).press('Space');
    await output.filter({ hasText: /其他页面|别处更改/ }).waitFor();
    assert.equal(await read(first), changed);
    assert.equal(await draft(first).isChecked(), false);
    return;
  }
  if (removing) {
    await retry.press('Enter');
    await output.filter({ hasText: /已清除/ }).waitFor();
    assert.equal(await read(first), null);
    assert.equal(await draft(first).isChecked(), false);
    return;
  }
  await draft(first).press('Space');
  await saved(first);
  assert.equal(await draft(first).isChecked(), true);
  const current = JSON.parse(await read(first));
  assert.equal(current.choices['A-02'], 'A-02-A');
  assert.ok(current.expiresAt > JSON.parse(old).expiresAt);
  await intro(first);
  await press(first, 'resume-test');
  await checkProgress(first, 2, 2, 'A');
}

// Pause only the request for the finishing page. The second page uses
// the actual restart flow and both pages still acquire native locks.
async function pauseFinish(first) {
  const manager = await first.evaluateHandle(key => {
    const locks = navigator.locks;
    const request = locks.request.bind(locks);
    locks.request = (name, ...args) => {
      if (name !== key) return request(name, ...args);
      delete locks.request;
      return new Promise(resolve => {
        window.allowFinish = () => {
          const receipt = request(name, ...args);
          resolve(receipt);
          return receipt;
        };
      });
    };
    return locks;
  }, 'mindquiz.p02-r01.draft.' + id);
  await triggerWithLockHook(first, manager, () => press(first, 'next-question'));
  await first.waitForFunction(() => typeof window.allowFinish === 'function');
}

const exits = ['finish-escape', 'finish-close', 'finish-back'];
async function exitAtFinish(first, scenario) {
  await first.goto(server.origin + '/candidate/');
  await first.locator('.mq-test[data-test-id="' + id + '"]').press('Enter');
  const old = await prepare(first, 10, true, id, false);
  await pauseFinish(first);
  if (scenario === 'finish-back') await first.goBack();
  else if (scenario === 'finish-close') await press(first, 'close-modal');
  else await first.keyboard.press('Escape');
  await first.locator('.analyzing-overlay').waitFor({ state: 'hidden' });
  await first.evaluate(() => window.allowFinish());
  const unchanged = await read(first) === old;
  console.log(JSON.stringify({ scenario, unchanged }));
  assert.ok(unchanged, 'A dismissed report must not clear a saved draft');
  await intro(first);
  await press(first, 'resume-test');
  await checkProgress(first, 10, 10, fox[9]);
  await press(first, 'next-question');
  await control(first, 'candidate-save').waitFor();
  assert.equal(await read(first), null);
}

async function removedAtFinish(first, writer) {
  await prepare(first, 10);
  await intro(writer);
  await control(writer, 'resume-test').waitFor();
  await pauseFinish(first);
  await press(writer, 'restart-test');
  await checkProgress(writer, 1, 0);
  assert.equal(await read(writer), null);
  await first.waitForFunction(key => localStorage.getItem(key) === null, 'mindquiz.p02-r01.draft.' + id);
  await first.evaluate(() => window.allowFinish());
  await control(first, 'candidate-save').waitFor();
  assert.equal(await read(first), null);
  const message = await first.locator('#modal-content').innerText();
  assert.doesNotMatch(message, /已保留其他页面/);
  assert.match(message, /进度.*不一致/);
}

// Delay the next request before it reaches the native lock. A save and
// a change of consent now share a pending batch, across separate input events.
const overlap = ['pending-off', 'pending-exit', 'pending-resave', 'pending-newer', 'pending-finish'];
async function changeConsent(page, writer, scenario) {
  const finish = scenario === 'pending-finish';
  const old = await prepare(page, finish ? fox.length : 1);
  const key = 'mindquiz.p02-r01.draft.' + id;
  const manager = await page.evaluateHandle(({ key, refuse }) => {
    const request = navigator.locks.request.bind(navigator.locks);
    navigator.locks.request = (name, options, fn) => {
      if (name !== key) return request(name, options, fn);
      delete navigator.locks.request;
      return new Promise(resolve => {
        window.allowWrite = () => resolve(request(name, options, fn));
      });
    };
    if (refuse) {
      const remove = Storage.prototype.removeItem;
      Storage.prototype.removeItem = function (name) {
        if (name !== key) return remove.call(this, name);
        Storage.prototype.removeItem = remove;
        throw new DOMException('Refuse once', 'SecurityError');
      };
    }
    return navigator.locks;
  }, { key, refuse: finish || scenario === 'pending-exit' });
  const receipt = page.locator('[data-candidate-draft-status]');
  const retry = control(page, 'retry-draft-clear');
  await triggerWithLockHook(page, manager, () => select(page, 'B'));
  await page.waitForFunction(() => typeof window.allowWrite === 'function');
  assert.equal(await receipt.count(), 1);
  assert.equal(await receipt.innerText(), '正在保存本机进度…');
  assert.equal(await page.locator('.mq-draft').getAttribute('aria-busy'), 'true');
  assert.ok(await page.locator('[data-option-id$="-B"][aria-pressed=true]').isVisible());
  assert.equal(await read(page), old);
  await draft(page).press('Space');
  assert.equal(await draft(page).isChecked(), false);
  assert.match(await receipt.innerText(), /正在清除/);
  assert.equal(await read(page), old);
  let replacement;
  if (scenario === 'pending-resave') await draft(page).press('Space');
  if (scenario === 'pending-exit') {
    await page.keyboard.press('Escape');
    await page.locator('.confirm-dialog').waitFor();
    assert.ok(await page.locator('[data-confirm=exit]').isDisabled());
  }
  if (scenario === 'pending-newer') {
    await intro(writer);
    await press(writer, 'resume-test');
    await select(writer, 'A');
    await writer.locator('.mq-draft:not([aria-busy=true])').waitFor();
    replacement = await read(writer);
    assert.equal(JSON.parse(replacement).choices['A-01'], 'A-01-A');
    await page.bringToFront();
  }
  if (finish) {
    await press(page, 'next-question');
    assert.equal(await control(page, 'candidate-save').count(), 0);
  }
  await page.evaluate(() => window.allowWrite());
  if (finish) {
    await control(page, 'candidate-save').waitFor();
    assert.match(await page.locator('[data-draft-clear-warning]').innerText(), /未能清除/);
    assert.equal(await read(page), old);
    return;
  }
  await page.locator('.mq-draft:not([aria-busy=true])').waitFor();
  if (scenario === 'pending-exit') {
    const dialog = page.locator('.confirm-dialog');
    await dialog.filter({ hasText: '未能清除旧进度' }).waitFor();
    assert.ok(await dialog.locator('[data-confirm=exit]').isEnabled());
    await dialog.locator('[data-confirm=cancel]').press('Enter');
    assert.equal(await read(page), old);
    assert.match(await receipt.innerText(), /未能清除/);
    await retry.press('Enter');
    await receipt.filter({ hasText: /已清除/ }).waitFor();
  }
  assert.equal(await retry.count(), 0);
  assert.equal(await draft(page).isChecked(), scenario === 'pending-resave');
  if (scenario === 'pending-resave') {
    assert.match(await receipt.innerText(), /本机已保存进度/);
    assert.equal(JSON.parse(await read(page)).choices['A-01'], 'A-01-B');
    await page.reload();
    await press(page, 'resume-test');
    await checkProgress(page, 1, 1, 'B');
  } else if (scenario === 'pending-newer') {
    assert.match(await receipt.innerText(), /其他页面/);
    assert.equal(await read(page), replacement);
    assert.equal(await read(writer), replacement);
  } else {
    assert.match(await receipt.innerText(), /已清除本机草稿/);
    assert.equal(await read(page), null);
  }
}

const interruptions = ['busy-save', 'busy-clear', 'busy-newer', 'busy-removed', 'busy-complete', 'update-denied'];
console.log(JSON.stringify({ engine: engine.name(), version: browser.version(),
  digest: createHash('sha256').update(manifest).digest('hex') }));
try {
  for (const scenario of [...interruptions, ...overlap, ...exits, 'removed-at-finish', 'expired-stale-start', 'expired-refused', 'busy-intro', 'busy-confirm', 'expired-local', 'expired-open', 'expired-replaced', 'save-again', 'idle-clear', 'idle-edit', 'intro', 'finish', 'finish-saved', 'edit', 'go-back', 'next-question', 'disable', 'restart', 'repeat-restart',
    'revised-restart', 'revised-resume', 'cleared-resume', 'exit-continue', 'exit-confirm', 'exit-repeat', 'large-exit', 'exit-large', 'large-receipt',
    'refused-clear', 'refused-replaced', 'refused-finish', 'late-removal']) {
    const viewport = scenario === 'large-exit' ? { width: 320, height: 568 }
      : ['exit-large', 'large-receipt'].includes(scenario) ? { width: 568, height: 320 } : { width: 375, height: 812 };
    const touch = scenario === 'large-exit' || scenario === 'exit-repeat';
    const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch });
    context.setDefaultTimeout(4000);
    try {
      const first = await context.newPage();
      const writer = await context.newPage();
      if (interruptions.includes(scenario)) await interrupted(first, writer, scenario);
      else if (overlap.includes(scenario)) await changeConsent(first, writer, scenario);
      else if (exits.includes(scenario)) await exitAtFinish(first, scenario);
      else if (scenario === 'removed-at-finish') await removedAtFinish(first, writer);
      else if (scenario === 'expired-stale-start') await staleEmptyIntro(first, writer);
      else if (scenario === 'expired-refused') await refusedExpiry(first);
      else if (scenario.startsWith('busy-')) await busyExpiry(first, writer, scenario === 'busy-intro');
      else if (scenario.startsWith('expired-')) await expiredExit(first, writer, scenario);
      else if (scenario === 'save-again') await resumeSaving(first);
      else if (scenario.startsWith('idle-')) await idleAfterSave(first, writer, scenario === 'idle-clear');
      else if (scenario === 'intro') await staleIntro(first, writer);
      else if (scenario === 'restart') await restart(first, writer);
      else if (scenario === 'repeat-restart') await restart(first, writer, true);
      else if (scenario === 'revised-restart') await revisedRestart(first, writer);
      else if (scenario.endsWith('-resume')) await revisedResume(first, writer, scenario === 'cleared-resume');
      else if (scenario.startsWith('exit-')) await revisedExit(first, writer, scenario);
      else if (scenario === 'large-exit') await largeExit(first);
      else if (scenario === 'large-receipt') await largeReceipt(first);
      else if (scenario === 'late-removal') await lateRemoval(first);
      else if (scenario.startsWith('refused-')) await refusedClear(first, writer, scenario);
      else await staleAnswer(first, writer, scenario);
      console.log(JSON.stringify({ scenario, passed: true }));
    } catch (error) {
      console.error(scenario, error);
      process.exitCode = 1;
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
