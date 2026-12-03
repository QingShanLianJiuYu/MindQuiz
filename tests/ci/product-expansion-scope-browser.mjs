import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const [artifact] = process.argv.slice(2);
assert.ok(artifact, 'Supply the verified six-item artifact.');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const evidence = process.env.MQ_EXPANSION_EVIDENCE_DIR;
const { paths } = JSON.parse(await readFile(
  new URL('../../docs/evidence/rc18/tide-letter-story/route-key.json', import.meta.url), 'utf8',
));
const route = paths.find(({ ending }) => ending === 'TL-E02');
const story = '/candidate/stories/tide-letter-story/';
const cards = [
  'spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role', 'tide-letter-story',
];
const exclusions = [
  '/candidate/tests/twilight-station-story/', '/candidate/tests/relationship-plans/',
  '/candidate/research/logic-challenge/', '/candidate/research/logic-challenge-set-2/',
  '/candidate/research/sequence-memory/', '/candidate/research/study-recall-practice/',
  '/candidate/research/observation-challenge/', '/candidate/research/daily-reset-reflection/',
  '/candidate/research/big-five/', '/candidate/research/career-interests/', '/candidate/research/pair-planning/',
  '/js/productTwilightStoryContent.js', '/js/productRelationshipContent.js',
  '/js/productLogic.js', '/js/productLogicSecondSet.js', '/js/internal-logic-entry.js',
  '/js/productMemoryController.js', '/js/productMemoryMaterials.js',
  '/js/productStudyRecall.js', '/js/productObservationContent.js', '/js/productDailyReset.js',
  '/assets/internal-candidate/twilight-station-story.webp', '/assets/internal-candidate/logic-challenge.webp',
  '/assets/internal-candidate/sequence-memory.webp',
  '/admin.html', '/recharge.html', '/api/user/me', '/js/data.js', '/internal-manifest.json',
];

const site = await startInternalCandidate(resolve(artifact), { profile: 'six' });
let browser;
try {
  for (const path of exclusions) {
    const response = await fetch(site.origin + path);
    assert.equal(response.status, 404, path);
    await response.text();
  }

  if (evidence) await mkdir(evidence, { recursive: true });
  browser = await engine.launch({ headless: true, executablePath });
  const viewport = { width: 320, height: 600 };
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const traffic = [];
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  await context.route('**/*', interception => {
    const request = interception.request();
    const url = new URL(request.url());
    traffic.push(url.pathname);
    if (request.method() !== 'GET' || url.origin !== site.origin || url.pathname.startsWith('/api/')) {
      failures.push([request.method(), request.url()]);
      return interception.abort();
    }
    return interception.continue();
  });
  await context.addInitScript(() => {
    window.expansionStorageWrites = [];
    for (const [prototype, methods] of [
      [Storage.prototype, ['setItem', 'removeItem', 'clear']],
      [globalThis.IDBFactory?.prototype, ['open', 'deleteDatabase']],
      [globalThis.CacheStorage?.prototype, ['open', 'delete']],
    ]) {
      for (const method of methods) {
        const original = prototype?.[method];
        if (!original) continue;
        prototype[method] = function (...args) {
          window.expansionStorageWrites.push(method);
          return original.apply(this, args);
        };
      }
    }
  });

  await page.goto(site.origin + '/candidate/');
  const tile = page.locator('#test-cards-grid [data-internal-practice="tide-letter-story"]');
  await tile.waitFor();
  assert.equal(await tile.getAttribute('href'), story);
  assert.deepEqual(await page.locator('#test-cards-grid .mq-test').evaluateAll(nodes =>
    nodes.map(node => node.dataset.testId ?? node.dataset.internalPractice)), cards);
  assert.deepEqual(await page.evaluate(() => window.expansionStorageWrites), []);
  if (evidence) await page.screenshot({ path: join(evidence, `${engine.name()}-six-catalog.png`), fullPage: true });

  assert.equal((await page.goto(site.origin + story)).status(), 200);
  const main = page.locator('main[data-tide-phase]');
  await main.locator('[data-tide-action="start"]').tap();
  for (const [index, choice] of route.choices.entries()) {
    const scene = page.locator(`main[data-tide-phase="scene"][data-tide-node="${route.scenes[index]}"]`);
    await scene.locator(`[data-tide-option="${choice}"]`).tap();
  }
  await page.locator(`main[data-tide-phase="ending"][data-tide-node="${route.ending}"]`).waitFor();
  const heading = page.getByRole('heading', { name: route.title, exact: true });
  assert.ok(await heading.evaluate(node => node === document.activeElement));
  await main.getByText(route.visible_consequence, { exact: true }).waitFor();
  assert.equal(await page.locator('a[href*="twilight-station-story"], [data-related-practice]').count(), 0);
  assert.deepEqual(await page.evaluate(() => ({
    local: Object.keys(localStorage), session: Object.keys(sessionStorage), writes: window.expansionStorageWrites,
    width: document.documentElement.scrollWidth,
  })), { local: [], session: [], writes: [], width: viewport.width });
  assert.deepEqual(await context.cookies(), []);
  assert.deepEqual(failures, []);
  assert.ok(traffic.includes('/js/productTideStory.js'));
  assert.ok(traffic.every(path => !exclusions.includes(path)));
  if (evidence) await page.screenshot({ path: join(evidence, `${engine.name()}-six-ending.png`), fullPage: true });
  console.log(JSON.stringify({ engine: engine.name(), version: browser.version(), viewport, cards,
    ending: route.ending, endingTitle: route.title, excluded404: exclusions.length, storageWrites: 0, result: 'pass' }));
} finally {
  await browser?.close();
  await site.close();
}
