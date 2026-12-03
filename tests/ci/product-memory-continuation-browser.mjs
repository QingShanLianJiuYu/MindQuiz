import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildInternalCandidate } from '../../scripts/build-internal-candidate.mjs';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const evidence = process.env.MQ_MEMORY_CONTINUATION_EVIDENCE_DIR;
const profile = 'v31';
const route = '/candidate/research/sequence-memory/';
const modulePath = '/js/productMemoryContinuation.js';
const first = ['938', '812', '8276', '78596', '11795'];
const second = ['927', '379', '9784', '48219', '84225'];
const authored = ['274', '918', '5362', '94175', '72258'];
const stem = await mkdtemp(join(tmpdir(), 'mindquiz-continued-memory-'));
const root = page => page.locator('main[data-memory-research]');
const control = (page, name) => root(page).locator(`[data-action="memory-${name}"]`).first();
const values = async (page, selector) => (await root(page).locator(selector + ' [data-memory-value]').allTextContents()).join('');

async function stage(page, phase) {
  await page.locator(`main[data-memory-stage="${phase}"]`).waitFor();
  const [width, content] = await page.evaluate(() => [document.documentElement.clientWidth, document.documentElement.scrollWidth]);
  assert.equal(content, width);
}

async function material(page, id, mode) {
  const label = root(page).locator('[data-memory-material-id]');
  assert.equal(await label.getAttribute('data-memory-material-id'), id);
  assert.equal(await label.getAttribute('data-memory-material-mode'), mode);
}

async function capture(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, engine.name() + '-' + name + '.png'), animations: 'disabled' });
}

async function complete(page, activate, digit, { id, mode, targets, entered = targets, repeatTouch = false }) {
  for (const [index, expected] of targets.entries()) {
    await stage(page, 'study');
    await material(page, id, mode);
    assert.equal(await values(page, '[data-memory-stimulus]'), expected);
    const cover = control(page, 'cover');
    if (repeatTouch && index === 0) {
      await cover.scrollIntoViewIfNeeded();
      const position = await cover.boundingBox();
      const point = [position.x + position.width / 2, position.y + position.height / 2];
      await page.touchscreen.tap(...point);
      await page.touchscreen.tap(...point);
    } else await activate(cover);
    await stage(page, 'recall');
    assert.equal(await root(page).locator('[data-memory-stimulus]').count(), 0);
    assert.match(await root(page).locator('[data-memory-status]').innerText(), /^已填 0/);
    for (const key of entered[index]) await digit(key);
    assert.equal(await values(page, '[data-memory-positions]'), entered[index]);
    await activate(control(page, 'submit'));
    await stage(page, 'feedback');
    const positionRows = await root(page).locator('[data-memory-position-match]').evaluateAll(items =>
      items.map(row => [row.children[1].textContent, row.children[2].textContent, row.dataset.memoryPositionMatch]));
    assert.deepEqual(positionRows, [...expected].map((value, position) =>
      [value, entered[index][position], String(value === entered[index][position])]));
    await activate(control(page, 'next'));
  }
  await stage(page, 'summary');
  await material(page, id, mode);
  let positionCount = 0;
  let roundCount = 0;
  for (const [index, answer] of entered.entries()) {
    const expected = targets[index];
    positionCount += [...expected].filter((key, offset) => key === answer[offset]).length;
    roundCount += Number(expected === answer);
  }
  assert.equal(await root(page).locator('[data-memory-correct-positions]').innerText(), String(positionCount));
  assert.equal(await root(page).locator('[data-memory-exact-rounds]').innerText(), String(roundCount));
  assert.equal(await root(page).locator('[data-memory-total-positions]').innerText(), '20');
  assert.equal(await root(page).locator('[data-memory-total-rounds]').innerText(), '5');
  assert.equal(await root(page).locator('[data-action*="share"],[data-action*="save"]').count(), 0);
  assert.match(await root(page).innerText(), /每组分数只描述当次作答.*各组的难度也可能不同/);
  return [positionCount, roundCount];
}

async function exercise(browser, site, view) {
  const { name, viewport, mobile } = view;
  const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto(site.origin + '/candidate/');
    await page.evaluate(() => { localStorage.setItem('mq-rc20-prior', 'synthetic'); });
    const calls = [];
    const errors = [];
    const writes = [];
    await context.exposeBinding('rc20Write', (_source, method) => writes.push(method));
    await context.addInitScript(() => {
      const genuine = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = array => {
        if (!(array instanceof Uint32Array) || array.length !== 1) return genuine(array);
        array[0] = 0; // The public artifact never receives a URL seed or fixture query.
        return array;
      };
      for (const method of ['setItem', 'removeItem', 'clear']) {
        const storage = Storage.prototype[method];
        Storage.prototype[method] = function (...args) {
          void globalThis.rc20Write(method);
          return Reflect.apply(storage, this, args);
        };
      }
    });
    page.on('request', request => {
      const url = new URL(request.url());
      calls.push([url.origin, url.pathname, request.method(), url.search, request.postData()]);
    });
    page.on('pageerror', error => errors.push(error.message));
    await context.route('**/*', request => new URL(request.request().url()).origin === site.origin
      ? request.continue() : request.abort());
    assert.equal((await page.goto(site.origin + route)).status(), 200);
    await stage(page, 'intro');
    const activate = async node => {
      if (mobile) {
        // Use a distinct physical point when moving from feedback into a new choice.
        const fromFeedback = await node.getAttribute('data-action') === 'memory-next';
        return node.tap(fromFeedback ? { position: { x: 12, y: 10 } } : undefined);
      }
      for (let i = 0; i < 30; i++) {
        if (await node.evaluate(element => element === document.activeElement)) {
          assert.ok(await node.evaluate(element => element.matches(':focus-visible')));
          await page.keyboard.press('Enter');
          return;
        }
        await page.keyboard.press('Tab');
      }
      assert.fail('keyboard did not reach the requested control');
    };
    const digit = key => mobile ? root(page).locator(`[data-digit="${key}"]`).tap() : page.keyboard.press(key);
    for (const [action, label] of [
      ['begin', '用原材料复练'], ['new', '用新材料练习'], ['generate', '生成一组新数字'],
    ]) {
      const choice = control(page, action);
      assert.equal(await choice.innerText(), label);
      const bounds = await choice.boundingBox();
      assert.ok(bounds && bounds.y >= 0 && bounds.y + bounds.height <= viewport.height, label + ' must be above the fold');
    }
    await capture(page, name + '-choices');
    await activate(control(page, 'generate'));
    const attempts = [await complete(page, activate, digit, {
      id: 'SM-GENERATED-01', mode: 'generated', targets: first, entered: [...first.slice(0, 4), '17195'], repeatTouch: mobile,
    })];
    await capture(page, name + '-generated-report');
    const versions = root(page).locator('.mq-memory-footer details');
    if (mobile) await versions.locator('summary').tap();
    else await versions.locator('summary').click();
    assert.match(await versions.innerText(), /sequence-memory-rc20-generated-content-v1/);
    assert.match(await versions.innerText(), /sequence-memory-p03-r04-scoring-v1/);
    await capture(page, name + '-generated-versions');
    await activate(control(page, 'restart'));
    attempts.push(await complete(page, activate, digit, { id: 'SM-GENERATED-01', mode: 'repeat', targets: first }));
    await activate(control(page, 'new'));
    attempts.push(await complete(page, activate, digit, { id: 'SM-NEW-01', mode: 'new', targets: authored }));
    await activate(control(page, 'generate'));
    attempts.push(await complete(page, activate, digit, { id: 'SM-GENERATED-02', mode: 'generated', targets: second }));
    assert.deepEqual(attempts, [[18, 4], [20, 5], [20, 5], [20, 5]]);
    await activate(control(page, 'generate'));
    await stage(page, 'study');
    await material(page, 'SM-GENERATED-03', 'generated');
    await activate(control(page, 'cover'));
    await digit('9');
    await activate(control(page, 'exit'));
    const exit = page.locator('dialog[open]');
    await exit.waitFor();
    await activate(exit.getByRole('button', {name:'继续练习', exact:true}));
    assert.match(await root(page).locator('[data-memory-status]').innerText(), /^已填 1/);
    await activate(control(page, 'exit'));
    await activate(exit.getByRole('button', {name:'退出并清除', exact:true}));
    await page.waitForURL(url => url.pathname === '/candidate/');
    await page.goBack();
    await stage(page, 'intro');
    assert.equal(await root(page).locator('[data-memory-material-id], [data-memory-stimulus], [data-memory-positions], [data-memory-review]').count(), 0);
    await activate(control(page, 'generate'));
    await stage(page, 'study');
    await material(page, 'SM-GENERATED-01', 'generated');
    assert.equal(await values(page, '[data-memory-stimulus]'), first[0]);
    await page.reload();
    await stage(page, 'intro');
    assert.equal(await root(page).locator('[data-memory-material-id], [data-memory-stimulus], [data-memory-positions], [data-memory-review]').count(), 0);
    assert.ok(calls.some(([, path]) => path === modulePath));
    assert.ok(calls.every(([origin, path, method, search, body]) =>
      origin === site.origin && !path.startsWith('/api/') && method === 'GET' && !search && body === null));
    assert.deepEqual(errors, []);
    assert.deepEqual(writes, []);
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(await page.evaluate(async () => ({
      local: Object.entries(localStorage), session: Object.entries(sessionStorage),
      db: await indexedDB.databases(), caches: await caches.keys(),
    })), { local: [['mq-rc20-prior','synthetic']], session: [], db: [], caches: [] });
    console.log(JSON.stringify({ check: 'generated continuation', engine: engine.name(), viewport,
      input: mobile ? 'touch' : 'keyboard', attempts, exitBackAndReloadCleared: true,
      generatedSessionReset: true, authoredCursorPreserved: true, storageWrites: 0, apiCalls: 0 }));
  } finally {
    await context.close();
  }
}

let site;
let predecessor;
let browser;
try {
  if (evidence) await mkdir(evidence, { recursive: true });
  const artifact = process.argv[2] ? resolve(process.argv[2]) : join(stem, 'v31');
  const before = process.argv[3] ? resolve(process.argv[3]) : join(stem, 'v3');
  if (!process.argv[2]) await buildInternalCandidate(artifact, { profile });
  if (!process.argv[3]) await buildInternalCandidate(before, { profile: 'v3' });
  site = await startInternalCandidate(artifact, { profile });
  predecessor = await startInternalCandidate(before, { profile: 'v3' });
  assert.equal((await fetch(predecessor.origin + modulePath)).status, 404);
  assert.equal((await fetch(predecessor.origin + route)).status, 200);
  assert.equal((await fetch(site.origin + modulePath)).status, 200);
  assert.equal((await fetch(site.origin + route)).status, 200);
  console.log(JSON.stringify({ check: 'V31 serves generation only on its verified profile', oldV3Module: 404, continuedModule: 200 }));
  browser = await engine.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  for (const view of [
    { name: 'desktop', viewport: { width: 1440, height: 900 }, mobile: false },
    { name: 'short', viewport: { width: 320, height: 600 }, mobile: true },
  ]) await exercise(browser, site, view);
} finally {
  await browser?.close();
  await site?.close();
  await predecessor?.close();
  await rm(stem, { recursive: true, force: true });
}
