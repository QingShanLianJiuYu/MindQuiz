import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium } = requireBrowser('playwright');
const evidence = process.env.MQ_PAIR_PLAN_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });

const route = '/candidate/research/pair-planning/';
const protectedFiles = ['/css/product-pair-plan.css', '/js/productPairPlan.js', '/js/productPairPlanContent.js',
  '/js/productPairPlanView.js', '/js/productPairPlanController.js'];
const ordinary = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
const first = ['DPA-01-edges', 'DPA-02-shared', 'DPA-03-inspect', 'DPA-04-keep'];
const second = ['DPA-01-fan', 'DPA-02-turns', 'DPA-03-park', 'DPA-04-pack'];
const shared = '要不要各找两块直边的拼图，再一起看看能从哪段边开始？';
const neutral = '看着手边的拼图，各提一个随时能换的小步骤。你们愿意先一起试哪一个？';
const cases = [
  { name: 'desktop', width: 1440, height: 900, keyboard: true, mode: 'same' },
  { name: 'tablet', width: 768, height: 1024, mode: 'different' },
  { name: 'phone', width: 390, height: 844, mode: 'withhold' },
  { name: 'narrow', width: 320, height: 780, mode: 'neutral-permission' },
  { name: 'short', width: 320, height: 600, mode: 'same' },
];

const root = page => page.locator('main[data-pair-research]');
const controls = (page, action) => root(page).locator(`[data-action="pair-${action}"]`);
const control = (page, action) => controls(page, action).first();
const input = (page, value) => root(page).locator(`input[data-option-id="${value}"]`);
const prompt = page => root(page).locator('[data-pair-prompt]');

function passed(check, payload) {
  console.log(JSON.stringify({ check, result: 'pass', ...payload }));
}

async function picture(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, `${name}.png`), animations: 'disabled' });
}

async function phase(page, value) {
  await page.locator(`main[data-pair-research][data-pair-stage="${value}"]`).waitFor();
  if (value !== 'shared') assert.equal(await prompt(page).count(), 0);
  if (value !== 'answer') assert.equal(await root(page).locator('input[type="radio"]').count(), 0);
  if (value !== 'offer') assert.equal(await controls(page, 'lock').count(), 0);
  const [width, scroll] = await page.evaluate(() => [document.documentElement.clientWidth, document.documentElement.scrollWidth]);
  assert.ok(scroll <= width + 1, `layout ${scroll} across ${width}`);
}

async function activate(page, node, keyboard, key = 'Enter') {
  if (!keyboard) return node.tap();
  for (let n = 0; n < 24; n++) {
    if (await node.evaluate(el => el === document.activeElement)) {
      assert.ok(await node.evaluate(el => el.matches(':focus-visible')));
      await page.keyboard.press(key);
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('keyboard cannot reach ' + await node.getAttribute('data-action'));
}

async function samePointTwice(page, node) {
  await node.scrollIntoViewIfNeeded();
  const bounds = await node.boundingBox();
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  return { x, y };
}

async function fillSeat(page, { keyboard, answers, offer, name, firstSeat, rapid, rapidConsent }) {
  await phase(page, 'handoff');
  const continueButton = control(page, 'take-device');
  if (rapid) await samePointTwice(page, continueButton);
  else await activate(page, continueButton, keyboard);
  await phase(page, 'consent');
  let consentPoint;
  if (rapidConsent) consentPoint = await samePointTwice(page, control(page, 'consent'));
  else await activate(page, control(page, 'consent'), keyboard);
  await phase(page, 'answer');
  assert.equal(await root(page).locator('input:checked').count(), 0);
  assert.equal(await control(page, 'prepare-offer').isDisabled(), true);
  if (consentPoint) {
    const answerAtPoint = await page.evaluate(({ x, y }) =>
      document.elementFromPoint(x, y)?.closest('.mq-pair-option')?.querySelector('input')?.dataset.optionId,
    consentPoint);
    assert.ok(answerAtPoint, 'the tablet repeat must hit a newly visible option');
    await page.waitForTimeout(400);
    await page.touchscreen.tap(consentPoint.x, consentPoint.y);
    assert.equal(await input(page, answerAtPoint).isChecked(), true);
  }
  for (const choice of answers) {
    const radio = input(page, choice);
    await activate(page, keyboard ? radio : radio.locator('..'), keyboard, 'Space');
    assert.equal(await radio.isChecked(), true);
  }
  await activate(page, control(page, 'prepare-offer'), keyboard);
  await phase(page, 'offer');
  const scoped = controls(page, 'lock');
  const offered = (await scoped.evaluateAll(nodes => nodes.map(node => node.dataset.optionId).filter(Boolean))).toSorted();
  assert.deepEqual(offered, answers.filter(value => !value.endsWith('-defer')).toSorted());
  if (firstSeat) await picture(page, `${name}-individual-offer`);
  const lock = root(page).locator(offer
    ? `[data-action="pair-lock"][data-option-id="${offer}"]`
    : '[data-action="pair-lock"]:not([data-option-id])');
  await activate(page, lock, keyboard);
  await phase(page, 'handoff');
  assert.equal(await root(page).locator('[data-option-id]').count(), 0);
  if (firstSeat) await picture(page, `${name}-handoff`);
}

async function storage(page) {
  return page.evaluate(async () => ({ local: Object.entries(localStorage), session: Object.entries(sessionStorage),
    cache: await caches.keys(), index: (await indexedDB.databases()).map(db => db.name) }));
}

async function runPair(browser, site, profile) {
  const { name, width, height, keyboard, mode } = profile;
  const context = await browser.newContext({ viewport: { width, height }, isMobile: !keyboard, hasTouch: !keyboard, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto(site.url);
    await page.evaluate(() => {
      localStorage.setItem('mq-pair-existing', 'synthetic');
      sessionStorage.setItem('mq-pair-existing', 'prior tab');
    });
    const prior = await storage(page);
    const cookies = await context.cookies();
    const writes = [];
    const calls = [];
    const errors = [];
    await context.exposeBinding('observePairWrite', (_source, name) => writes.push(name));
    await context.addInitScript(() => {
      for (const method of ['clear', 'setItem', 'removeItem']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (...args) {
          void globalThis.observePairWrite(method);
          return Reflect.apply(original, this, args);
        };
      }
    });
    await context.route('**/*', request => {
      if (new URL(request.request().url()).origin === site.origin) return request.continue();
      errors.push('off origin request');
      return request.abort();
    });
    page.on('request', req => {
      const url = new URL(req.url());
      calls.push([url.pathname, req.method(), url.search, req.postData()]);
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('download', () => errors.push('unexpected export'));
    assert.equal((await page.goto(site.origin + route))?.status(), 200);
    await phase(page, 'intro');
    await picture(page, `${name}-intro`);
    await activate(page, control(page, 'begin'), keyboard);
    await fillSeat(page, { keyboard, answers: first, offer: first[0], name, firstSeat: true,
      rapid: name === 'short', rapidConsent: name === 'tablet' });
    const bChoices = mode === 'different' ? second : keyboard ? first : [first[0], ...second.slice(1)];
    await fillSeat(page, { keyboard, answers: bChoices, offer: mode === 'withhold' ? null : bChoices[0], name });
    await activate(page, control(page, 'take-device'), keyboard);
    await phase(page, 'confirm');
    assert.equal(await root(page).locator('[data-option-id]').count(), 0);
    assert.match(await root(page).locator('.mq-pair-confirm .mq-lead').innerText(),
      /两位都同意后才会打开共同页.*两位提出同一办法且都允许显示.*任何一位结束练习都会清除/);
    const approve = control(page, 'ack-theme');
    if (name === 'short') await samePointTwice(page, approve);
    else await activate(page, approve, keyboard);
    await phase(page, 'handoff');
    assert.equal(await root(page).locator('[data-option-id]').count(), 0);
    await activate(page, control(page, 'take-device'), keyboard);
    await phase(page, 'confirm');
    await activate(page, control(page, mode === 'neutral-permission' ? 'ack-neutral' : 'ack-theme'), keyboard);
    await phase(page, 'shared');
    assert.equal(await prompt(page).count(), 1);
    assert.equal(await prompt(page).innerText(), mode === 'same' ? shared : neutral);
    assert.ok(await root(page).getByText('你们可以各说一步愿意试的做法。任何一位都可以退出并清除这次提示。', { exact: true }).isVisible());
    assert.equal(await root(page).locator('[data-option-id],input,textarea,[data-action*="share"],[data-action*="save"]').count(), 0);
    assert.doesNotMatch(await root(page).innerText(), /\d+\s*%|匹配分|对方选择了/);
    await picture(page, `${name}-shared`);
    if (name === 'tablet') {
      await page.goBack();
      await page.waitForURL(site.url);
      await page.goForward();
      await phase(page, 'intro');
    } else {
      await activate(page, control(page, 'exit'), keyboard);
      await phase(page, 'ended');
      await activate(page, control(page, 'home'), keyboard);
      await page.waitForURL(site.url);
      await page.goBack();
      await phase(page, 'intro');
    }
    assert.deepEqual(await storage(page), prior);
    assert.deepEqual(await context.cookies(), cookies);
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    assert.ok(calls.every(([path, method, query, body]) => !path.startsWith('/api/') && method === 'GET' && !query && body === null));
    passed('complete independently confirmed pair activity', { viewport: [width, height], input: keyboard ? 'keyboard' : 'touch',
      independentAnswers: 8, confirmations: 2, prompt: mode === 'same' ? 'common' : 'neutral', scenario: mode,
      sameOriginGets: calls.length, apiRequests: 0, storageWrites: writes.length });
  } finally {
    await context.close();
  }
}

async function expiryAndWithdrawal(browser, site) {
  const page = await browser.newPage({ viewport: { width: 320, height: 600 }, isMobile: true, hasTouch: true });
  try {
    await page.clock.install();
    await page.goto(site.origin + route);
    await control(page, 'begin').tap();
    await control(page, 'take-device').tap();
    await control(page, 'consent').tap();
    await input(page, first[0]).locator('..').tap();
    await page.clock.fastForward(300001);
    await phase(page, 'ended');
    const expired = await root(page).innerText();
    await picture(page, 'short-idle-cleanup');
    await control(page, 'restart').tap();
    await phase(page, 'handoff');
    await fillSeat(page, { answers: first, offer: first[0], name: 'withdrawal' });
    await control(page, 'take-device').tap();
    await phase(page, 'consent');
    await control(page, 'withdraw').tap();
    await phase(page, 'ended');
    assert.equal(await root(page).innerText(), expired);
    assert.equal(await root(page).locator('[data-option-id]').count(), 0);
    await page.reload();
    await phase(page, 'intro');
    await control(page, 'begin').tap();
    await fillSeat(page, { answers: first, offer: first[0], name: 'veto-first' });
    await fillSeat(page, { answers: first, offer: first[0], name: 'veto-second' });
    await control(page, 'take-device').tap();
    await phase(page, 'confirm');
    await control(page, 'ack-theme').tap();
    await phase(page, 'handoff');
    await control(page, 'take-device').tap();
    await phase(page, 'confirm');
    assert.equal(await root(page).locator('[data-option-id]').count(), 0);
    await picture(page, 'short-second-reveal-confirmation');
    await control(page, 'withdraw').tap();
    await phase(page, 'ended');
    assert.equal(await root(page).innerText(), expired);
    assert.equal(await root(page).locator('[data-option-id]').count(), 0);
    await picture(page, 'short-second-reveal-withdrawal');
    await control(page, 'restart').tap();
    await phase(page, 'handoff');
    await control(page, 'take-device').tap();
    await phase(page, 'consent');
    await control(page, 'consent').tap();
    await phase(page, 'answer');
    assert.equal(await root(page).locator('input:checked').count(), 0);
    passed('idle expiry and withdrawal erase the same private view', {
      simulatedIdleMs: 300001, sameEndedCopy: true, secondRevealVeto: true, restartedAnswers: 0,
    });
  } finally {
    await page.close();
  }
}

async function isolation(browser, disabled, enabled) {
  const page = await browser.newPage();
  try {
    for (const [site, expected] of [[disabled, 404], [enabled, 200]]) {
      for (const path of [route, ...protectedFiles]) assert.equal((await fetch(site.origin + path)).status, expected);
      await page.goto(site.url);
      const cards = page.locator('#test-cards-grid [data-test-id]');
      await cards.nth(4).waitFor();
      assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => node.dataset.testId)), ordinary);
      assert.equal(await page.locator('a[href*="/candidate/research/"]').count(), 0);
    }
    passed('pair activity remains separately gated from the five-item directory', { defaultItems: ordinary.length, protectedResources: protectedFiles.length });
  } finally {
    await page.close();
  }
}

const disabled = await startProductCandidate();
let enabled;
let browser;
try {
  enabled = await startProductCandidate({ enablePairPlan: true });
  browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
  await isolation(browser, disabled, enabled);
  for (const profile of cases) await runPair(browser, enabled, profile);
  await expiryAndWithdrawal(browser, enabled);
} finally {
  await browser?.close();
  await enabled?.close();
  await disabled.close();
}
