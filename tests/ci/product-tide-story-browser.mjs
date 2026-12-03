import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const [artifact] = process.argv.slice(2);
assert.ok(artifact, 'Supply a verified V3.1 artifact.');
const fixture = JSON.parse(await readFile(
  new URL('../../docs/evidence/rc18/tide-letter-story/route-key.json', import.meta.url), 'utf8',
));
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const evidence = process.env.MQ_TIDE_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });

const site = await startInternalCandidate(artifact, { profile: 'v31' });
const browser = await engine.launch({ executablePath });
const directory = site.origin + '/candidate/';
const storyUrl = site.origin + '/candidate/stories/tide-letter-story/';
const stationUrl = site.origin + '/candidate/tests/twilight-station-story/';
const cover = '/assets/internal-candidate/tide-letter-story.webp';

const main = page => page.locator('main[data-tide-phase]');
const control = (page, action) => page.locator(`button[data-tide-action="${action}"]`);
const option = (page, id) => main(page).locator(`[data-tide-option="${id}"]`);
const capture = (page, label) => evidence
  ? page.screenshot({ path: join(evidence, `${engine.name()}-${label}.png`), fullPage: true }) : undefined;

async function stage(page, phase, id = '') {
  await page.locator(`main[data-tide-phase="${phase}"][data-tide-node="${id}"]`).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
}

async function focusByTab(page, target) {
  for (let step = 0; step < 16; step += 1) {
    if (await target.evaluate(node => node === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail('Tide story control cannot be reached by Tab');
}

async function select(page, target, touch) {
  if (touch) return target.tap();
  await focusByTab(page, target);
  return page.keyboard.press('Enter');
}

async function readEnding(page, route) {
  await stage(page, 'ending', route.ending);
  assert.equal(await page.locator('#tide-heading').textContent(), route.title);
  assert.equal(await page.locator('#tide-heading').evaluate(node => node === document.activeElement), true);
  const explanation = main(page).getByRole('region', { name: '这一路发生了什么' });
  assert.equal(await explanation.getByText(route.visible_consequence, { exact: true }).count(), 1);
  assert.equal(await explanation.locator('ol li').count(), 2);
  assert.equal(await main(page).locator('[data-tide-option]').count(), 0);
}

async function play(page, route, touch) {
  await select(page, control(page, 'start'), touch);
  const labels = [];
  for (const [i, id] of route.choices.entries()) {
    await stage(page, 'scene', route.scenes[i]);
    assert.equal(await page.locator('#tide-heading').evaluate(node => node === document.activeElement), true);
    assert.equal(await main(page).locator('[data-tide-option]').count(), 2);
    labels.push(await option(page, id).locator('span').first().textContent());
    await select(page, option(page, id), touch);
  }
  await readEnding(page, route);
  assert.deepEqual(await main(page).locator('[data-tide-choices] li').allTextContents(), labels);
  return labels;
}

async function invite(page, touch) {
  await select(page, control(page, 'invite'), touch);
  const canvas = page.getByRole('img', { name: /互动故事，退潮邮亭，来海边接过一封信/ });
  await canvas.waitFor();
  const image = await canvas.getAttribute('aria-label');
  for (const { title, visible_consequence: phrase } of fixture.paths) {
    assert.ok(!image.includes(title) && !image.includes(phrase));
  }
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    select(page, control(page, 'download'), touch),
  ]);
  assert.equal(download.suggestedFilename(), 'mindquiz-tide-letter-story.png');
  const bytes = await readFile(await download.path());
  assert.deepEqual([...bytes.subarray(0, 8)], [137,80,78,71,13,10,26,10]);
  return bytes;
}

async function run(viewport, touch) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  const writes = [];
  const unexpected = [];
  const failedCover = [];
  await context.exposeBinding('recordTideWrite', (_context, operation) => writes.push(operation));
  await context.addInitScript(() => {
    for (const [prototype, operations] of [
      [globalThis.Storage?.prototype, ['setItem', 'clear', 'removeItem']],
      [globalThis.IDBFactory?.prototype, ['open', 'deleteDatabase']],
      [globalThis.CacheStorage?.prototype, ['open', 'delete']],
    ]) {
      for (const operation of operations) {
        const original = prototype?.[operation];
        if (!original) continue;
        prototype[operation] = function (...args) {
          void globalThis.recordTideWrite(operation);
          return original.apply(this, args);
        };
      }
    }
  });
  await context.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() !== 'GET' || url.origin !== site.origin || url.pathname.startsWith('/api/') || url.search) {
      unexpected.push(url.pathname);
      return route.abort();
    }
    if (failedCover.length && url.pathname === cover) return route.abort();
    return route.continue();
  });

  const page = await context.newPage();
  page.on('pageerror', cause => unexpected.push(cause.message));
  try {
    await page.goto(directory);
    const topic = page.getByRole('navigation', { name: '按主题浏览' }).getByRole('link', { name: '关系与协作' });
    await select(page, topic, touch);
    await page.waitForURL(directory + '#mq-topic-people');
    const card = page.getByRole('region', { name: '关系与协作', exact: true }).getByRole('link', { name: /退潮邮亭/ });
    await select(page, card, touch);
    await page.waitForURL(storyUrl);
    await stage(page, 'intro');
    await page.locator('.tide-cover img').evaluate(img => img.decode());
    await capture(page, `${viewport.width}-cover`);
    const firstControl = await control(page, 'start').boundingBox();
    assert.ok(firstControl && firstControl.y + firstControl.height <= viewport.height, 'Start remains in the opening viewport');

    let originalInvitation;
    for (const [index, route] of fixture.paths.entries()) {
      if (index) await page.reload();
      await stage(page, 'intro');
      await play(page, route, touch);
      if (index === 0 || index === 3) {
        await capture(page, `${viewport.width}-${route.ending}`);
        const png = await invite(page, touch);
        assert.ok(png.length > 10000);
        if (originalInvitation) assert.deepEqual(png, originalInvitation, 'Fiction decisions may not change the generic invitation');
        originalInvitation = png;
      }
    }

    await select(page, control(page, 'back'), touch);
    await stage(page, 'scene', 'TL-S03');
    await select(page, option(page, 'TL-C03-LIVE'), touch);
    await readEnding(page, fixture.paths[2]);
    await select(page, control(page, 'back'), touch);
    await stage(page, 'scene', 'TL-S03');
    await select(page, control(page, 'back'), touch);
    await stage(page, 'scene', 'TL-S01');
    await select(page, option(page, 'TL-C01-BOARD'), touch);
    await stage(page, 'scene', 'TL-S02');
    assert.equal(await option(page, 'TL-C03-LIVE').count() + await option(page, 'TL-C03-RECORD').count(), 0);
    await select(page, option(page, 'TL-C02-WRITE'), touch);
    await readEnding(page, fixture.paths[1]);
    await select(page, control(page, 'restart'), touch);
    await stage(page, 'scene', 'TL-S01');

    await select(page, control(page, 'exit'), touch);
    await page.getByRole('dialog').waitFor();
    if (touch) await page.getByRole('button', { name: '继续阅读' }).tap();
    else await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(), 0);
    await stage(page, 'scene', 'TL-S01');
    await select(page, option(page, 'TL-C01-BOARD'), touch);
    await stage(page, 'scene', 'TL-S02');
    await select(page, control(page, 'exit'), touch);
    await select(page, control(page, 'leave'), touch);
    await page.waitForURL(directory + '#mq-practice-tide-letter-story');
    await card.waitFor();
    assert.equal(await card.evaluate(node => node === document.activeElement), true);
    await select(page, card, touch);
    await page.waitForURL(storyUrl);
    await stage(page, 'intro');

    await play(page, fixture.paths[3], touch);
    await select(page, page.getByRole('link', { name: '去黄昏车站挑一段尾声' }), touch);
    await page.waitForURL(stationUrl);
    await page.goBack();
    await page.waitForURL(storyUrl);
    await stage(page, 'intro');
    assert.equal(await page.locator('[data-tide-choices], canvas[data-card-theme="tide-letter-story"]').count(), 0);
    await select(page, control(page, 'start'), touch);
    await stage(page, 'scene', 'TL-S01');
    await page.reload();
    await stage(page, 'intro');
    assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]), [[], []]);
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(writes, []);
    assert.deepEqual(unexpected, []);

    console.log(JSON.stringify({
      browser: engine.name(), viewport, touch, playedEndings: fixture.paths.map(route => route.ending),
      rewrittenEnding: 'TL-E02', sameInvitation: true, exitCleared: true, cleanRelatedBack: true, writes: writes.length,
    }));

    if (touch) {
      // Keep both choice rows at the same points in both scenes to exercise the
      // actual repeat when scrolling or short text lets the rows overlap.
      await page.addStyleTag({ content: '.tide-options { position: fixed; inset: auto 16px 16px; z-index: 2; }' });
      await select(page, control(page, 'start'), touch);
      await stage(page, 'scene', 'TL-S01');
      const first = await option(page, 'TL-C01-BOARD').boundingBox();
      assert.ok(first);
      await page.evaluate(() => {
        window.tideTestTaps = [];
        document.addEventListener('click', event => {
          const choice = event.target.closest('[data-tide-option]');
          if (choice) window.tideTestTaps.push([choice.dataset.tideOption, event.timeStamp, event.isTrusted]);
        }, { capture: true });
      });
      const x = first.x + first.width / 2;
      const y = first.y + first.height / 2;
      await page.touchscreen.tap(x, y);
      await page.touchscreen.tap(x, y);
      const [openBoard, repeated] = await page.evaluate(() => window.tideTestTaps);
      assert.deepEqual([openBoard?.[0], repeated?.[0]], ['TL-C01-BOARD', 'TL-C02-DRAW']);
      assert.equal(openBoard[2] && repeated[2], true);
      assert.ok(repeated[1] - openBoard[1] <= 350, 'Both native taps fall in the repeat window');
      await stage(page, 'scene', 'TL-S02');
      await select(page, option(page, 'TL-C02-WRITE'), touch);
      await readEnding(page, fixture.paths[1]);
      console.log(JSON.stringify({ browser: engine.name(), viewport, overlappingTrustedTaps: true,
        nextSceneUnchanged: true, deliberateOtherChoice: 'TL-E02' }));
    }

    failedCover.push(true);
    await page.goto(storyUrl);
    await stage(page, 'intro');
    await page.locator('.tide-cover').waitFor({ state: 'hidden' });
    await play(page, fixture.paths[0], touch);
    assert.deepEqual(unexpected, []);
    console.log(JSON.stringify({ browser: engine.name(), viewport, touch, coverUnavailableStillPlayable: true }));
  } finally {
    await context.close();
  }
}

try {
  await run({ width: 1280, height: 800 }, false);
  await run({ width: 320, height: 600 }, true);
} finally {
  await browser.close();
  await site.close();
}
