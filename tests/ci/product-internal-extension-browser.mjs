import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildCandidate } from '../../scripts/build-candidate.mjs';
import { buildInternalCandidate, verifyInternalCandidate } from '../../scripts/build-internal-candidate.mjs';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const evidence = process.env.MQ_INTERNAL_CANDIDATE_EVIDENCE_DIR;
const directory = '/candidate/';
const studyId = 'study-recall-practice';
const resetId = 'daily-reset-reflection';
const relationshipId = 'relationship-plans';
const studyCover = `/assets/internal-candidate/${studyId}.webp`;
const practicePath = id => directory + 'research/' + id + '/';
const testPath = id => directory + 'tests/' + id;
const summary = ['mindquiz.p02-r01.history', '[]'];
const options = { profile: 'extension' };
const stem = await mkdtemp(join(tmpdir(), 'mindquiz-extension-browser-'));
const report = (test, fields = {}) => console.log(JSON.stringify({ test, engine: engine.name(), result: 'pass', ...fields }));

async function checkBoundary(five, seven, extension) {
  const extensionOnly = [
    practicePath(studyId), practicePath(resetId), studyCover,
    testPath(relationshipId), testPath(relationshipId) + '/', '/js/productRelationshipContent.js',
    `/assets/internal-candidate/${relationshipId}.webp`,
    '/js/productStudyRecall.js', '/js/productStudyRecallContent.js', '/css/product-study-recall.css',
    '/js/productDailyReset.js', '/js/productDailyResetContent.js', '/css/product-daily-reset.css',
  ];
  for (const path of extensionOnly) {
    for (const original of [five, seven]) assert.equal((await fetch(original.origin + path)).status, 404, path);
    const response = await fetch(extension.origin + path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-security-policy'), /connect-src 'none'/);
  }
  for (const path of ['/js/data.js', '/api/user/me', '/recharge.html', '/js/productBigFive.js',
    practicePath('career-interests'), practicePath('pair-planning'), practicePath('decision-checklist')]) {
    assert.equal((await fetch(extension.origin + path)).status, 404, path);
  }
  assert.equal((await fetch(extension.origin + practicePath(studyId), { method: 'POST' })).status, 405);
  report('profile and HTTP separation', { inheritedExcluded: extensionOnly.length });
}

const action = (page, name) => page.locator(`#modal-content [data-action="${name}"]`);
async function result(page, click, origin, id, prefix, vector) {
  // After following the return link, exercise the hydrated catalog instead
  // of immediately replacing that document with a second navigation.
  if (page.url() === origin + directory) {
    await click(page.locator('.mq-test[data-test-id="' + id + '"]'));
    await page.waitForURL(origin + testPath(id));
  } else {
    await page.goto(origin + testPath(id));
  }
  await click(action(page, 'start-test'));
  for (const [index, option] of [...vector].entries()) {
    const key = `${prefix}-${String(index + 1).padStart(2, '0')}-${option}`;
    await click(page.locator(`#modal-content button[data-option-id="${key}"]`));
    await click(action(page, 'next-question'));
  }
  await page.locator('[data-report-block="action"]').first().waitFor();
}

async function unchangedStorage(page) {
  assert.deepEqual(await page.evaluate(async () => ({
    local: Object.entries(localStorage), session: Object.entries(sessionStorage),
    databases: (await indexedDB.databases()).length, cache: (await caches.keys()).length,
  })), { local: [summary], session: [], databases: 0, cache: 0 });
}

async function visiblePhase(page, profile, name, heading) {
  const current = page.locator(`main[data-${profile}-phase="${name}"]`);
  await current.waitFor();
  assert.ok(await current.locator(heading).evaluate(node => node === document.activeElement));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.equal(overflow, 0);
}

async function capture(page, name, scene) {
  if (evidence) await page.screenshot({ path: join(evidence, `${engine.name()}-${name}-${scene}.png`) });
}

async function studyFlow(page, click, site, name) {
  await page.goto(site.origin + directory);
  const entry = page.locator(`a[data-internal-practice="${studyId}"]`);
  await entry.waitFor();
  assert.deepEqual(await entry.locator('img').evaluate(async image => {
    await image.decode();
    return [new URL(image.src).pathname, image.naturalWidth, image.naturalHeight, image.alt];
  }), [studyCover, 780, 520, '']);
  assert.equal(await page.locator(`a[href="${practicePath(resetId)}"]`).count(), 0);
  await click(entry);
  await visiblePhase(page, 'study', 'study', '[data-study-heading]');
  assert.match(await page.locator('[data-study-fact="answer"]').innerText(), /靠近灯.*影子变大/);
  await click(page.locator('[data-study-action="cover"]'));
  await visiblePhase(page, 'study', 'recall', '[data-study-heading]');
  assert.equal(await page.locator('[data-study-lesson]').count(), 0);
  assert.equal(await page.locator('[data-study-prompt]').count(), 3);
  await click(page.locator('[data-study-action="review"]'));
  assert.match(await page.locator('.study-next').innerText(), /结论和一个适用条件/);
  await click(page.locator('[data-study-action="check"]'));
  await click(page.locator('label').filter({ hasText: '向灯移动' }));
  await click(page.locator('label').filter({ hasText: '保持灯和墙不动，纸片始终与墙平行' }));
  await click(page.getByRole('button', { name: '查看核对' }));
  await visiblePhase(page, 'study', 'results', '[data-study-heading]');
  assert.match(await page.locator('[data-study-heading]').innerText(), /本次核对 1\/2/);
  assert.equal(await page.locator('[data-study-selected-reason]').count(), 1);
  await unchangedStorage(page);
  await capture(page, name, 'study-result');
  await click(page.getByRole('link', { name: '返回测试目录' }));
  await page.waitForURL(site.origin + directory + '#mq-practice-' + studyId);
  await page.waitForFunction(id => document.activeElement.id === 'mq-practice-' + id, studyId);
  await page.goBack();
  await visiblePhase(page, 'study', 'study', '[data-study-heading]');
  assert.equal(await page.locator('[data-study-result]').count(), 0);
}

async function resetFlow(page, click, site, name) {
  const link = page.locator(`a[data-related-practice="${resetId}"]`);
  await result(page, click, site.origin, 'ei-person', 'SR', 'ACBDACD');
  await link.waitFor();
  await capture(page, name, 'reset-social-entry');
  await click(link);
  await visiblePhase(page, 'daily-reset', 'intro', '[data-reset-heading]');
  await click(page.getByRole('button', { name: '一起看两种做法' }));
  await visiblePhase(page, 'daily-reset', 'compare', '[data-reset-heading]');
  assert.equal(await page.locator('[data-reset-detail="stop"]').count(), 2);
  assert.match(await page.locator('[data-reset-detail="stop"]').last().innerText(), /对方没空或不愿意.*到这里/);
  await unchangedStorage(page);
  await capture(page, name, 'reset-compare');
  await page.reload();
  await visiblePhase(page, 'daily-reset', 'intro', '[data-reset-heading]');
  await click(page.getByRole('link', { name: '返回测试目录' }));
  await page.waitForURL(site.origin + directory);
  await result(page, click, site.origin, 'happiness-source', 'H', 'AAAAAA');
  assert.equal(await link.count(), 0);
}

let five;
let seven;
let extension;
let browser;
try {
  if (evidence) await mkdir(evidence, { recursive: true });
  const fiveDir = join(stem, 'five');
  const sevenDir = join(stem, 'seven');
  const extensionDir = process.argv[2] || join(stem, 'extension');
  await buildCandidate(fiveDir);
  await buildInternalCandidate(sevenDir);
  if (!process.argv[2]) await buildInternalCandidate(extensionDir, options);
  await assert.rejects(() => verifyInternalCandidate(extensionDir), /unexpected/i);
  await assert.rejects(() => verifyInternalCandidate(sevenDir, options), /missing/);
  const { manifest } = await verifyInternalCandidate(extensionDir, options);
  assert.deepEqual(manifest.testIds, ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person',
    'meeting-role', relationshipId, 'logic-challenge', 'sequence-memory', studyId]);
  assert.deepEqual(manifest.relatedPracticeIds, [resetId]);
  five = await startCandidateArtifact({ root: fiveDir });
  seven = await startInternalCandidate(sevenDir);
  extension = await startInternalCandidate(extensionDir, options);
  await checkBoundary(five, seven, extension);
  browser = await engine.launch({ headless: true, executablePath });
  for (const { name, width, height, touch } of [
    { name: 'desktop', width: 1440, height: 900, touch: false },
    { name: 'short', width: 320, height: 600, touch: true },
  ]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const click = element => touch ? element.tap() : element.click();
    const unexpected = [];
    page.on('pageerror', error => unexpected.push(error.message));
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() !== 'GET' || url.origin !== extension.origin || url.pathname.startsWith('/api/')) {
        unexpected.push([request.method(), request.url()]);
        return route.abort();
      }
      return route.continue();
    });
    try {
      await page.goto(extension.origin + directory);
      await page.evaluate(([key, value]) => localStorage.setItem(key, value), summary);
      await studyFlow(page, click, extension, name);
      report('study is discoverable, explained and reset', { name, browser: browser.version(), answers: '1/2' });
      await resetFlow(page, click, extension, name);
      assert.deepEqual(unexpected, []);
      assert.deepEqual(await context.cookies(), []);
      report('daily reset is linked solely from social report', { name, browser: browser.version(), plans: 2, freshAfterReload: true });
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await extension?.close();
  await seven?.close();
  await five?.close();
  await rm(stem, { force: true, recursive: true });
}
