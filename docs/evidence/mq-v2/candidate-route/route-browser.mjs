import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const kind = process.argv[2];
const root = resolve(process.argv[3]);
const isolated = kind === 'isolated';
const usesRoutesLeaf = isolated || kind === 'proposal';
assert.ok(['baseline', 'auth-only', 'proposal', 'isolated'].includes(kind));
const filename = isolated ? 'serve.mjs' : 'scripts/serve-product-candidate.mjs';
const { startProductCandidate } = await import(pathToFileURL(join(root, filename)));
const { chromium } = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
const features = [
  ['big-five', 'enableResearch', 'researchUrl', 'big-five-v1'],
  ['career-interests', 'enableCareer', 'careerUrl', 'career-interests-v1'],
  ['logic-challenge', 'enableLogic', 'logicUrl', 'logic-challenge-v1'],
  ['sequence-memory', 'enableMemory', 'memoryUrl', 'sequence-memory-v1', '[data-memory-heading]'],
  ['pair-planning', 'enablePairPlan', 'pairPlanUrl', 'pair-planning-v1', '[data-pair-heading]'],
  ['decision-checklist', 'enableDecisionChecklist', 'decisionChecklistUrl', 'decision-checklist-v1', '[data-decision-heading]'],
];
const modal = page => page.locator('#test-modal');
const control = (page, action) => modal(page).locator(`[data-action="${action}"]`).first();
const heading = page => modal(page).locator('[data-quiz-heading]');
const missingSlug = 'nonexistent-fixture-2030';
const absentPath = '/candidate/tests/' + missingSlug;
const start = page => control(page, 'start-test');
const checked = (page, label) => modal(page).locator(`[data-action="select-option"][aria-pressed="${label}"]`);
const question = page => modal(page).locator('[data-quiz-current]');
const json = value => console.log(JSON.stringify({ kind, ...value }));
const status = async (origin, path, method = 'GET') => (await fetch(origin + path, { method, redirect: 'manual' })).status;

async function observe(site, viewport, callback) {
  const touch = viewport.width < 400;
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  const traffic = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => traffic.push({ url: request.url(), type: request.resourceType(), method: request.method() }));
  await page.addInitScript(() => {
    window.qaStorage = [];
    for (const method of ['setItem', 'removeItem', 'clear']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (...args) {
        window.qaStorage.push([this === localStorage ? 'local' : 'session', method, args[0] ?? null]);
        return original.apply(this, args);
      };
    }
  });
  try {
    const result = await callback(page, target => touch ? target.tap() : target.click());
    assert.deepEqual(errors, []);
    const disallowed = traffic.filter(({ url, type, method }) => {
      const parsed = new URL(url);
      return parsed.origin !== site.origin || parsed.search || parsed.pathname.startsWith('/api/') ||
        method !== 'GET' || ['xhr', 'fetch', 'websocket', 'eventsource'].includes(type);
    });
    assert.deepEqual(disallowed, []);
    return { ...result, requestCount: traffic.length,
      routeModuleRequests: traffic.filter(({ url }) => new URL(url).pathname === '/js/productRoutes.js').length,
      rejectedBrowserTraffic: disallowed.length };
  } finally {
    await context.close();
  }
}

async function state(page) {
  await question(page).waitFor();
  return { question: Number(await question(page).innerText()), selected: await checked(page, true).count() };
}

async function routeExercise(site, viewport) {
  const actual = await observe(site, viewport, async (page, activate) => {
    const direct = site.origin + '/candidate/tests/spirit-animal';
    assert.equal((await page.goto(direct))?.status(), 200);
    await start(page).waitFor();
    assert.ok((await heading(page).innerText()).length > 0);
    const close = control(page, 'close-modal');
    await activate(close);
    await page.waitForURL(site.url);
    await modal(page).waitFor({ state: 'hidden' });
    assert.deepEqual(await page.evaluate(() => window.qaStorage), []);

    // A new document at the catalog makes a clean native same-document history pair.
    await page.goto(site.url);
    const card = page.locator('.test-card[data-test-id="spirit-animal"]');
    await card.waitFor();
    const documentId = await page.evaluate(() => (window.qaRouteDocument = 'catalog-document'));
    const historyLength = await page.evaluate(() => history.length);
    await activate(card);
    await page.waitForURL(direct);
    assert.equal(await page.evaluate(() => history.length), historyLength + 1);
    await activate(start(page));
    await activate(control(page, 'select-option'));
    assert.deepEqual(await state(page), { question: 1, selected: 1 });
    await page.goBack();
    await page.waitForURL(site.url);
    await modal(page).waitFor({ state: 'hidden' });
    assert.equal(await modal(page).locator('.option-btn').count(), 0);
    assert.equal(await page.evaluate(() => window.qaRouteDocument), documentId);
    await page.goForward();
    await page.waitForURL(direct);
    await activate(start(page));
    assert.deepEqual(await state(page), { question: 1, selected: 0 });
    const beforeReplace = await page.evaluate(() => history.length);
    await page.keyboard.press('Escape');
    await activate(page.getByRole('alertdialog').locator('[data-confirm="exit"]'));
    await modal(page).waitFor({ state: 'hidden' });
    await page.waitForURL(site.url);
    assert.equal(await page.evaluate(() => history.length), beforeReplace);

    // Model an unknown slug already present in same-origin history; servers are checked separately.
    await page.evaluate(path => {
      history.pushState(null, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, absentPath);
    assert.match(await heading(page).innerText(), /没有找到/);
    await activate(close);
    await modal(page).waitFor({ state: 'hidden' });
    await page.waitForURL(site.url);
    const local = await page.evaluate(() => ({ events: window.qaStorage, keys: Object.keys(localStorage) }));
    assert.deepEqual(local, { events: Array.from({ length: 2 }, () => ['local', 'removeItem', 'mindquiz.p02-r01.draft.spirit-animal']), keys: [] });
    const unknown = (await page.goto(site.origin + absentPath))?.status();
    assert.equal(unknown, isolated ? 404 : 200);
    if (!isolated) assert.match(await heading(page).innerText(), /没有找到/);
    return { case: 'catalog, direct intro, native Back/Forward, missing slug', viewport, directUnknown: unknown,
      sameDocumentNativeHistory: true, replacementDoesNotPush: true, resumedWithAnswers: 0,
      automaticStorageWrites: 0, oldDraftKeyCleanupCalls: local.events.length };
  });
  assert.equal(actual.routeModuleRequests > 0, usesRoutesLeaf);
  json(actual);
}

async function researchExercise(site, name, url, marker, detached) {
  const viewport = { width: 1280, height: 800 };
  const actual = await observe(site, viewport, async (page, activate) => {
    await page.goto(site.url);
    assert.equal((await page.goto(url))?.status(), 200);
    assert.equal(await page.locator('meta[name="mindquiz-product-research"]').getAttribute('content'), marker);
    if (detached) {
      await page.locator(detached).waitFor();
      assert.deepEqual(await page.evaluate(() => window.qaStorage), []);
      return { case: 'detached direct research', feature: name, writes: 0 };
    }
    await activate(start(page));
    await activate(control(page, 'select-option'));
    assert.deepEqual(await state(page), { question: 1, selected: 1 });
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    await modal(page).waitFor({ state: 'hidden' });
    assert.equal(await modal(page).locator('.option-btn').count(), 0);
    assert.equal(page.url(), url);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false })));
    assert.equal(await modal(page).isVisible(), false);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await activate(start(page));
    assert.deepEqual(await state(page), { question: 1, selected: 0 });
    await activate(control(page, 'select-option'));
    assert.deepEqual(await page.evaluate(() => window.qaStorage), []);
    await page.goBack();
    await page.waitForURL(site.url);
    await modal(page).waitFor({ state: 'hidden' });
    await page.goForward();
    await page.waitForURL(url);
    await activate(start(page));
    assert.deepEqual(await state(page), { question: 1, selected: 0 });
    assert.deepEqual(await page.evaluate(() => window.qaStorage), []);
    return { case: 'shared direct research, page transition and native Back/Forward', feature: name, writes: 0,
      restoredAnswers: 0, trustedBackForwardClearedAnswers: true };
  });
  if (detached) {
    assert.equal(actual.routeModuleRequests, kind === 'proposal' ? 1 : 0, 'detached research uses no additional route leaf');
  } else {
    assert.equal(actual.routeModuleRequests > 0, usesRoutesLeaf);
  }
  json(actual);
}

try {
  const standard = await startProductCandidate();
  try {
    assert.equal(await status(standard.origin, '/'), 302);
    const disabled = [];
    for (const [name] of features) {
      const path = '/candidate/research/' + name + '/';
      const actual = [await status(standard.origin, path), await status(standard.origin, path, 'HEAD')];
      assert.deepEqual(actual, [404, 404]);
      disabled.push([name, actual]);
    }
    assert.equal(await status(standard.origin, '/js/productRoutes.js'), usesRoutesLeaf ? 200 : 404);
    assert.equal(await status(standard.origin, absentPath, 'HEAD'), isolated ? 404 : 200);
    json({ case: 'default HTTP research routes disabled', disabled });
    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) await routeExercise(standard, viewport);
  } finally {
    await standard.close();
  }

  if (!isolated) {
    for (const [active, flag, property, marker, detached] of features) {
      const site = await startProductCandidate({ [flag]: true });
      try {
        const matrix = [];
        for (const [name] of features) {
          const response = await status(site.origin, '/candidate/research/' + name + '/');
          assert.equal(response, name === active ? 200 : 404);
          matrix.push([name, response]);
        }
        json({ case: 'exclusive HTTP research flag', feature: active, matrix });
        await researchExercise(site, active, site[property], marker, detached);
      } finally {
        await site.close();
      }
    }
  }
} finally {
  await browser.close();
}
