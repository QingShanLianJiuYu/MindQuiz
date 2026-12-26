import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { buildCandidate } from '../../scripts/build-candidate.mjs';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';
import { observeArtifactTraffic, runStandaloneCandidateJourneys, runStandaloneShareOriginChecks } from './product-browser.mjs';

const ids = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
const candidatePath = '/candidate/';
const criticalStylesheet = '/css/product-candidate.css';
const missingDetail = '/candidate/tests/not-an-open-test';
const detailPath = id => candidatePath + 'tests/' + id;
const modal = page => page.locator('#modal-content');
const controls = (page, action) => modal(page).locator(`[data-action="${action}"]`);
const heading = page => modal(page).locator('[data-quiz-heading]');
const cards = page => page.locator('.mq-test[data-test-id]');
const retryControl = page => page.getByRole('link', { name: /刷新页面|重新加载|重试/ }).or(
  page.getByRole('button', { name: /刷新页面|重新加载|重试/ }),
);

assert.equal(process.argv.length, 3, 'Usage: node tests/ci/product-release-browser.mjs <generated candidate artifact>');
const artifact = resolve(process.argv[2]);
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium } = requireBrowser('playwright');
const evidenceDir = process.env.MQ_CANDIDATE_EVIDENCE_DIR ? resolve(process.env.MQ_CANDIDATE_EVIDENCE_DIR) : null;
if (evidenceDir) await mkdir(evidenceDir, { recursive: true });

function record(check, actual) {
  console.log(JSON.stringify({ check, result: 'pass', ...actual }));
}

async function capture(page, name) {
  if (evidenceDir) await page.screenshot({ path: join(evidenceDir, name + '.png'), animations: 'disabled' });
}

async function capturePendingPaint(page, bounds) {
  // Capture the actual pending paint without waiting for the held stylesheet's font readiness.
  const tools = await page.context().newCDPSession(page);
  let timer;
  try {
    const captureDeadline = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('No first-screen raster while critical styles are pending')), 4000);
    });
    const { data } = await Promise.race([tools.send('Page.captureScreenshot', { format: 'png' }), captureDeadline]);
    if (evidenceDir) {
      await writeFile(join(evidenceDir, 'release-critical-style-pending-320.png'), Buffer.from(data, 'base64'));
    }
    const tones = await page.evaluate(async ({ encoded, rect }) => {
      const picture = new Image();
      picture.src = 'data:image/png;base64,' + encoded;
      await picture.decode();
      const canvas = document.createElement('canvas');
      canvas.width = picture.width;
      canvas.height = picture.height;
      const graphics = canvas.getContext('2d');
      graphics.drawImage(picture, 0, 0);
      const scale = picture.width / innerWidth;
      const { data: pixels } = graphics.getImageData(
        Math.floor(rect.x * scale), Math.floor(rect.y * scale),
        Math.floor(rect.width * scale), Math.floor(rect.height * scale),
      );
      let darkest = 255;
      let lightest = 0;
      for (let index = 0; index < pixels.length; index += 4) {
        const tone = (pixels[index] + pixels[index + 1] + pixels[index + 2]) / 3;
        darkest = Math.min(darkest, tone);
        lightest = Math.max(lightest, tone);
      }
      return { darkest, lightest };
    }, { encoded: data, rect: bounds });
    assert.ok(tones.lightest - tones.darkest >= 45, 'pending retry text must actually paint on screen');
    return tones;
  } finally {
    clearTimeout(timer);
    await tools.detach();
  }
}

async function assertCatalog(page) {
  await cards(page).nth(4).waitFor();
  assert.deepEqual(await cards(page).evaluateAll(nodes => nodes.map(node => node.dataset.testId)), ids);
}

async function assertFocused(locator) {
  assert.ok(await locator.evaluate(node => node === document.activeElement));
}

async function firstScreen(locator) {
  const bounds = await locator.boundingBox();
  assert.ok(bounds && bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= 321 &&
    bounds.y + bounds.height <= 601, 'recovery remains within the 320×600 first viewport');
  return bounds;
}

async function assertNoOldScreen(page) {
  assert.equal(await page.locator('#start-random-test, #auth-modal, #points-badge-slot, .paywall-modal').count(), 0);
  assert.equal(await cards(page).count(), 0, 'candidate controls have not mounted while startup is incomplete');
  assert.equal(await controls(page, 'start-test').count(), 0);
}

async function artifactEndpoints(site) {
  const sharedPaths = ['/', candidatePath, ...ids.flatMap(id => [detailPath(id), detailPath(id) + '/'])];
  const found = {};
  for (const path of sharedPaths) {
    const response = await fetch(site.origin + path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), /text\/html/, path);
    assert.match(response.headers.get('x-robots-tag'), /noindex/, path);
    assert.match(response.headers.get('content-security-policy'), /connect-src 'none'/, path);
    const document = await response.text();
    assert.match(document, /MindQuiz/, path);
    assert.doesNotMatch(document, /cdn\.tailwindcss|cdnjs|localhost:3001|吉卜力|宫崎骏|ghibli-character|recharge\.html/, path);
    found[path] = document;
  }
  const excluded = [
    '/js/data.js', '/js/main.js', '/js/auth.js', '/js/api.js', '/js/paywall.js',
    '/js/userCenter.js', '/admin.html', '/recharge.html', '/api/health', '/api/user/me',
    missingDetail, '/candidate/tests/ghibli-character',
    '/candidate/research/big-five/', '/candidate/research/logic-challenge/', '/candidate/research/pair-planning/',
    '/js/productBigFive.js', '/js/productLogic.js', '/js/productPairPlanController.js',
  ];
  for (const path of excluded) {
    assert.equal((await fetch(site.origin + path, { redirect: 'manual' })).status, 404, path);
  }
  const markup = found[candidatePath];
  const entry = markup.match(/<script\b(?=[^>]*\btype=["']module["'])[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
  assert.ok(entry, 'artifact HTML provides a static module entry');
  const modulePath = new URL(entry, site.url).pathname;
  assert.equal((await fetch(site.origin + modulePath)).status, 200);
  assert.equal((await fetch(site.origin + criticalStylesheet)).status, 200);
  record('standalone static HTTP bounds', { documents: sharedPaths.length, excluded404: excluded.length, modulePath });
  return modulePath;
}

async function withNarrowPage(browser, site, work, { expectedMissing = [] } = {}) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 600 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    acceptDownloads: true,
  });
  try {
    const verifyTraffic = observeArtifactTraffic(context, site, { expectedMissing });
    await context.route('**/*', route => new URL(route.request().url()).origin === site.origin
      ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const details = await work(page);
    assert.deepEqual(errors, []);
    assert.deepEqual(await page.evaluate(() => Object.keys(sessionStorage)), []);
    return { ...details, ...await verifyTraffic(), viewport: [320, 600] };
  } finally {
    await context.close();
  }
}

async function checkCriticalDelay(page, site) {
  const intro = detailPath('ei-person');
  let pendingPaint;
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  await page.route(site.origin + criticalStylesheet, async route => {
    await pending;
    await route.continue();
  });
  try {
    await Promise.all([
      page.waitForRequest(site.origin + criticalStylesheet),
      page.goto(site.origin + intro, { waitUntil: 'commit' }),
    ]);
    const retry = retryControl(page);
    await retry.waitFor();
    const bounds = await firstScreen(retry);
    const brand = page.getByRole('heading', { name: 'MindQuiz 心测' });
    assert.ok(await brand.evaluate(node => node.scrollWidth <= node.clientWidth + 1 &&
      node.getBoundingClientRect().height <= Number.parseFloat(getComputedStyle(node).lineHeight) + 1),
    'the complete brand fits on one line while the layout stylesheet loads');
    await assertNoOldScreen(page);
    pendingPaint = await capturePendingPaint(page, bounds);
  } finally {
    finish();
  }
  await controls(page, 'start-test').waitFor();
  assert.match(await heading(page).innerText(), /恢复精力/);
  await assertFocused(heading(page));
  return { path: intro, readableStaticRetry: true, paintedRetryTones: pendingPaint, introAppearedAfterLayout: true };
}

async function checkInitialFailure(page, site, resource, gesture) {
  const target = site.origin + resource;
  let unavailable = true;
  const responses = [];
  let documents = 0;
  page.on('response', response => { if (response.url() === target) responses.push(response.status()); });
  page.on('request', request => {
    if (request.isNavigationRequest() && new URL(request.url()).pathname === candidatePath) documents++;
  });
  await page.route(target, route => unavailable
    ? route.fulfill({ status: 503, contentType: 'text/plain', body: 'Temporary release-browser fixture' })
    : route.continue());

  const failed = page.waitForResponse(response => response.url() === target && response.status() === 503);
  await page.goto(site.url);
  await failed;
  const retry = retryControl(page);
  await retry.waitFor();
  await firstScreen(retry);
  await assertNoOldScreen(page);
  await capture(page, gesture === 'touch' ? 'release-entry-503-320' : 'release-style-503-320');
  unavailable = false;
  const recovered = page.waitForResponse(response => response.url() === target && response.status() === 200);
  if (gesture === 'touch') {
    await retry.tap();
  } else {
    for (let attempts = 0; attempts < 6; attempts++) {
      if (await retry.evaluate(node => document.activeElement === node)) break;
      await page.keyboard.press('Tab');
    }
    await assertFocused(retry);
    await page.keyboard.press('Enter');
  }
  await recovered;
  await assertCatalog(page);
  assert.ok(responses.includes(503) && responses.at(-1) === 200);
  assert.equal(documents, 2, 'retry made a new same-path document request');
  return { resource, gesture, responses, documents, recoveredDirectory: true };
}

async function checkNavigation(page, site) {
  const test = ids[1];
  await page.goto(site.url);
  await assertCatalog(page);
  const hero = page.getByRole('region', { name: '慢一点，认识自己。', exact: true });
  assert.equal(await hero.getByRole('heading', { level: 1 }).count(), 1,
    'the catalog hero is a landmark named by its primary heading');
  await page.keyboard.press('Tab');
  await assertFocused(page.getByRole('link', { name: '跳到测试', exact: true }));
  await page.locator(`.mq-test[data-test-id="${test}"]`).tap();
  await controls(page, 'start-test').waitFor();
  assert.equal(new URL(page.url()).pathname, detailPath(test));
  await assertFocused(heading(page));
  await page.goBack();
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  assert.equal(new URL(page.url()).pathname, candidatePath);
  await page.goForward();
  await controls(page, 'start-test').waitFor();
  assert.equal(new URL(page.url()).pathname, detailPath(test));
  await assertFocused(heading(page));
  await controls(page, 'start-test').tap();
  await modal(page).locator('[data-option-id="C-01-A"]').tap();
  await controls(page, 'next-question').tap();
  await page.reload();
  await controls(page, 'start-test').waitFor();
  assert.equal(await controls(page, 'resume-test').count(), 0, 'refresh does not turn an unconsented answer into a draft');
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), []);
  await page.goto(site.origin + detailPath(test) + '/');
  await controls(page, 'start-test').waitFor();
  assert.match(await heading(page).innerText(), /沟通风格/);
  const close = controls(page, 'close-modal').first();
  for (let tabs = 0; tabs < 6 && !await close.evaluate(node => node === document.activeElement); tabs++) {
    await page.keyboard.press('Tab');
  }
  await assertFocused(close);
  await page.keyboard.press('Enter');
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  const directoryHeading = page.locator('#tests-section h2');
  await assertFocused(directoryHeading);
  assert.ok(await directoryHeading.evaluate(node => node.getBoundingClientRect().bottom <= innerHeight));
  await capture(page, 'release-direct-detail-return-focus-320');
  const missing = await page.goto(site.origin + missingDetail);
  assert.equal(missing.status(), 404);
  assert.equal(await cards(page).count(), 0);
  return { namedHeroLandmark: true, skipLinkFirst: true, canonicalPath: detailPath(test),
    nativeHistory: ['back', 'forward', 'refresh'],
    trailingSlashDirect: true, directCloseFocus: 'catalog heading', unknownStatus: 404 };
}

async function checkInitialAnchors(page, site) {
  const sections = ['history-section', 'candidate-privacy'];
  for (const id of sections) {
    const section = page.locator(`#${id} h2`);
    const destination = site.url + '#' + id;
    await page.goto('about:blank');
    await page.goto(destination);
    await section.waitFor();
    await page.waitForFunction(sectionId => {
      const rect = document.querySelector(`#${sectionId} h2`)?.getBoundingClientRect();
      return rect && rect.top >= 0 && rect.bottom <= innerHeight;
    }, id);
    await capture(page, `release-initial-${id}-320`);
    await page.reload();
    await page.waitForFunction(sectionId => {
      const rect = document.querySelector(`#${sectionId} h2`)?.getBoundingClientRect();
      return rect && rect.top >= 0 && rect.bottom <= innerHeight;
    }, id);
  }
  return { sections, directLinksReachHeading: true, reloadRestoresHeading: true };
}

async function checkUnfinishedNavigation(page, site) {
  const id = 'communication-style';
  const draftKey = 'mindquiz.p02-r01.draft.' + id;
  for (const retain of [false, true]) {
    await page.goto(site.url);
    await page.locator(`.mq-test[data-test-id="${id}"]`).tap();
    assert.match(await modal(page).locator('.mq-save-hint').innerText(), /浏览器后退.*刷新.*未保存.*丢失/);
    await controls(page, 'start-test').tap();
    const draft = controls(page, 'candidate-draft');
    assert.equal(await draft.isChecked(), false);
    const guidance = await draft.getAttribute('aria-describedby');
    assert.equal(guidance, 'candidate-draft-hint');
    assert.match(await modal(page).locator('#' + guidance).innerText(), /保存成功.*继续.*取消.*清除/);
    if (retain) await draft.check();
    await modal(page).locator('[data-option-id="C-01-A"]').tap();
    await controls(page, 'next-question').tap();
    assert.match(await modal(page).locator('#candidate-question-hint').innerText(), /上一题.*浏览器后退.*退出/);
    await page.goBack();
    await page.locator('#test-modal').waitFor({ state: 'hidden' });
    const stored = await page.evaluate(key => localStorage.getItem(key), draftKey);
    assert.equal(Boolean(stored), retain);
    assert.equal(await page.locator('#history-container [data-action="candidate-history"]').count(), 0);
    await page.goForward();
    if (retain) {
      await controls(page, 'resume-test').tap();
      assert.equal(await modal(page).locator('[data-quiz-current]').innerText(), '2');
      assert.equal(await modal(page).locator('[data-quiz-answered]').innerText(), '1');
      await controls(page, 'candidate-draft').uncheck();
      await page.locator('[data-candidate-draft-status]').filter({ hasText: '已清除本机草稿' }).waitFor();
    } else {
      await controls(page, 'start-test').waitFor();
      assert.equal(await controls(page, 'resume-test').count(), 0);
    }
  }
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), []);
  return { uncheckedDraftDiscarded: true, optedInDraftRestored: true, incompleteAttemptCreatedNoHistory: true };
}

async function checkExitPromptHistory(page, site) {
  const id = 'communication-style';
  const draftKey = 'mindquiz.p02-r01.draft.' + id;
  const directory = site.url + '#tests-section';
  const prompt = page.getByRole('alertdialog', { name: '确定要退出吗？' });
  for (const retain of [false, true]) {
    await page.goto(directory);
    const card = page.locator(`.mq-test[data-test-id="${id}"]`);
    await card.focus();
    await page.keyboard.press('Enter');
    await controls(page, 'start-test').tap();
    if (retain) await controls(page, 'candidate-draft').check();
    await modal(page).locator('[data-option-id="C-01-A"]').tap();
    await controls(page, 'next-question').tap();
    await page.keyboard.press('Escape');
    await prompt.waitFor();
    await prompt.locator('[data-confirm="exit"]:enabled').waitFor();
    await assertFocused(prompt.getByRole('button', { name: '继续答题' }));
    assert.match(await prompt.innerText(), retain ? /已保存的本机进度/ : /本次答题未保存/);
    const previousDraft = await page.evaluate(key => localStorage.getItem(key), draftKey);
    assert.equal(Boolean(previousDraft), retain);
    await page.goBack();
    await page.locator('#test-modal').waitFor({ state: 'hidden' });
    assert.equal(page.url(), directory);
    assert.equal(await prompt.count(), 0, 'native Back dismisses the abandoned answer exit prompt');
    await assertFocused(card);
    await capture(page, `release-dismissed-exit-prompt-back-320-${retain ? 'draft' : 'no-draft'}`);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), draftKey), previousDraft);
    await page.goForward();
    const intro = controls(page, retain ? 'resume-test' : 'start-test');
    await intro.waitFor();
    assert.equal(await prompt.count(), 0, 'native Forward opens a fresh introduction without the old exit prompt');
    await assertFocused(heading(page));
    await intro.tap();
    assert.equal(await modal(page).locator('[data-quiz-current]').innerText(), retain ? '2' : '1');
    assert.equal(await modal(page).locator('[data-quiz-answered]').innerText(), retain ? '1' : '0');
    if (retain) {
      await controls(page, 'candidate-draft').uncheck();
      await page.locator('[data-candidate-draft-status]').filter({ hasText: '已清除本机草稿' }).waitFor();
    }
    await page.keyboard.press('Escape');
    await prompt.waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await prompt.count(), 0, 'normal Escape still cancels the active exit prompt');
    assert.equal(await modal(page).locator('[data-quiz-current]').innerText(), retain ? '2' : '1');
  }
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), []);
  return { backDismissesOldPrompt: true, originalCardFocused: true, forwardRestoresDraftPolicy: true };
}

async function checkCatalogHistory(page, site) {
  const test = ids[1];
  const previousDocument = site.origin + '/';
  await page.goto(previousDocument);
  await assertCatalog(page);
  await page.goto(site.url);
  await page.locator(`.mq-test[data-test-id="${test}"]`).tap();
  await controls(page, 'start-test').waitFor();
  assert.equal(page.url(), site.origin + detailPath(test));

  await page.reload();
  await controls(page, 'close-modal').first().tap();
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  assert.equal(page.url(), site.url);
  await assertFocused(page.locator('#tests-section h2'));
  await page.goBack();
  assert.equal(page.url(), previousDocument, 'one Back reaches the actual prior document');
  await page.goForward();
  await assertCatalog(page);
  assert.equal(page.url(), site.url);
  await page.goForward();
  await controls(page, 'start-test').waitFor();
  assert.equal(page.url(), site.origin + detailPath(test));

  await page.goBack();
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  await page.locator('.mq-site-nav a[href="#history-section"]').tap();
  const historyURL = site.url + '#history-section';
  await page.waitForURL(historyURL);
  await page.locator('.mq-site-nav a[href="#tests-section"]').tap();
  const directoryURL = site.url + '#tests-section';
  await page.waitForURL(directoryURL);
  await page.locator(`.mq-test[data-test-id="${test}"]`).tap();
  await controls(page, 'close-modal').first().tap();
  await page.waitForURL(directoryURL);
  await page.locator('#test-modal').waitFor({ state: 'hidden' });
  await page.goBack();
  assert.equal(page.url(), historyURL, 'native history preserves the previous section');
  return { explicitCloseAfterReload: true, firstBack: '/', secondForwardReopensDetail: true, catalogAnchorPreserved: true };
}

async function checkMalformedDraft(page, site) {
  const id = ids[0];
  const key = 'mindquiz.p02-r01.draft.' + id;
  await page.goto(site.url);
  await assertCatalog(page);
  // Positive resume and expiry are verified by the full suite. Here only damage to the persisted record is injected.
  const valid = {
    contentVersion: 'spirit-animal-p02-r01-content-v1',
    scoringVersion: 'p02-r01-weighted-highest-ties-v1',
    questionId: 'A-02',
    expiresAt: Date.now() + 3_600_000,
    choices: { 'A-01': 'A-01-A' },
  };
  const cases = [
    ['invalid JSON', '{truncated'],
    ['obsolete content', JSON.stringify({ ...valid, contentVersion: 'obsolete-v1' })],
    ['unknown option', JSON.stringify({ ...valid, choices: { 'A-01': 'A-01-NOT-AN-OPTION' } })],
  ];
  for (const [name, value] of cases) {
    await page.evaluate(([storageKey, raw]) => localStorage.setItem(storageKey, raw), [key, value]);
    await page.goto(site.origin + detailPath(id));
    await controls(page, 'start-test').waitFor();
    assert.equal(await controls(page, 'resume-test').count(), 0, name);
    await modal(page).getByText(/草稿已过期或与当前版本不符/).waitFor();
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), [], name);
  }
  return { id, rejectedCases: cases.map(([label]) => label), noHistoryOrDraftPersisted: true };
}

const site = await startCandidateArtifact({ root: artifact, port: 0 });
let browser;
try {
  const entry = await artifactEndpoints(site);
  browser = await chromium.launch({
    headless: true,
    ...(process.env.MQ_CHROMIUM_EXECUTABLE ? { executablePath: process.env.MQ_CHROMIUM_EXECUTABLE } : {}),
  });
  record('standalone narrow critical CSS delay', await withNarrowPage(browser, site, page => checkCriticalDelay(page, site)));
  record('standalone module failure and native touch recovery', await withNarrowPage(browser, site,
    page => checkInitialFailure(page, site, entry, 'touch')));
  record('standalone critical CSS failure and keyboard recovery', await withNarrowPage(browser, site,
    page => checkInitialFailure(page, site, criticalStylesheet, 'keyboard')));
  record('standalone native navigation and strict missing route', await withNarrowPage(browser, site,
    page => checkNavigation(page, site), { expectedMissing: [missingDetail] }));
  record('standalone initial links reach rendered sections', await withNarrowPage(browser, site,
    page => checkInitialAnchors(page, site)));
  record('standalone Back preserves the existing draft choice', await withNarrowPage(browser, site,
    page => checkUnfinishedNavigation(page, site)));
  record('standalone native Back dismisses an abandoned answer exit prompt', await withNarrowPage(browser, site,
    page => checkExitPromptHistory(page, site)));
  record('standalone explicit return preserves browser history', await withNarrowPage(browser, site,
    page => checkCatalogHistory(page, site)));
  record('standalone malformed and obsolete drafts', await withNarrowPage(browser, site,
    page => checkMalformedDraft(page, site)));
  await runStandaloneCandidateJourneys(browser, site);
  const configured = await mkdtemp(join(tmpdir(), 'mindquiz-share-origin-'));
  let configuredSite;
  try {
    const publicOrigin = 'https://mindquiz.example';
    const root = join(configured, 'artifact');
    await buildCandidate(root, { publicOrigin });
    configuredSite = await startCandidateArtifact({ root, publicOrigin });
    await runStandaloneShareOriginChecks(browser, site, configuredSite, publicOrigin);
  } finally {
    await configuredSite?.close();
    await rm(configured, { recursive: true, force: true });
  }
} finally {
  await browser?.close();
  await site.close();
}
