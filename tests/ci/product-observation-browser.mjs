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
const evidence = process.env.MQ_OBSERVATION_EVIDENCE_DIR;
const profile = process.env.MQ_OBSERVATION_PROFILE ?? 'v31';
const directory = '/candidate/';
const route = '/candidate/research/observation-challenge/';
const cardId = 'mq-practice-observation-challenge';
const contentPath = '/js/productObservationContent.js';
const coverPath = '/assets/internal-candidate/observation-challenge.webp';
const sentinel = ['mindquiz.p02-r01.history', '[]'];
// Blind comparison oracle independent of item source.
const key = ['B', 'C', 'A', 'D'];
const positions = ['A', 'B', 'C', 'D'];
const heading = page => page.locator('#modal-content [data-quiz-heading]');
const action = (page, name) => page.locator(`#modal-content [data-action="${name}"]`);
const optionId = (number, position) => `OBS-0${number}-${position}`;

async function tabTo(page, control) {
  for (let index = 0; index < 36; index++) {
    if (await control.evaluate(node => node === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail('Normal Tab navigation must reach the indicated control.');
}

async function photograph(page, name, scene) {
  if (evidence) await page.screenshot({ path: join(evidence, `${engine.name()}-${name}-${scene}.png`), animations: 'disabled' });
}

async function journey(browser, site, { name, viewport, touch, vector, expected }) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const requests = [];
  const errors = [];
  const storageOperations = [];
  await context.exposeBinding('recordObservationStorage', (_source, operation) => storageOperations.push(operation));
  await context.addInitScript(() => {
    for (const method of ['setItem', 'removeItem', 'clear']) {
      const operation = Storage.prototype[method];
      Storage.prototype[method] = function (...args) {
        window.recordObservationStorage([this === localStorage ? 'local' : 'session', method, ...args]);
        return operation.apply(this, args);
      };
    }
  });
  context.on('request', request => requests.push([request.method(), new URL(request.url())]));
  page.on('pageerror', error => errors.push(error.message));

  const activate = async control => {
    await control.waitFor();
    if (touch) {
      await control.tap();
      // Give consecutive intentional taps time to clear the reused controller's same-point guard.
      await page.waitForTimeout(360);
    } else {
      await tabTo(page, control);
      await page.keyboard.press('Enter');
    }
  };
  const choose = (round, position) => activate(page.locator(`[data-option-id="${optionId(round, position)}"]`));
  const checkFocus = () => page.waitForFunction(() => document.activeElement?.hasAttribute('data-quiz-heading'));

  async function intro() {
    await action(page, 'start-test').waitFor();
    await checkFocus();
    assert.equal(new URL(page.url()).pathname, route);
    assert.match(await heading(page).innerText(), /印样里，哪一格变了？/);
  }

  try {
    await page.goto(site.origin + directory);
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), sentinel);
    const card = page.locator('#' + cardId);
    await card.waitFor();
    assert.equal(await card.getAttribute('href'), route);
    assert.equal(await card.locator('.mq-category').innerText(), '趣味观察');
    assert.match(await card.locator('xpath=ancestor::section[1]').locator('h3').innerText(), /认知与学习/);
    await card.scrollIntoViewIfNeeded();
    await page.waitForFunction(id => {
      const image = document.getElementById(id)?.querySelector('img');
      return image?.complete && image.naturalWidth > 0;
    }, cardId);
    assert.equal(requests.some(([, url]) => url.pathname === contentPath), false);
    await photograph(page, name, 'discovery');
    await activate(card);
    await intro();
    await photograph(page, name, 'intro');
    await activate(action(page, 'start-test'));
    await checkFocus();
    await activate(action(page, 'next-question'));
    assert.match(await page.locator('#candidate-question-error').innerText(), /请先选择/);
    assert.equal(await page.locator('[data-quiz-current]').innerText(), '1');

    // Set a temporary round-one choice, then go back and change it for the actual report.
    const temporary = vector[0] === 'A' ? 'D' : 'A';
    await choose(1, temporary);
    await activate(action(page, 'next-question'));
    await activate(action(page, 'go-back'));
    assert.equal(await page.locator(`[data-option-id="${optionId(1, temporary)}"]`).getAttribute('aria-pressed'), 'true');
    const exit = action(page, 'close-modal');
    await activate(exit);
    const dialog = page.getByRole('dialog', { name: '退出这次练习？' });
    await dialog.waitFor();
    await photograph(page, name, 'exit-confirmation');
    await activate(dialog.getByRole('button', { name: '继续答题' }));
    await dialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement?.dataset.action === 'close-modal');
    assert.equal(await page.locator(`[data-option-id="${optionId(1, temporary)}"]`).getAttribute('aria-pressed'), 'true');

    for (let index = 0; index < vector.length; index++) {
      if (index > 0) await checkFocus();
      assert.equal(await page.locator('[data-observation-correct]').count(), 0);
      assert.equal(await page.locator('[data-quiz-current]').innerText(), String(index + 1));
      const print = page.locator('[data-observation-pair]');
      const original = print.getByRole('region', { name: '原印样' });
      const reprint = print.getByRole('region', { name: '复印样' });
      const before = await original.locator('.mq-observation-description').allTextContents();
      const after = await reprint.locator('.mq-observation-description').allTextContents();
      assert.equal(before.length, 4);
      assert.deepEqual(before.flatMap((description, slot) => description === after[slot] ? [] : [positions[slot]]), [key[index]]);
      const bounds = await print.evaluate(node => {
        const [left, right] = node.children;
        const a = left.getBoundingClientRect();
        const b = right.getBoundingClientRect();
        return { left: a.left, right: b.right, gap: b.left - a.right, deltaY: b.top - a.top, screen: window.innerWidth };
      });
      assert.ok(bounds.left >= 0 && bounds.right <= bounds.screen && bounds.gap > 0 && bounds.deltaY === 0, JSON.stringify(bounds));
      const choiceBounds = await page.locator('.mq-options .mq-option').evaluateAll(nodes => nodes.map(node => {
        const bounds = node.getBoundingClientRect();
        return { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
      }));
      const [topLeft, topRight, bottomLeft, bottomRight] = choiceBounds;
      assert.equal(choiceBounds.length, 4);
      assert.equal(topLeft.y, topRight.y);
      assert.equal(bottomLeft.y, bottomRight.y);
      assert.equal(topLeft.x, bottomLeft.x);
      assert.equal(topRight.x, bottomRight.x);
      assert.ok(topRight.x > topLeft.x && bottomLeft.y > topLeft.y);
      assert.ok(choiceBounds.every(({ width, height }) => width >= 44 && height >= 44));
      if (index === 0 || index === 3) await photograph(page, name, `round-${index + 1}`);
      await choose(index + 1, vector[index]);
      await activate(action(page, 'next-question'));
    }

    await page.locator('[data-observation-count]').waitFor();
    await checkFocus();
    assert.equal(await page.locator('[data-observation-count]').innerText(), String(expected));
    assert.match(await page.locator('#modal-content').innerText(), /无法判断智力或注意力水平/);
    assert.doesNotMatch(await page.locator('#modal-content').innerText(), /\d+%|能力等级/);
    const details = page.locator('[data-observation-review]');
    assert.equal(await details.count(), 4);
    assert.equal(await page.locator('[data-action*="save"],[data-action*="share"],[data-action*="draft"]').count(), 0);
    await photograph(page, name, 'report');
    for (let index = 0; index < vector.length; index++) {
      const review = details.nth(index);
      if (!await review.evaluate(node => node.open)) await activate(review.locator('summary'));
      assert.equal(await review.locator('[data-observation-correct]').getAttribute('data-observation-correct'), optionId(index + 1, key[index]));
      assert.equal(await review.locator('[data-observation-selected]').getAttribute('data-observation-selected'), optionId(index + 1, vector[index]));
    }

    await activate(action(page, 'restart-test'));
    await checkFocus();
    assert.equal(await page.locator('[aria-pressed="true"]').count(), 0);
    assert.equal(await page.locator('[data-quiz-current]').innerText(), '1');
    await choose(1, 'B');
    await page.reload();
    await intro();
    await activate(action(page, 'start-test'));
    assert.equal(await page.locator('[aria-pressed="true"]').count(), 0);
    await activate(action(page, 'close-modal'));
    await activate(dialog.getByRole('button', { name: '确定退出' }));
    await page.waitForURL(site.origin + directory + '#' + cardId);
    await page.waitForFunction(id => document.activeElement?.id === id, cardId);
    await activate(card);
    await intro();
    assert.equal(await page.locator('[data-observation-review]').count(), 0);
    assert.deepEqual(await page.evaluate(() => ({ local: Object.entries(localStorage), session: Object.entries(sessionStorage) })),
      { local: [sentinel], session: [] });
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(storageOperations, [['local', 'setItem', ...sentinel]]);
    assert.deepEqual(errors, []);
    assert.ok(requests.some(([, url]) => url.pathname === contentPath));
    assert.ok(requests.some(([, url]) => url.pathname === coverPath));
    assert.ok(requests.every(([method, url]) => method === 'GET' && url.origin === site.origin && !url.pathname.startsWith('/api/')));
    console.log(JSON.stringify({ engine: engine.name(), version: browser.version(), name, viewport, vector, expected,
      changedPositions: key, sameOriginGet: requests.length, answerStorageWrites: 0, resumed: false, result: 'pass' }));
  } finally {
    await context.close();
  }

}

const temp = await mkdtemp(join(tmpdir(), 'mindquiz-observation-'));
let site;
let browser;
try {
  if (evidence) await mkdir(evidence, { recursive: true });
  const artifact = process.env.MQ_OBSERVATION_ARTIFACT ?? join(temp, 'current');
  if (!process.env.MQ_OBSERVATION_ARTIFACT) await buildInternalCandidate(artifact, { profile });
  site = await startInternalCandidate(artifact, { profile });
  assert.equal((await fetch(site.origin + route, { method: 'POST' })).status, 405);
  assert.equal((await fetch(site.origin + '/candidate/research/nonexistent-observation/')).status, 404);
  assert.equal((await fetch(site.origin + contentPath)).status, 200);
  browser = await engine.launch({ executablePath, headless: true, args: engine === chromium ? ['--no-sandbox'] : [] });
  await journey(browser, site, { name: 'keyboard', viewport: { width: 1280, height: 900 }, touch: false, vector: 'BCAD', expected: 4 });
  await journey(browser, site, { name: 'touch', viewport: { width: 320, height: 600 }, touch: true, vector: 'BAAB', expected: 2 });
} finally {
  if (browser) await browser.close();
  if (site) await site.close();
  await rm(temp, { recursive: true, force: true });
}
