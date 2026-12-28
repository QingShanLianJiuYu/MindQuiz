// node reopen.mjs <clean source> <verified five> <new output dir> <chromium|webkit>
// Set QA_BROWSER_DIR to a directory containing Playwright, and optionally MQ_{CHROMIUM,WEBKIT}_EXECUTABLE.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { connect } from 'node:net';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [src, root, output, engine] = process.argv.slice(2);
assert.ok(src && root && output && ['chromium', 'webkit'].includes(engine));
const git = (...args) => execFileSync('git', ['--no-optional-locks', '-C', src, ...args], { encoding: 'utf8' }).trim();
const commit = git('rev-parse', 'HEAD');
assert.equal(git('status', '--porcelain'), '', 'expected a clean checkout');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const manifestSha256 = sha(await readFile(resolve(root, 'artifact-manifest.json')));
if (commit === '012b97b07158eb99a56d45ab928537862ee97f46') {
  assert.equal(manifestSha256, '466268f71a45b25ca821a0ddaaeeedf0577b189b8ebfa6fbecd59574eba4680e');
}
const require = createRequire(resolve(process.env.QA_BROWSER_DIR || src, 'package.json'));
const { startCandidateArtifact } = await import(pathToFileURL(resolve(src, 'scripts/serve-candidate-artifact.mjs')));
await mkdir(output, {mode: 0o700});
const browser = await require('playwright')[engine].launch({ executablePath: process.env['MQ_' + engine.toUpperCase() + '_EXECUTABLE'] });
const options = { locale: 'zh-CN', viewport: {width: 1280, height: 800}, reducedMotion: 'reduce' };
const context = await browser.newContext(options);
const report = {
  commit, manifestSha256, profile: 'five', engine, version: browser.version(), os: process.platform,
  node: process.version, playwright: require('playwright/package.json').version,
  method: 'Verified local artifact, synthetic answers, isolated profile, same context except explicit fresh-profile control. Real loopback stop/start. Developer controls for same-port restart, Date.now and Storage faults. No Windows or native Safari inference.',
  events: [], copy: {}, views: {}, errors: [],
};
const note = message => { report.events.push(message); console.log(engine, message); };
const clean = text => text.trim().replace(/\s+/g, ' ').replace(/127\.0\.0\.1:\d+/g, 'local');
const keys = ['mindquiz.p02-r01.draft.spirit-animal', 'mindquiz.p02-r01.history'];
const day = 24 * 60 * 60 * 1000;
let site, page;
const start = async (port = 0) => {
  site = await startCandidateArtifact({ root, port });
  assert.equal(site.manifest.testIds.length, 5);
  assert.equal(site.manifest.publicOrigin, null);
};
const stop = async () => {
  if (page && !page.isClosed()) await page.close();
  const port = Number(new URL(site.url).port);
  await site.close();
  site = null;
  await new Promise((done, fail) => {
    const socket = connect({host: '127.0.0.1', port});
    socket.once('connect', () => { socket.destroy(); fail(new Error('port is still open')); });
    socket.once('error', error => error.code === 'ECONNREFUSED' ? done() : fail(error));
  });
};
const find = selector => page.locator(selector);
const action = key => find('#modal-content [data-action="' + key + '"]').first();
const history = () => find('[data-action=candidate-history]');
const toggle = () => action('candidate-draft');
const status = () => find('[data-candidate-draft-status]');
const selected = index => find('[data-option-index="' + index + '"]');
const key = async (locator, which = 'Enter') => {
  await locator.press(which);
};
const values = () => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), keys);
const equalRaw = async (expected, label) => {
  const actual = await values();
  assert.ok(actual.every((value, i) => value === expected[i]), label);
};
const open = async ({clock = null, deny = null, ctx = context} = {}) => {
  if (page && !page.isClosed()) await page.close();
  page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  const origin = site.origin;
  page.on('pageerror', () => report.errors.push('pageerror'));
  page.on('response', response => { if (response.status() >= 400) report.errors.push(response.status()); });
  await page.route(request => request.origin !== origin, route => {
    report.errors.push('unexpected request blocked');
    return route.abort();
  });
  page.on('request', r => { if (new URL(r.url()).origin !== origin) report.errors.push('unexpected origin'); });
  await page.addInitScript(({clock, deny, keys}) => {
    if (clock !== null) Date.now = () => clock;
    if (!deny) return;
    const original = Storage.prototype[deny];
    window.__denied = 0;
    Storage.prototype[deny] = function (key, ...other) {
      if (this === window.localStorage && keys.includes(key)) {
        window.__denied++;
        throw new DOMException('Synthetic storage refusal', 'SecurityError');
      }
      return original.call(this, key, ...other);
    };
  }, {clock, deny, keys});
  assert.equal((await page.goto(site.url)).status(), 200);
  await find('[data-action=open-intro]').first().waitFor();
  assert.equal(await find('#tests-section .mq-test').count(), 5);
};
const intro = (id = 'spirit-animal') => key(find('[data-action=open-intro][data-test-id="' + id + '"]'));
const exit = async (quiz = false) => {
  await key(action('close-modal'));
  if (quiz) await key(find('[data-confirm=exit]'));
  await find('#test-modal').waitFor({state: 'hidden'});
};
const setSize = async (width, height, scale) => {
  await page.setViewportSize({width, height});
  await page.evaluate(scale => { document.documentElement.style.fontSize = scale + '%'; }, scale);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
};
const capture = async (name, locator, narrow = false) => {
  await locator.waitFor();
  report.copy[name] = clean(await locator.innerText());
  const sizes = narrow ? [[1280, 800, 100], [390, 844, 100], [320, 568, 200]] : [[1280, 800, 100]];
  for (const [width, height, scale] of sizes) {
    await setSize(width, height, scale);
    await locator.evaluate(node => (node.querySelector('[role=status]') || node).scrollIntoView({block: 'center', behavior: 'instant'}));
    const layout = await locator.evaluate(el => {
      const rect = el.getBoundingClientRect();
      const children = [el, ...el.querySelectorAll('p,button,label')].filter(node => node.clientWidth > 0);
      return {
        rootFont: getComputedStyle(document.documentElement).fontSize,
        pageOverflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
        outOfBounds: rect.left < -1 || rect.right > innerWidth + 1,
        textOverflow: children.filter(node => node.scrollWidth > node.clientWidth + 1).length,
      };
    });
    const file = engine + '-' + name + '-' + width + '.png';
    const bytes = await page.screenshot({path: resolve(output, file), animations: 'disabled'});
    report.views[file] = {sha256: sha(bytes), width, height, scale, ...layout};
  }
  await setSize(1280, 800, 100);
};
const noDraft = async () => {
  await intro();
  await action('start-test').waitFor();
  assert.equal(await action('resume-test').count(), 0);
  assert.equal(await action('restart-test').count(), 0);
};
const checkEmpty = async () => {
  assert.equal(await history().count(), 0);
  await noDraft();
  await exit();
};
const confirmOld = async () => {
  await history().waitFor();
  assert.equal(await history().count(), 1);
  assert.equal(await history().getAttribute('data-record-id'), 'meeting-role');
  await intro();
  await action('resume-test').waitFor();
  assert.match(await find('.mq-resume-count').innerText(), /2\s*\/\s*10/);
  await key(action('resume-test'));
  await selected(1).waitFor();
  assert.equal(await find('[data-quiz-current]').innerText(), '2');
  assert.equal(await selected(1).getAttribute('aria-pressed'), 'true');
  assert.equal(await toggle().isChecked(), true);
};
const draft = async (variant, denied = false) => {
  await noDraft();
  await key(action('start-test'));
  await key(selected(variant), 'Space');
  await key(action('next-question'));
  await key(selected(variant + 1), 'Space');
  const before = await page.evaluate(() => Date.now());
  await key(toggle(), 'Space');
  await status().filter({hasText: denied ? /不能保存|无法保存|未能保存/ : /已保存/}).waitFor();
  assert.equal(await toggle().isChecked(), !denied);
  if (denied) {
    await capture('draftDenied', find('.mq-draft'));
  } else {
    const saved = JSON.parse((await values())[0]);
    assert.equal(Object.keys(saved.choices).length, 2);
    assert.ok(saved.expiresAt >= before + day && saved.expiresAt <= (await page.evaluate(() => Date.now())) + day);
    if (!variant) {
      await capture('draftSaved', find('.mq-draft'), true);
      await key(action('close-modal'));
      report.copy.exitNotice = clean(await find('#quiz-exit-message').innerText());
      await key(find('[data-confirm=cancel]'));
    }
  }
  await exit(true);
};
const summary = async (variant, denied = false) => {
  await intro('meeting-role');
  await key(action('start-test'));
  for (let i = 0; i < 5; i++) {
    await key(selected(variant), 'Space');
    await key(action('next-question'));
  }
  await key(action('candidate-save'));
  await find('.mq-report-tools [role=status]').filter({hasText: denied ? /无法保存|不能保存|未能保存/ : /已保存/}).waitFor();
  assert.equal(await action('candidate-save').isDisabled(), !denied);
  if (!variant || denied) await capture(denied ? 'summaryDenied' : 'summarySaved', find('.mq-report-tools'), !denied);
  await exit();
  if (!denied) await history().waitFor();
};
const removeHistory = async (inspect = false) => {
  const clear = find('[data-action=candidate-clear-history]');
  const cancel = find('[data-action=candidate-remove-cancel]');
  const confirm = find('[data-action=candidate-remove-confirm]');
  if (inspect) await setSize(320, 568, 200);
  await key(clear);
  await cancel.waitFor();
  assert.ok(await cancel.evaluate(node => node === document.activeElement));
  await page.keyboard.press('Escape');
  assert.ok(await clear.evaluate(node => node === document.activeElement));
  assert.equal(await history().count(), 1);
  await page.keyboard.press('Enter');
  await cancel.waitFor();
  if (inspect) {
    await capture('confirm', find('.mq-remove-panel'), true);
    await setSize(320, 568, 200);
  }
  await page.keyboard.press('Tab');
  assert.ok(await confirm.evaluate(node => node === document.activeElement));
  await page.keyboard.press('Enter');
  await history().waitFor({state: 'detached'});
  const receipt = find('#history-section [role=status]');
  await receipt.waitFor();
  assert.ok(await receipt.evaluate(node => node === document.activeElement));
  if (inspect) await capture('cleared', find('#history-container'), true);
  const raw = (await values())[1];
  assert.ok(raw === null || JSON.parse(raw).length === 0);
};
try {
  await start();
  const original = site.url;
  await open();
  await equalRaw([null, null], 'fresh browser');
  report.copy.privacy = clean(await find('#candidate-privacy').innerText());
  await draft(0);
  const first = await values();
  assert.equal(first[1], null);
  await summary(0);
  const saved = await values();
  assert.ok(saved[0] === first[0]);
  assert.equal(JSON.parse(saved[1]).length, 1);
  assert.equal(JSON.parse(saved[1])[0].testId, 'meeting-role');
  const deadline = JSON.parse(saved[0]).expiresAt;
  note('A: two choices saved for exactly 24 h. Saving one other test summary did not alter the draft.');
  await open();
  await equalRaw(saved, 'same-address fresh tab');
  await confirmOld();
  await exit(true);
  await equalRaw(saved, 'resume without edits');
  const other = await browser.newContext(options);
  await open({ctx: other});
  await equalRaw([null, null], 'fresh browser profile');
  await checkEmpty();
  await other.close();
  note('Same address in another tab of the original profile resumed Q2 with its selection. Independent profile saw neither record.');
  await stop();
  await start();
  assert.notEqual(new URL(site.url).port, new URL(original).port);
  await open();
  await equalRaw([null, null], 'new port with original browser profile');
  await capture('empty', find('#history-container'), true);
  await checkEmpty();
  note('Stopped A and confirmed TCP refusal. New port B in the same profile had no summary, no resume action and neither key.');
  await draft(1);
  await summary(1);
  const second = await values();
  assert.ok(second[0] && second[1] && second[0] !== saved[0] && second[1] !== saved[1]);
  await removeHistory(true);
  assert.ok((await values())[0] === second[0]);
  await intro();
  await key(action('resume-test'));
  await key(toggle(), 'Space');
  await status().filter({hasText: /已清除/}).waitFor();
  report.copy.draftCleared = clean(await status().innerText());
  await exit(true);
  await page.reload();
  await find('[data-action=open-intro]').first().waitFor();
  await checkEmpty();
  assert.equal((await values())[0], null);
  const bCleared = await values();
  assert.ok(bCleared[1] === null || JSON.parse(bCleared[1]).length === 0);
  note('B: distinct draft and summary. Esc canceled clearance. Tab and Enter confirmed summary removal at 320 px with 200% root text, focus moved to receipt. Separate opt-out removed B draft; both absent after reload.');
  await open({deny:'setItem'});
  await draft(1, true);
  await summary(1, true);
  assert.ok(await page.evaluate(() => window.__denied >= 2));
  await equalRaw(bCleared, 'write denied');
  await open();
  await equalRaw(bCleared, 'normal tab after write denied');
  await checkEmpty();
  note('B: blocked Storage.setItem for both keys. No saved state or resume action, both failures visible.');
  await stop();
  await start(Number(new URL(original).port));
  assert.equal(site.url, original);
  await open();
  await equalRaw(saved, 'A after B clear');
  await confirmOld();
  await exit(true);
  await equalRaw(saved, 'A after B clear and resume');
  note('Stopped B and confirmed refusal. Controlled A restart preserved both original raw strings byte-for-byte and resumed Q2 with selected option.');
  await open({deny:'getItem'});
  await find('[data-action=candidate-retry-history]').waitFor();
  await capture('historyDenied', find('#history-container'));
  await noDraft();
  report.copy.readDenied = clean(await find('#modal-content [role=status]').first().innerText());
  assert.ok(await page.evaluate(() => window.__denied >= 2));
  await open();
  await equalRaw(saved, 'A after denied reads');
  await confirmOld();
  await exit(true);
  note('A: blocked Storage.getItem. No false resume, retry offered for history, original bytes intact on independent normal tab.');
  await open({clock:deadline - 1});
  await equalRaw(saved, 'one millisecond before expiry');
  await confirmOld();
  await exit(true);
  await equalRaw(saved, 'before deadline after resume');
  await open({clock:deadline});
  await equalRaw(saved, 'expired record still stored before opening corresponding test');
  await noDraft();
  await find('#modal-content [role=status]').filter({hasText: /过期/}).waitFor();
  report.copy.expired = clean(await find('#modal-content [role=status]').first().innerText());
  await equalRaw([null, saved[1]], 'after expiry cleanup');
  await exit();
  await page.reload();
  await history().waitFor();
  await noDraft();
  await exit();
  await equalRaw([null, saved[1]], 'after reload');
  note('A: at expiry minus 1 ms the draft resumed, at exact expiry opening the test removed only its draft. Reload retained the summary, but no resume action.');
  await removeHistory();
  await open();
  await checkEmpty();
  await stop();
  note('A: explicit history removal persisted in another tab. Final listener stopped with TCP refusal.');
  assert.deepEqual(report.errors, []);
  assert.equal(git('status', '--porcelain'), '');
  report.layoutConcerns = Object.entries(report.views).filter(([,v]) => v.outOfBounds || v.pageOverflow || v.textOverflow).map(([name]) => name);
  await writeFile(resolve(output, 'receipt.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  if (site) await stop();
  await browser.close();
}
