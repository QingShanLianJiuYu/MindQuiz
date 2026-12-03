import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const [artifact] = process.argv.slice(2);
assert.ok(artifact, 'Supply a verified V3.2 artifact.');
const fixture = JSON.parse(await readFile(
  new URL('../../docs/evidence/rc18/tide-letter-story/route-key.json', import.meta.url), 'utf8',
));
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const evidence = process.env.MQ_STORY_EXPERIENCE_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });

const site = await startInternalCandidate(artifact, { profile: 'v32' });
const browser = await engine.launch({ executablePath });
const storyUrl = site.origin + '/candidate/stories/tide-letter-story/';
const catalogUrl = site.origin + '/candidate/#mq-practice-tide-letter-story';
const stage = (page, id) => page.locator(`main[data-tide-node="${id}"]`);
const option = (page, id) => page.locator(`[data-tide-option="${id}"]`);
const action = (page, name) => page.getByRole('button', { name, exact: true });
const trail = page => page.getByRole('region', { name: '这一路发生了什么', exact: true });
const venueCopy = {
  'TL-S02': '信到了石阶边。你可以画透明片，也可以把问句抄上白板。',
  'TL-S03': '信到了广播室。你可以当场念给听众，也可以录到明早播出。',
};

async function activate(page, control, touch) {
  if (touch) return control.tap();
  for (let tab = 0; tab < 16; tab += 1) {
    if (await control.evaluate(node => node === document.activeElement)) return page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
  }
  assert.fail('Story agenda action is inaccessible by Tab');
}

async function assertFocus(page, id) {
  await stage(page, id).waitFor();
  assert.equal(await stage(page, id).getByRole('heading', { level: 1 }).evaluate(node => node === document.activeElement), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
}

async function end(page, route, labels) {
  await assertFocus(page, route.ending);
  assert.equal(await stage(page, route.ending).getByRole('heading', { level: 1 }).textContent(), route.title);
  assert.deepEqual(await trail(page).locator('li > h3').allTextContents(), ['送信地点', '送信方式']);
  assert.deepEqual(await trail(page).locator('[data-tide-choice]').allTextContents(), labels);
  assert.deepEqual(await trail(page).locator('[data-tide-effect]').allTextContents(),
    [venueCopy[route.scenes[1]], route.visible_consequence]);
  assert.equal(await page.locator('[data-tide-option]').count(), 0);
  assert.deepEqual(await stage(page, route.ending).locator('.tide-version li').allTextContents(), [
    '故事 · ' + fixture.content_version, '分支 · ' + fixture.routing_version,
    '结局 · ' + fixture.ending_version, '呈现 · tide-letter-rc24-presentation-v1',
  ]);
}

async function choose(page, id, touch) {
  const label = await option(page, id).locator('span').first().textContent();
  await activate(page, option(page, id), touch);
  return label;
}

async function downloadInvitation(page, touch) {
  await activate(page, action(page, '预览故事邀请'), touch);
  const canvas = page.getByRole('img', { name: /互动故事，退潮邮亭，来海边接过一封信/ });
  await canvas.waitFor();
  const aria = await canvas.getAttribute('aria-label');
  assert.ok(fixture.paths.every(route => !aria.includes(route.title) && !aria.includes(route.visible_consequence)));
  const [download] = await Promise.all([
    page.waitForEvent('download'), activate(page, action(page, '下载邀请图片'), touch),
  ]);
  const png = await readFile(await download.path());
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  return png;
}

async function run(viewport, touch) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  const writes = [];
  const unexpected = [];
  await context.exposeBinding('recordStoryExperienceWrite', (_context, operation) => writes.push(operation));
  await context.addInitScript(() => {
    const operations = [
      [globalThis.Storage?.prototype, ['setItem', 'removeItem', 'clear']],
      [globalThis.IDBFactory?.prototype, ['open', 'deleteDatabase']],
      [globalThis.CacheStorage?.prototype, ['open', 'delete']],
    ];
    for (const [prototype, names] of operations) {
      for (const name of names) {
        const original = prototype?.[name];
        if (!original) continue;
        prototype[name] = function (...args) {
          void globalThis.recordStoryExperienceWrite(name);
          return original.apply(this, args);
        };
      }
    }
  });
  await context.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() !== 'GET' || url.origin !== site.origin || url.pathname.startsWith('/api/') || url.search) {
      unexpected.push(request.url());
      return route.abort();
    }
    return route.continue();
  });

  const page = await context.newPage();
  page.on('pageerror', cause => unexpected.push(cause.message));
  try {
    await page.goto(storyUrl);
    let publicCard;
    const complete = [];
    for (const [index, route] of fixture.paths.entries()) {
      if (index) await page.reload();
      await activate(page, action(page, '走进邮亭'), touch);
      await assertFocus(page, route.scenes[0]);
      const first = await choose(page, route.choices[0], touch);
      await assertFocus(page, route.scenes[1]);
      const second = await choose(page, route.choices[1], touch);
      await end(page, route, [first, second]);
      assert.ok(await trail(page).getByText('换地点后，要再选一次送法。', { exact: true }).isVisible());
      assert.ok(await trail(page).getByText('地点会保留，可以换一种送法。', { exact: true }).isVisible());
      for (const button of ['改送信地点', '改送信方式']) {
        const target = trail(page).getByRole('button', { name: button, exact: true });
        const bounds = await target.boundingBox();
        assert.ok(bounds && bounds.height >= 44);
      }
      if (evidence) {
        await page.screenshot({ path: join(evidence, `${engine.name()}-${viewport.width}-${route.ending}.png`), fullPage: true });
      }
      if (index === 0 || index === 3) {
        const png = await downloadInvitation(page, touch);
        if (publicCard) assert.deepEqual(png, publicCard);
        else publicCard = png;
      }
      const anotherMethod = fixture.paths[index ^ 1];
      await activate(page, action(page, '改送信方式'), touch);
      await assertFocus(page, route.scenes[1]);
      assert.equal(await trail(page).count(), 0);
      const revisedMethod = await choose(page, anotherMethod.choices[1], touch);
      await end(page, anotherMethod, [first, revisedMethod]);
      const anotherPlace = fixture.paths[index ^ 2];
      await activate(page, action(page, '改送信地点'), touch);
      await assertFocus(page, fixture.start);
      assert.equal(await trail(page).count(), 0);
      const revisedPlace = await choose(page, anotherPlace.choices[0], touch);
      await assertFocus(page, anotherPlace.scenes[1]);
      assert.equal(await option(page, route.choices[1]).count(), 0);
      const newMethod = await choose(page, anotherPlace.choices[1], touch);
      await end(page, anotherPlace, [revisedPlace, newMethod]);
      complete.push({ ending: route.ending, changedMethod: anotherMethod.ending, changedLocation: anotherPlace.ending });
    }

    await activate(page, action(page, '退出故事'), touch);
    await page.getByRole('dialog').waitFor();
    await activate(page, action(page, '清除并返回目录'), touch);
    await page.waitForURL(catalogUrl);
    assert.equal(await page.locator('#mq-practice-tide-letter-story').evaluate(node => node === document.activeElement), true);
    await page.goto(storyUrl);
    assert.equal(await trail(page).count(), 0);
    await activate(page, action(page, '走进邮亭'), touch);
    await assertFocus(page, fixture.start);
    assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]), [[], []]);
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(writes, []);
    assert.deepEqual(unexpected, []);
    console.log(JSON.stringify({ engine: engine.name(), viewport, touch, complete, sameGenericPng: true, exitCleared: true, writes: writes.length }));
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
