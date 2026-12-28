import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source, ...extra] = process.argv.slice(2);
assert.ok(artifact && !extra.length, 'Usage: node tests/ci/product-history-remove-browser.mjs <artifact> [source]');
const root = resolve(artifact);
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const manifest = await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json'));
const scripts = source ? pathToFileURL(resolve(source, 'scripts') + '/') : new URL('../../scripts/', import.meta.url);
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = internal
  ? await (await import(new URL('serve-internal-candidate.mjs', scripts))).startInternalCandidate(root, { profile: 'v32' })
  : await (await import(new URL('serve-candidate-artifact.mjs', scripts))).startCandidateArtifact({ root });

const url = site.origin + '/candidate/#history-section';
const historyKey = 'mindquiz.p02-r01.history';
function summary(testId, testName, key, name) {
  return {
    testId, testName, winners: [{ key, name }],
    version: {
      content: testId + '-p02-r01-content-v1', scoring: 'p02-r01-weighted-highest-ties-v1',
      report: testId + '-p02-r02-report-v2',
    },
    completedAt: '2026-12-01T09:00:00.000Z',
  };
}
const direct = summary('communication-style', '你的沟通风格是什么？', 'direct', '先讲重点');
const fox = summary('spirit-animal', '你的灵魂动物是什么？', 'fox', '狐狸');
const initial = JSON.stringify([direct, fox], null, 2);
const keep = {
  'mindquiz.p02-r01.draft.spirit-animal': JSON.stringify({
    contentVersion: fox.version.content, scoringVersion: fox.version.scoring,
    questionId: 'A-02', choices: { 'A-01': 'A-01-B' }, expiresAt: Date.now() + 3600000,
  }),
  'unrelated.setting': 'keep this value',
};

async function checkRepeatRemoval(page, action, write) {
  const confirm = action('remove-confirm');
  const storage = () => page.evaluate(() => ({ ...localStorage }));
  for (const [name, size] of [['clear-history', 100], ['remove-one', 200]]) {
    await write(initial);
    await action('history').filter({ hasText: '狐狸' }).waitFor();
    const button = action(name).first();
    // Measure where the real prompt scrolls, then close it before using the mouse.
    const before = await button.evaluate(async (node, size) => {
      document.documentElement.style.fontSize = size + '%';
      await document.fonts.ready;
      node.scrollIntoView({ block: 'end', behavior: 'instant' });
      return node.getBoundingClientRect().toJSON();
    }, size);
    await button.press('Enter');
    const after = await confirm.evaluate(node => node.getBoundingClientRect().toJSON());
    await page.keyboard.press('Escape');
    const left = Math.max(before.left, after.left);
    const right = Math.min(before.right, after.right);
    assert.ok(right - left > 2, JSON.stringify({ name, before, after }));
    const x = Math.round((left + right) / 2);
    const y = Math.round(after.top + after.height / 2);
    await button.evaluate((node, y) => {
      const r = node.getBoundingClientRect();
      scrollBy({ top: r.top + r.height / 2 - y, behavior: 'instant' });
      window.removalClicks = [];
      document.addEventListener('click', function record(event) {
        if (event.isTrusted) window.removalClicks.push(event.target.closest('button')?.dataset.action);
        if (window.removalClicks.length === 2) document.removeEventListener('click', record, true);
      }, true);
    }, y);
    await page.mouse.dblclick(x, y, { delay: 30 });
    const clicks = await page.evaluate(() => window.removalClicks);
    console.log(JSON.stringify({ repeatRemoval: name, size, x, y, clicks }));
    assert.deepEqual(clicks, ['candidate-' + name, 'candidate-remove-confirm']);
    assert.ok(await confirm.isVisible());
    assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'candidate-remove-cancel');
    const unchanged = { ...keep, [historyKey]: initial };
    assert.deepEqual(await storage(), unchanged);
    await page.keyboard.press('Enter');
    assert.ok(await confirm.isHidden());
    assert.deepEqual(await storage(), unchanged);
    // A fresh deliberate confirmation must still work.
    await button.press('Enter');
    await confirm.press('Enter');
    await confirm.waitFor({ state: 'hidden' });
    assert.deepEqual(await storage(), name === 'clear-history' ? keep : { ...keep, [historyKey]: JSON.stringify([fox]) });
  }
}

async function check(browser) {
  const localStorage = Object.entries({ ...keep, [historyKey]: initial }).map(([name, value]) => ({ name, value }));
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 }, reducedMotion: 'reduce',
    storageState: { cookies: [], origins: [{ origin: site.origin, localStorage }] },
  });
  context.setDefaultTimeout(6000);
  const errors = [];
  context.on('page', tab => tab.on('pageerror', error => errors.push(error.message)));
  const page = await context.newPage();
  const section = page.locator('#history-section');
  const action = name => section.locator('[data-action="candidate-' + name + '"]');
  const target = page.locator('[data-action="candidate-history"][data-record-id="spirit-animal"]').filter({ hasText: '狐狸' });
  const remove = section.locator('li').filter({ has: target }).locator('[data-action="candidate-remove-one"]');
  const confirm = action('remove-confirm');
  const cancel = action('remove-cancel');
  const focus = async button => assert.ok(await button.evaluate(node => node === document.activeElement), String(button));
  const verify = async raw => assert.deepEqual(await page.evaluate(() => ({ ...window.localStorage })),
    { ...keep, [historyKey]: raw });
  async function begin(button, subject) {
    await button.press('Enter');
    await section.getByRole('group', { name: subject }).waitFor();
    assert.equal(await button.getAttribute('aria-expanded'), 'true');
    await focus(cancel);
    await verify(initial);
  }
  try {
    await page.goto(url);
    await target.waitFor();
    assert.equal(await action('history').count(), 2);
    assert.equal(await action('remove-one').count(), 2, 'Expected one removal control per row');
    for (const method of ['escape', 'cancel']) {
      await begin(remove, /狐狸/);
      if (method === 'escape') await page.keyboard.press('Escape');
      else await cancel.click();
      await confirm.waitFor({ state: 'hidden' });
      assert.equal(await remove.getAttribute('aria-expanded'), 'false');
      await focus(remove);
      await verify(initial);
    }
    await begin(remove, /狐狸/);
    await confirm.click();
    await target.waitFor({ state: 'hidden' });
    assert.match(await section.getByRole('status').innerText(), /已移除/);
    await action('history').filter({ hasText: '先讲重点' }).waitFor();
    assert.equal(await action('remove-one').count(), 0);
    await verify(JSON.stringify([direct]));

    const other = await context.newPage();
    await other.goto(url);
    const write = value => other.evaluate(([key, raw]) => window.localStorage.setItem(key, raw), [historyKey, value]);
    await write(initial);
    await page.bringToFront();
    await target.waitFor();
    // An unrelated update must not transfer the focused removal control to another row.
    await target.press('Tab');
    await focus(remove);
    const analytical = { ...direct, winners: [{ key: 'analytical', name: '先核对信息' }] };
    await write(JSON.stringify([analytical, fox]));
    await action('history').filter({ hasText: '先核对信息' }).waitFor();
    await focus(remove);
    const changed = JSON.stringify([direct, { ...fox, winners: [{ key: 'wolf', name: '狼' }] }]);
    await write(changed);
    const wolf = action('history').filter({ hasText: '狼' });
    await wolf.waitFor();
    await focus(section.getByRole('heading', { name: '本机历史' }));

    // Keep the count unchanged while confirming. A list-length check alone is insufficient.
    await write(initial);
    await target.waitFor();
    await begin(action('clear-history'), /全部\s*2\s*条/);
    await write(changed);
    await wolf.waitFor();
    assert.match(await section.getByRole('status').innerText(), /取消/);
    await confirm.waitFor({ state: 'hidden' });
    await cancel.waitFor({ state: 'hidden' });
    assert.equal(await section.locator('h2:focus, [role="status"]:focus, [data-action="candidate-history"]:focus').count(), 1);
    await verify(changed);
    await checkRepeatRemoval(page, action, write);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ cancelled: 2, removed: 1, focusRechecked: true, batchInvalidated: true, draftPreserved: true }));
  } finally {
    await context.close();
  }
}

// Run against both catalogs. A draft discovered here still belongs to the
// introduction, including when the storage event has not arrived yet.
async function checkLookup(browser) {
  const prefix = 'mindquiz.p02-r01.draft.';
  const keys = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'].map(id => prefix + id);
  const replacement = keep[keys[0]].replace('A-01-B', 'A-01-D');
  const other = JSON.stringify({ ...JSON.parse(replacement), contentVersion: direct.version.content,
    questionId: 'C-02', choices: { 'C-01': 'C-01-D' } });
  const stored = { ...keep, [keys[1]]: other, [keys[2]]: '{', [keys[3]]: 'unreadable',
    [prefix + 'relationship-plans']: 'excluded', [historyKey]: initial };
  const context = await browser.newContext({
    viewport: { width: 320, height: 568 }, reducedMotion: 'reduce',
    storageState: { cookies: [], origins: [{ origin: site.origin,
      localStorage: Object.entries(stored).map(([name, value]) => ({ name, value })) }] },
  });
  const errors = [];
  context.on('page', tab => tab.on('pageerror', error => errors.push(error.message)));
  try {
    await context.clock.install();
    const writer = await context.newPage();
    await writer.goto(url);
    const page = await context.newPage();
    await page.addInitScript(({ prefix, blocked }) => {
      window.probes = [];
      window.writes = 0;
      for (const method of ['getItem', 'setItem', 'removeItem']) {
        const native = Storage.prototype[method];
        Storage.prototype[method] = function (key, ...args) {
          if (this === localStorage && key.startsWith(prefix)) {
            if (method === 'getItem') {
              window.probes.push(key);
              if (key === blocked) throw new DOMException('Unavailable', 'SecurityError');
            } else window.writes++;
          }
          return native.call(this, key, ...args);
        };
      }
    }, { prefix, blocked: keys[3] });
    const button = page.locator('[data-action=candidate-find-drafts]');
    const list = page.locator('#mq-draft-results');
    const items = list.locator('button');
    const note = page.locator('#mq-draft-message');
    const unchanged = async () => {
      assert.equal(await page.evaluate(() => window.writes), 0);
      assert.deepEqual(await writer.evaluate(() => ({ ...localStorage })), stored);
    };
    const collapsed = async () => {
      await page.locator('#mq-find-drafts[aria-expanded=false]').waitFor();
      assert.equal(await items.count(), 0);
      assert.equal(await list.textContent(), '');
      assert.ok(await list.isHidden());
    };
    await page.goto(url);
    await collapsed();
    assert.deepEqual(await page.evaluate(() => window.probes), []);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await button.press('Enter');
    assert.deepEqual(await page.evaluate(() => window.probes), keys);
    assert.deepEqual(await items.allTextContents(), [fox.testName, direct.testName]);
    assert.match(await note.innerText(), /无法读取.*未列出/);
    assert.doesNotMatch(await list.innerHTML(), /A-01|C-01|choices|draft\.|expiresAt/);
    assert.ok(await items.first().evaluate(node => {
      const r = node.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth;
    }));
    await unchanged();
    await page.keyboard.press('Tab');
    assert.ok(await items.first().evaluate(node => node === document.activeElement));
    await page.keyboard.press('Escape');
    await collapsed();
    assert.ok(await button.evaluate(node => node === document.activeElement));

    await button.press('Space');
    const reads = () => page.evaluate(() => window.probes.length);
    const beforeRelease = await reads();
    await page.keyboard.down('Space');
    await writer.evaluate(([key, raw]) => localStorage.setItem(key, raw), [keys[0], replacement]);
    stored[keys[0]] = replacement;
    await collapsed();
    await page.keyboard.press('Shift');
    await page.keyboard.up('Space');
    await collapsed();
    assert.equal(await reads(), beforeRelease, 'Releasing Close must not read new drafts');
    assert.match(await note.innerText(), /重新查找/);
    await button.press('Enter');
    // Same document, no storage event. An old row cannot activate a replacement.
    await items.first().evaluate((node, [key, raw]) => {
      localStorage.setItem(key, raw);
      window.writes = 0;
      node.click();
    }, [keys[0], keep[keys[0]]]);
    stored[keys[0]] = keep[keys[0]];
    await collapsed();
    assert.match(await note.innerText(), /无法确认/);
    assert.equal(await page.locator('[data-action=resume-test]').count(), 0);
    await unchanged();

    await button.press('Enter');
    const beforeMouse = await reads();
    const box = await button.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await writer.evaluate(key => localStorage.removeItem(key), keys[1]);
    delete stored[keys[1]];
    await collapsed();
    await page.mouse.up();
    await collapsed();
    assert.equal(await reads(), beforeMouse, 'Pointer release must not reopen the draft list');
    assert.match(await note.innerText(), /重新查找/);
    await button.press('Enter');
    assert.deepEqual(await items.allTextContents(), [fox.testName]);

    // A separate summary edit replaces the focused draft toggle. A native
    // repeat now targets its replacement, still part of the same close press.
    const beforeRebuild = await reads();
    const original = await button.elementHandle();
    await page.keyboard.down('Space');
    stored[historyKey] = JSON.stringify([fox]);
    await writer.evaluate(([key, raw]) => localStorage.setItem(key, raw), [historyKey, stored[historyKey]]);
    await original.waitForElementState('hidden');
    assert.ok(await original.evaluate(node => !node.isConnected));
    assert.ok(await button.evaluate(node => node === document.activeElement));
    await page.keyboard.down('Space');
    await page.keyboard.up('Space');
    assert.equal(await reads(), beforeRebuild, 'A repeated Space must not expose drafts on a new button');
    await collapsed();
    await unchanged();
    await button.press('Space');
    assert.deepEqual(await items.allTextContents(), [fox.testName]);
    await page.reload();
    await collapsed();
    assert.deepEqual(await page.evaluate(() => window.probes), []);
    await button.press('Enter');
    await items.first().press('Enter');
    await collapsed();
    await page.locator('[data-action=resume-test]').press('Enter');
    await page.locator('[data-quiz-current]').waitFor();
    assert.equal(await page.locator('[data-quiz-current]').innerText(), '2');
    await unchanged();
    await page.goto(url);
    await button.press('Enter');
    await items.first().waitFor();
    await context.clock.fastForward(3600001);
    await collapsed();
    assert.match(await note.innerText(), /过期/);
    await button.press('Enter');
    assert.equal(await items.count(), 0);
    assert.match(await note.innerText(), /无法读取.*未列出/);
    await unchanged();
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ draftRelease: ['space-shift', 'mouse', 'space-rebuild-repeat'], additionalReads: 0 }));
    console.log(JSON.stringify({ draftLookup: true, initialReads: 0, queried: keys.length, resumable: 2,
      partial: true, invalidated: ['update', 'same-page', 'remove', 'reload', 'expiry'], resumed: 2, writes: 0 }));
  } finally {
    await context.close();
  }
}

let browser;
try {
  browser = await engine.launch({ executablePath });
  console.log(JSON.stringify({ scope: internal ? 'C' : 'A', engine: engine.name(), version: browser.version(),
    digest: createHash('sha256').update(manifest).digest('hex') }));
  await check(browser);
  await checkLookup(browser);
} finally {
  await browser?.close();
  await site.close();
}
