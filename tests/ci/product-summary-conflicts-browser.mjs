import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const heldOnly = process.argv.includes('--held-lock');
const [artifact, source] = process.argv.slice(2).filter(arg => arg !== '--held-lock');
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
const url = server.origin + '/candidate/';
const id = 'spirit-animal';
const historyKey = 'mindquiz.p02-r01.history';
const confirmText = '本机只保留这项测试最近一次保存的摘要。用本次结果替换上次摘要吗？';
const changed = '本机摘要已有变化，本次没有保存。请核对后再保存。';
const busy = '其他页面正在更新摘要，请稍后再保存。';
const sha = value => createHash('sha256').update(value).digest('hex');
const log = (event, details) => console.log(JSON.stringify({ event, ...details }));
const answers = { dolphin: 'AAAAAACDCB', fox: 'CDBADBBCAC', wolf: 'ADBDABCAAC', direct: 'AAAAAA' };
const control = (tab, action) => tab.locator('[data-action="' + action + '"]');
const save = tab => control(tab, 'candidate-save');
const status = tab => tab.locator('.mq-report-tools [role="status"]');
const history = tab => tab.evaluate(key => localStorage.getItem(key), historyKey);
const summary = raw => {
  if (raw === null) return null;
  const entries = JSON.parse(raw);
  assert.equal(entries.length, 1);
  const [record] = entries;
  assert.equal(record.testId, id);
  assert.deepEqual(Object.keys(record).sort(), ['completedAt', 'testId', 'testName', 'version', 'winners']);
  assert.equal(record.winners.length, 1);
  return { key: record.winners[0].key, hash: sha(raw) };
};
async function answer(tab, key, testId = id, probe) {
  await tab.goto(url + 'tests/' + testId);
  const start = control(tab, 'start-test');
  if (probe) {
    probe.loadedMs = Date.now() - probe.started;
    probe.initiallyVisible = await start.isVisible();
  }
  await start.click();
  if (probe) probe.clickedMs = Date.now() - probe.started;
  for (const letter of answers[key]) {
    await tab.locator('#modal-content [data-option-id$="-' + letter + '"]').click();
    await control(tab, 'next-question').click();
  }
  await tab.locator('[data-result-key="' + key + '"]').waitFor();
  assert.equal(await tab.locator('[data-result-key]').count(), 1);
  assert.equal(new URL(tab.url()).origin, server.origin);
}
async function readBoth(tabs) {
  const records = await Promise.all(tabs.map(history));
  assert.equal(records[0], records[1], 'Tabs did not agree on stored bytes');
  return summary(records[0]);
}
async function reopenHistory(tabs) {
  const stored = await readBoth(tabs);
  const reader = await tabs[0].context().newPage();
  try {
    await reader.goto(url);
    await reader.getByRole('heading', { name: '本机历史', exact: true }).waitFor();
    const record = control(reader, 'candidate-history');
    assert.equal(await record.count(), stored ? 1 : 0);
    let title = null;
    if (stored) {
      assert.equal(await record.getAttribute('data-record-id'), id);
      await record.click();
      title = await reader.locator('.mq-history-reader h2').innerText();
      assert.equal(title, { dolphin: '海豚', fox: '狐狸', wolf: '狼' }[stored.key]);
    }
    assert.deepEqual(summary(await history(reader)), stored);
    log('readback', { title, stored });
    return stored;
  } finally {
    await reader.close();
  }
}
async function feedback(tab) {
  const message = (await status(tab).allInnerTexts()).join(' ');
  return { message, enabled: await save(tab).isEnabled(), success: message.includes('已保存结果摘要') };
}

async function changeFromOtherTab(tab, replace) {
  if (replace) {
    const confirmation = tab.waitForEvent('dialog', { timeout: 4000 });
    const writing = save(tab).click();
    const other = await confirmation;
    assert.equal(other.type(), 'confirm');
    assert.equal(other.message(), confirmText);
    await other.accept();
    await writing;
    await status(tab).waitFor();
    assert.ok((await feedback(tab)).success);
    const next = summary(await history(tab));
    assert.equal(next.key, 'wolf');
    return next;
  }
  await control(tab, 'candidate-clear-history').click({ timeout: 4000 });
  assert.ok(await history(tab));
  await control(tab, 'candidate-remove-confirm').click({ timeout: 4000 });
  await control(tab, 'candidate-history').waitFor({ state: 'detached', timeout: 4000 });
  assert.equal(await control(tab, 'candidate-history').count(), 0);
  assert.equal(await history(tab), null);
  return null;
}

async function duringConfirm(tabs, replace) {
  const [first, second] = tabs;
  await answer(first, 'dolphin');
  await save(first).click();
  await status(first).waitFor();
  const old = summary(await history(first));
  assert.equal(old.key, 'dolphin');
  await Promise.all([answer(first, 'fox'), replace ? answer(second, 'wolf') : second.goto(url)]);
  await control(second, 'candidate-history').waitFor({ state: 'attached' });
  assert.deepEqual(await readBoth(tabs), old);

  const dialog = first.waitForEvent('dialog');
  const click = save(first).click({ timeout: 15000 });
  const pending = await dialog;
  assert.equal(pending.type(), 'confirm');
  assert.equal(pending.message(), confirmText);
  let beforeAccept;
  let timer;
  try {
    beforeAccept = await Promise.race([changeFromOtherTab(second, replace), new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('No confirmed second-tab change during the dialog')), 5500);
    })]);
    log('while-dialog-open', { replace, prompt: pending.message(), old, beforeAccept });
  } finally {
    clearTimeout(timer);
    await pending.accept();
    await click;
  }
  await status(first).waitFor();
  const feedbackA = await feedback(first);
  const stored = await reopenHistory(tabs);
  log('after-confirm', { replace, stored, feedbackA });
  assert.deepEqual(stored, beforeAccept, 'Stale consent must not replace the second tab’s decision');
  assert.equal(feedbackA.success, false);
  assert.ok(feedbackA.enabled);
  assert.equal(feedbackA.message, changed);
}

const historyRow = tab => tab.locator('[data-action="candidate-history"][data-record-id="spirit-animal"]');

async function checkExpiredReader(reader, replace) {
  await reader.bringToFront();
  const modal = reader.locator('#modal-content');
  const heading = modal.locator('.mq-history-reader h2');
  const message = replace ? '这条摘要已在其他页面更新' : '这条摘要已在其他页面清除';
  await heading.filter({ hasText: message }).waitFor();
  assert.equal(await heading.innerText(), message);
  assert.doesNotMatch(await modal.innerText(), /海豚|记录版本|查看测试介绍/);
  assert.equal(await modal.locator('button:visible, a:visible, summary:visible').count(), 1);
  assert.ok(await heading.evaluate(node => node === document.activeElement));
  const back = modal.getByRole('button', { name: '返回本机历史', exact: true });
  for (const key of ['Tab', 'Shift+Tab', 'Tab']) {
    await reader.keyboard.press(key);
    assert.ok(await back.evaluate(node => node === document.activeElement),
      key + ' must not activate background navigation when the summary changes');
  }
  await reader.keyboard.press('Enter');
  await reader.locator('#test-modal').waitFor({ state: 'hidden' });
  const target = replace ? historyRow(reader) : reader.locator('#history-container h2');
  assert.ok(await target.evaluate(node => node === document.activeElement), 'Focus must return to the updated history');
  if (replace) assert.match(await target.innerText(), /狼$/);
  else assert.equal(await historyRow(reader).count(), 0);
  log('expired-reader', { replace, message, returnedTo: await target.innerText() });
  await reader.close();
}

async function afterSave(tabs, replace, denyRead = false) {
  const [first, second] = tabs;
  const saved = status(first).filter({ hasText: '已保存结果摘要' });
  const row = historyRow(first);
  await answer(first, 'dolphin');
  await save(first).click();
  await saved.waitFor();
  const original = await feedback(first);
  assert.equal(original.enabled, false);
  await (replace ? answer(second, 'wolf') : second.goto(url));
  await control(second, 'candidate-history').waitFor({ state: 'attached' });
  await first.bringToFront();
  assert.deepEqual(await feedback(first), original, 'Opening a second page does not invalidate a save');

  // One write must update both the open result and an already open history reader.
  const reader = await first.context().newPage();
  await reader.goto(url);
  await historyRow(reader).focus();
  await reader.keyboard.press('Enter');
  await reader.locator('.mq-history-reader h2').filter({ hasText: '海豚' }).waitFor();
  if (denyRead) {
    // Only the next history read fails. The second page really replaces the row.
    await first.evaluate(key => {
      const read = Storage.prototype.getItem;
      Storage.prototype.getItem = function (name) {
        if (this !== localStorage || name !== key) return read.call(this, name);
        Storage.prototype.getItem = read;
        throw new DOMException('One denied read', 'SecurityError');
      };
    }, historyKey);
  }
  // A repeat during the same press must not reopen a comparison
  // that a storage event revoked, even after a different result arrives.
  const hold = replace && !denyRead;
  const comparison = first.locator('#mq-local-summary');
  const toggle = first.locator('[data-check-summary]');
  if (hold) {
    await first.bringToFront();
    await toggle.focus();
    await first.keyboard.down('Enter');
    assert.match(await comparison.innerText(), /海豚/);
  } else if (!replace) {
    await first.bringToFront();
    await toggle.press('Enter');
    assert.match(await comparison.innerText(), /海豚/);
    await first.keyboard.down('Space');
  }
  const latest = await changeFromOtherTab(second, replace);
  await first.bringToFront();
  if (hold) {
    await comparison.filter({ hasText: '请重新核对' }).waitFor();
    assert.ok(await toggle.evaluate(button => button === document.activeElement));
    await first.keyboard.down('Enter');
    await first.keyboard.up('Enter');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.doesNotMatch(await comparison.innerText(), /狼|海豚/);
    assert.ok(await toggle.evaluate(button => button === document.activeElement));
    await first.keyboard.press('Enter');
    assert.match(await comparison.innerText(), /狼/);
    await first.keyboard.press('Enter');
    assert.deepEqual(await readBoth(tabs), latest);
    log('held-lookup', { retracted: true, explicit: latest.key });
  } else if (!replace) {
    await comparison.filter({ hasText: '请重新核对' }).waitFor();
    await first.keyboard.press('Shift');
    await first.keyboard.up('Space');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.match(await comparison.innerText(), /请重新核对/);
    assert.ok(await toggle.evaluate(button => button === document.activeElement));
    assert.deepEqual(await readBoth(tabs), latest);
    log('close-release', { method: 'space-shift', retracted: true });
  }
  if (denyRead) {
    await first.locator('#history-container [role=status]').filter({ hasText: '无法读取' }).waitFor({ state: 'attached' });
    const receipt = await feedback(first);
    log('unconfirmed', { receipt });
    assert.ok(!receipt.success && receipt.enabled, 'An unreadable summary must not retain a saved receipt');
    assert.match(receipt.message, /无法确认/);
    assert.deepEqual(await readBoth(tabs), latest);
    const tools = first.locator('.mq-report-tools');
    const lookup = tools.getByRole('button', { name: '核对本机历史', exact: true });
    assert.equal(await lookup.count(), 1, 'Read again without leaving the active report');
    assert.doesNotMatch(await tools.innerText(), /狼/);
    const initial = await history(first);
    await lookup.press('Enter');
    assert.match(await tools.innerText(), /狼/);
    assert.doesNotMatch(await tools.innerText(), /无法确认/, 'Successful retry must retire the failed read notice');
    assert.equal(await first.locator('[data-result-key="dolphin"]').count(), 1);
    const close = tools.getByRole('button', { name: '收起本机摘要' });
    assert.ok(await close.evaluate(button => button === document.activeElement));
    await first.keyboard.down('Enter');
    assert.doesNotMatch(await tools.innerText(), /狼/);
    await first.keyboard.down('Enter');
    await first.keyboard.up('Enter');
    assert.doesNotMatch(await tools.innerText(), /狼/, 'A held key cannot grant another lookup');
    assert.ok(await lookup.evaluate(button => button === document.activeElement));
    await first.keyboard.press('Enter');
    assert.match(await tools.innerText(), /狼/);
    await first.keyboard.press('Enter');
    assert.doesNotMatch(await tools.innerText(), /狼/);
    assert.equal(await history(first), initial, 'An explicit lookup must be read-only');
    assert.equal(await lookup.evaluate(element => element === document.activeElement), true);
    const pending = first.waitForEvent('dialog');
    const retry = save(first).click();
    const dialog = await pending;
    assert.equal(dialog.message(), confirmText);
    await dialog.dismiss();
    await retry;
    assert.deepEqual(await readBoth(tabs), latest, 'Cancelling must preserve the replacement bytes');
    await checkExpiredReader(reader, true);
    return;
  }
  await status(first).filter({ hasText: '其他页面' }).waitFor();
  const expired = await feedback(first);
  assert.ok(expired.enabled && !expired.success);
  assert.deepEqual(await readBoth(tabs), latest);
  await checkExpiredReader(reader, replace);
  if (!replace) {
    await row.waitFor({ state: 'detached' });
    await save(first).click();
    await saved.waitFor();
    const retried = await readBoth(tabs);
    assert.equal(retried.key, 'dolphin');
    await answer(second, 'direct', 'communication-style');
    await save(second).click();
    await status(second).filter({ hasText: '已保存结果摘要' }).waitFor();
    await first.bringToFront();
    await first.locator('[data-action="candidate-history"][data-record-id="communication-style"]').waitFor({ state: 'attached' });
    assert.deepEqual(await feedback(first), original, 'Saving a different test must preserve the current save');
  }

  // Use the existing page. Reloading here would conceal a stale label or dead button.
  await control(first, 'close-modal').first().click();
  await first.locator('#test-modal').waitFor({ state: 'hidden' });
  const label = await row.innerText();
  await row.click();
  const title = await first.locator('.mq-history-reader h2').innerText();
  assert.equal(title, replace ? '狼' : '海豚');
  assert.ok(label.endsWith(' · ' + title), label);
  log('after-save', { replace, expired, label, title });
}

async function firstSaves(tabs) {
  const roles = ['dolphin', 'fox'];
  const prompts = [[], []];
  const dismissed = tabs.map((tab, index) => new Promise((resolve, reject) => {
    tab.on('dialog', async dialog => {
      prompts[index].push({ type: dialog.type(), message: dialog.message() });
      await dialog.dismiss().then(resolve, reject);
    });
  }));
  await Promise.all(tabs.map(async (tab, index) => {
    await answer(tab, roles[index]);
    const button = save(tab);
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    await tab.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await tab.mouse.down();
  }));
  assert.equal(await readBoth(tabs), null);
  // Both presses are held before dispatching either release. Do not patch storage,
  // the score engine, timers or the application handlers to manufacture a race.
  await Promise.all(tabs.map(tab => tab.mouse.up()));
  await Promise.all(tabs.map((tab, index) => Promise.race([status(tab).waitFor(), dismissed[index]])));
  const notices = await Promise.all(tabs.map(feedback));
  const stored = await reopenHistory(tabs);
  log('first-saves', { roles, prompts, notices, stored });
  assert.equal(notices.filter(s => s.success).length, 1, 'Only one page can claim its first save was retained');
  const winner = notices.findIndex(s => s.success);
  assert.deepEqual(prompts[winner], []);
  assert.equal(stored.key, roles[winner]);
  assert.equal(notices[winner].enabled, false);
  const loser = 1 - winner;
  assert.ok(notices[loser].enabled);
  if (prompts[loser].length) {
    assert.equal(prompts[loser].length, 1);
    assert.equal(prompts[loser][0].type, 'confirm');
    assert.equal(prompts[loser][0].message, confirmText);
  } else {
    assert.ok([changed, busy].includes(notices[loser].message));
  }
}

async function heldLock(tabs) {
  const [writer, holder] = tabs;
  // Only the lock and the save need to overlap. Keep parallel navigation
  // in the first-save race, but isolate this case's setup from catalog work.
  const timing = { started: Date.now() };
  const failures = [];
  for (const tab of tabs) {
    tab.on('response', response => {
      if (response.status() >= 400) failures.push([new URL(response.url()).pathname, response.status()]);
    });
    tab.on('requestfailed', request => failures.push([new URL(request.url()).pathname, 'failed']));
    tab.on('pageerror', error => failures.push(['page', error.name]));
    tab.on('console', entry => { if (entry.type() === 'error') failures.push(['console', 'error']); });
  }
  await holder.goto(url);
  timing.holderMs = Date.now() - timing.started;
  try {
    await answer(writer, 'fox', id, timing);
  } finally {
    log('lock-setup', { timing, failures,
      path: new URL(writer.url()).pathname, startVisible: await control(writer, 'start-test').isVisible() });
  }
  assert.equal(await readBoth(tabs), null);
  // An actual exclusive Web Lock in another tab. No storage or API stubs.
  const lock = await holder.evaluateHandle(name => new Promise((acquired, reject) => {
    const done = navigator.locks.request(name, () => new Promise(release => {
      acquired({ release, done });
    }));
    done.catch(reject);
  }), historyKey);
  try {
    await save(writer).click();
    await status(writer).waitFor();
    const notice = await feedback(writer);
    const stored = await readBoth(tabs);
    log('held-lock', { notice, stored });
    assert.deepEqual(notice, { message: busy, enabled: true, success: false });
    assert.equal(stored, null);
  } finally {
    await lock.evaluate(async ({ release, done }) => { release(); await done; });
    await lock.dispose();
  }
  assert.equal(await readBoth(tabs), null);
  await save(writer).click();
  await status(writer).filter({ hasText: '已保存结果摘要' }).waitFor();
  const notice = await feedback(writer);
  const stored = await reopenHistory(tabs);
  log('after-release-retry', { notice, stored });
  assert.equal(notice.success, true);
  assert.equal(notice.enabled, false);
  assert.equal(stored.key, 'fox');
}

log('start', { engine: engine.name(), version: browser.version(), digest: sha(manifest), origin: server.origin });
try {
  for (const scenario of heldOnly ? ['held-lock'] : ['clear', 'replace', 'first', 'held-lock', 'saved-clear', 'saved-replace', 'saved-unreadable']) {
    const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
    context.setDefaultTimeout(8000);
    try {
      const tabs = [await context.newPage(), await context.newPage()];
      if (scenario === 'first') await firstSaves(tabs);
      else if (scenario === 'held-lock') await heldLock(tabs);
      else if (scenario.startsWith('saved-')) await afterSave(tabs, scenario !== 'saved-clear', scenario === 'saved-unreadable');
      else await duringConfirm(tabs, scenario === 'replace');
      log('pass', { scenario });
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
