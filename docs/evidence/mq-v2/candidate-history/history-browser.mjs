import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const mode = process.argv[2];
const root = resolve(process.argv[3]);
const isolated = mode === 'isolated';
assert.ok(['baseline', 'proposal', 'isolated'].includes(mode));
const server = isolated ? 'serve.mjs' : 'scripts/serve-product-candidate.mjs';
const { startProductCandidate } = await import(pathToFileURL(join(root, server)));
const { chromium } = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const site = await startProductCandidate();
const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium' });
const panel = '#history-container';
const answerKey = 'mindquiz.p02-r01.history';
const legacyKey = 'quiz_site_history:guest';
const seed = [{ testId: 'spirit-animal', testName: '合成摘要夹具', winners: [{ key: 'owl', name: '夜行观察者' }],
  version: { content: 'qa-content', scoring: 'qa-scoring', report: 'qa-report' }, completedAt: '2026-01-01T00:00:00.000Z' }];
const entries = page => page.locator(`${panel} [data-action="candidate-history"]`);
const action = (page, name) => page.locator(`#modal-content [data-action="${name}"]`).first();
const report = page => page.locator('#modal-content [data-result-key]');
const svg = '[data-result-key]';

async function closeReaderOrReport(page, activate) {
  await activate(action(page, 'close-modal'));
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
}

async function complete(page, activate) {
  await activate(action(page, 'start-test'));
  for (let item = 1; item <= 10; item++) {
    const id = `A-${String(item).padStart(2, '0')}-A`;
    const option = page.locator(`#modal-content [data-option-id="${id}"]`);
    await activate(option);
    assert.equal(await option.getAttribute('aria-pressed'), 'true');
    await activate(action(page, 'next-question'));
  }
  await report(page).first().waitFor();
  assert.deepEqual(await report(page).evaluateAll(cards => cards.map(card => card.dataset.resultKey)), ['owl']);
}

const rawStorage = page => page.evaluate(() => window.qaReadStorage());
const savedNotice = page => page.locator('#modal-content .mq-report-tools [role="status"]');

async function exercise(label, viewport, steps) {
  const touch = viewport.width < 400;
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch });
  try {
    const page = await context.newPage();
    const paths = [];
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => paths.push({ url: request.url(), type: request.resourceType(), method: request.method() }));
    await page.addInitScript(({ answerKey, legacyKey, label, seed }) => {
      const original = Object.fromEntries(['getItem', 'setItem', 'removeItem'].map(name => [name, Storage.prototype[name]]));
      if (original.getItem.call(localStorage, legacyKey) === null) original.setItem.call(localStorage, legacyKey, 'existing-legacy-record');
      if (label === 'clear-denied' && original.getItem.call(localStorage, answerKey) === null) {
        original.setItem.call(localStorage, answerKey, JSON.stringify(seed));
      }
      const events = [];
      for (const name of Object.keys(original)) {
        Storage.prototype[name] = function (key, ...args) {
          if (this === localStorage && key === answerKey) {
            const deny = label === 'read-denied' && name === 'getItem' ||
              label === 'write-denied' && name === 'setItem' || label === 'clear-denied' && name === 'removeItem';
            events.push([name, deny]);
            if (deny) throw new DOMException('Controlled history unavailable', 'SecurityError');
          }
          return original[name].call(this, key, ...args);
        };
      }
      window.qaReadStorage = () => ({
        history: JSON.parse(original.getItem.call(localStorage, answerKey)),
        legacy: original.getItem.call(localStorage, legacyKey), events,
      });
    }, { answerKey, legacyKey, label, seed });
    const activate = item => touch ? item.tap() : item.click();
    const result = await steps(page, activate);
    const metrics = await rawStorage(page);
    assert.equal(metrics.legacy, 'existing-legacy-record');
    assert.deepEqual(errors, []);
    assert.ok(paths.every(({ url, type, method }) => {
      const parsed = new URL(url);
      return parsed.origin === site.origin && !parsed.pathname.startsWith('/api/') && method === 'GET' &&
        !['fetch', 'xhr', 'websocket', 'eventsource'].includes(type);
    }));
    const moduleReads = paths.filter(({ url }) => new URL(url).pathname === '/js/productHistory.js').length;
    assert.equal(moduleReads > 0, mode !== 'baseline', 'actual guarded/closed module use');
    console.log(JSON.stringify({ mode, label, viewport, ...result, moduleReads, api: 0, legacyUntouched: true }));
  } finally {
    await context.close();
  }
}

try {
  const module = await fetch(site.origin + '/js/productHistory.js');
  assert.equal(module.status, mode === 'baseline' ? 404 : 200);
  await exercise('positive', { width: 1280, height: 800 }, async (page, activate) => {
    await page.goto(site.url + 'tests/spirit-animal');
    await complete(page, activate);
    assert.equal((await rawStorage(page)).history, null);
    await activate(action(page, 'candidate-save'));
    assert.match(await savedNotice(page).innerText(), /已保存结果摘要/);
    assert.equal(await savedNotice(page).evaluate(node => node === document.activeElement), true);
    assert.equal(await action(page, 'candidate-save').isDisabled(), true);
    const { history, events } = await rawStorage(page);
    assert.equal(history.length, 1);
    const [summary] = history;
    assert.deepEqual(Object.keys(summary).sort(), ['completedAt', 'testId', 'testName', 'version', 'winners']);
    assert.equal(summary.testId, 'spirit-animal');
    assert.deepEqual(summary.winners.map(({ key }) => key), ['owl']);
    assert.equal(events.filter(([operation]) => operation === 'setItem').length, 1);
    await closeReaderOrReport(page, activate);
    await page.reload();
    await entries(page).first().waitFor();
    assert.equal(await entries(page).count(), 1);
    await activate(entries(page).first());
    const reader = page.locator('#modal-content .mq-history-reader');
    await reader.waitFor();
    assert.match(await reader.innerText(), /本机结果摘要|记录版本/);
    assert.equal(await reader.locator(svg).count(), 0);
    assert.equal(await reader.locator('[data-action="candidate-share"]').count(), 0);
    await activate(action(page, 'open-recommend'));
    await action(page, 'start-test').waitFor();
    assert.match(new URL(page.url()).pathname, /\/candidate\/tests\/spirit-animal/);
    await closeReaderOrReport(page, activate);
    await activate(page.locator(`${panel} [data-action="candidate-clear-history"]`));
    assert.match(await page.locator(`${panel} [role="status"]`).innerText(), /已清除本机历史/);
    assert.equal(await page.locator(`${panel} h2`).evaluate(node => node === document.activeElement), true);
    assert.equal((await rawStorage(page)).history, null);
    await page.reload();
    await page.locator(`${panel} h2`).waitFor();
    assert.equal(await entries(page).count(), 0);
    return { manualOnly: true, summaryFields: Object.keys(summary).sort(), savedAfterReload: true,
      readerOpensIntro: true, clearHasFocus: true, emptyAfterReload: true };
  });

  await exercise('read-denied', { width: 390, height: 844 }, async page => {
    await page.goto(site.url);
    assert.match(await page.locator(`${panel} [role="status"]`).innerText(), /无法读取本机历史/);
    assert.equal(await entries(page).count(), 0);
    assert.equal(await page.locator(`${panel} [data-action="candidate-clear-history"]`).count(), 0);
    assert.ok((await rawStorage(page)).events.some(([name, denied]) => name === 'getItem' && denied));
    return { unreadableNotice: true, clearPresent: false };
  });

  await exercise('write-denied', { width: 390, height: 844 }, async (page, activate) => {
    await page.goto(site.url + 'tests/spirit-animal');
    await complete(page, activate);
    await activate(action(page, 'candidate-save'));
    assert.match(await savedNotice(page).innerText(), /无法保存/);
    assert.equal(await action(page, 'candidate-save').isEnabled(), true);
    assert.equal(await report(page).count(), 1);
    assert.equal((await rawStorage(page)).history, null);
    assert.ok((await rawStorage(page)).events.some(([name, denied]) => name === 'setItem' && denied));
    await activate(action(page, 'candidate-share'));
    await page.locator('#modal-content .mq-share-preview').waitFor();
    return { writesDenied: true, reportPreserved: true, sharePreserved: true };
  });

  await exercise('clear-denied', { width: 1280, height: 800 }, async (page, activate) => {
    await page.goto(site.url);
    await entries(page).first().waitFor();
    await activate(page.locator(`${panel} [data-action="candidate-clear-history"]`));
    assert.match(await page.locator(`${panel} [role="status"]`).innerText(), /未允许清除本机历史/);
    assert.equal(await page.locator(`${panel} h2`).evaluate(node => node === document.activeElement), true);
    assert.equal(await entries(page).count(), 1);
    const before = await rawStorage(page);
    assert.deepEqual(before.history, seed);
    assert.ok(before.events.some(([name, denied]) => name === 'removeItem' && denied));
    await activate(entries(page).first());
    await page.locator('#modal-content .mq-history-reader').waitFor();
    await closeReaderOrReport(page, activate);
    await page.reload();
    await entries(page).first().waitFor();
    assert.deepEqual((await rawStorage(page)).history, seed);
    return { clearDenied: true, noticeAndFocus: true, readerStillOpens: true, preservedAfterReload: true };
  });
} finally {
  await browser.close();
  await site.close();
}
