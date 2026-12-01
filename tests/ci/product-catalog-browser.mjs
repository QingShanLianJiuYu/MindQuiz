import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { startProductCandidate } from '../../scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json')
  : import.meta.url);
const { chromium } = requireBrowser('playwright');

const evidenceDir = process.env.MQ_CATALOG_EVIDENCE_DIR
  ? resolve(process.env.MQ_CATALOG_EVIDENCE_DIR)
  : null;
if (evidenceDir) await mkdir(evidenceDir, { recursive: true });

const original = ['spirit-animal', 'communication-style', 'happiness-source'];
const extended = [...original, 'ei-person', 'meeting-role'];
const stage = process.env.MQ_CANDIDATE_PHASE ?? '5';
assert.ok(['3', '4', '5'].includes(stage), 'MQ_CANDIDATE_PHASE must be 3, 4 or 5');
const approved = extended.slice(0, Number(stage));
const viewportCases = [
  { name: 'desktop', width: 1440, height: 900, touch: false },
  { name: 'tablet', width: 768, height: 1024, touch: true },
  { name: 'phone', width: 390, height: 844, touch: true },
  { name: 'narrow', width: 320, height: 780, touch: true },
  { name: 'short-touch', width: 320, height: 600, touch: true },
];
const sizes = [
  { width: 600, height: 150, color: '#867459' },
  { width: 150, height: 450, color: '#4d7074' },
  { width: 320, height: 320, color: '#796846' },
];
const directory = page => page.locator('#test-cards-grid');
const cards = page => directory(page).locator('.mq-test');

function record(check, viewport, actual) {
  console.log(JSON.stringify({ check, result: 'pass', viewport: [viewport.width, viewport.height], ...actual }));
}

function makeFixtures(count) {
  return Array.from({ length: count }, (_, i) => {
    const key = 'mq-layout-fixture-' + String(i + 1).padStart(2, '0');
    const noArtwork = i % 5 === 3;
    return {
      key,
      id: noArtwork ? key : original[i % original.length],
      name: i === 3
        ? '合成条目 04｜在接到一项突然变动的团队任务之前整理彼此掌握的信息与各自的角色'
        : '合成条目 ' + String(i + 1).padStart(2, '0') + '｜目录尺寸校验',
      summary: i === 3
        ? '这段长文字专用于观察窄屏换行。它同时包含不同长度的中文片段、标点和可用于检测不断行溢出的标识。' +
          'SyntheticLayoutFixtureWithAnIntentionallyUnbrokenLabelForResponsiveWrapTesting1234567890'
        : '布局模拟文字。条目无法进入作答，也不代表可上线的测试。',
      claimStatus: '合成目录夹具',
      questions: Array(6 + i % 5).fill(null),
      duration: 2 + i % 3,
      audience: '仅用于可读性和几何范围检查。',
      purpose: '检查长密度与可用控件。',
      method: '演示长文本在方法区域的换行和连续阅读能力。',
      limitations: '该合成条目不提供测试、计分、报告或个人数据记录。',
    };
  });
}

async function openCatalog(page, site) {
  await page.goto(site.url);
  await page.locator('body.mq-product #test-cards-grid .mq-test').nth(approved.length - 1).waitFor();
  assert.deepEqual(await cards(page).evaluateAll(nodes => nodes.map(node => node.dataset.testId)), approved);
  return cards(page).evaluateAll(nodes => nodes.map(node => {
    const img = node.querySelector('.mq-card-art img');
    return img?.getAttribute('src') ?? null;
  }));
}

async function renderFixture(page, fixtures, scenario, filtered = fixtures) {
  await page.evaluate(async ({ fixtures, scenario, filtered }) => {
    const { renderCandidateCatalog } = await import('/js/productView.js');
    const target = document.getElementById('test-cards-grid');
    const marker = document.getElementById('mq-catalog-fixture-label') ?? document.createElement('p');
    marker.id = 'mq-catalog-fixture-label';
    marker.textContent = '合成目录夹具 · ' + scenario + ' · ' + fixtures.length + ' 项样本';
    target.before(marker);
    renderCandidateCatalog(filtered, target);
    target.dataset.catalogFixture = scenario;
    const rendered = [...target.querySelectorAll('.mq-test')];
    rendered.forEach((element, i) => {
      element.dataset.layoutFixture = filtered[i].key;
      delete element.dataset.testId;
      delete element.dataset.action;
    });
  }, { fixtures, scenario, filtered });
}

async function settleArtwork(scope) {
  await scope.locator('img').evaluateAll(images => Promise.allSettled(images.map(img => img.decode())));
}

async function describeLayout(page) {
  return page.evaluate(() => {
    const root = document.getElementById('test-cards-grid');
    const rect = node => node.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    const top = rect(root).top + window.scrollY;
    const tolerance = 1;
    const list = [...root.querySelectorAll('.mq-test')].map(card => {
      const artSlot = card.querySelector('.mq-card-art');
      const image = artSlot?.querySelector('img');
      const cardBox = rect(card);
      const artBox = image ? rect(image) : null;
      const copyBox = rect(card.querySelector('.mq-test-text'));
      const { borderLeftWidth, paddingLeft } = getComputedStyle(card);
      const copyInset = copyBox.left - cardBox.left - parseFloat(borderLeftWidth) - parseFloat(paddingLeft);
      const text = [...card.querySelectorAll('.mq-test-text, .mq-test-text strong, .mq-test-text > span, .mq-metadata')];
      return {
        width: cardBox.width,
        height: cardBox.height,
        top: Math.round(cardBox.top + window.scrollY),
        bottom: Math.round(cardBox.bottom + window.scrollY),
        textClipped: text.some(node => node.scrollWidth > node.clientWidth + tolerance),
        withinHorizontalViewport: cardBox.left >= -tolerance && cardBox.right <= width + tolerance,
        hasArtSlot: Boolean(artSlot?.getBoundingClientRect().width),
        copyInset,
        art: image?.naturalWidth ? {
          naturalRatio: Number((image.naturalWidth / image.naturalHeight).toFixed(2)),
          renderedRatio: Number((artBox.width / artBox.height).toFixed(2)),
          fitting: getComputedStyle(image).objectFit,
        } : null,
      };
    });
    return {
      clientWidth: width,
      scrollWidth: document.documentElement.scrollWidth,
      containerWidth: root.clientWidth,
      containerScrollWidth: root.scrollWidth,
      firstFoldCards: list.filter(item => item.top >= 0 && item.bottom <= height + tolerance).length,
      columns: list.length ? list.filter(item => item.top === list[0].top).length : 0,
      catalogHeight: Math.round(rect(root).height),
      firstCardY: list[0]?.top ?? top,
      lastCardY: list.at(-1)?.top ?? null,
      list,
    };
  });
}

function assertLayout(layout, count) {
  assert.equal(layout.list.length, count);
  assert.ok(layout.scrollWidth <= layout.clientWidth + 1, 'no document overflow');
  assert.ok(layout.containerScrollWidth <= layout.containerWidth + 1, 'no catalog overflow');
  assert.ok(layout.list.every(card => card.withinHorizontalViewport && !card.textClipped && card.height >= 44),
    'text wraps within and every card retains a usable hit area');
}

function summarize(layout) {
  const { list, ...summary } = layout;
  return {
    ...summary,
    withoutArt: list.filter(card => !card.art).length,
    artRatios: [...new Set(list.filter(card => card.art).map(card => card.art.naturalRatio))].sort((a, b) => a - b),
  };
}

async function capture(page, name) {
  if (!evidenceDir) return;
  await page.screenshot({ path: join(evidenceDir, name + '.png'), animations: 'disabled' });
}

async function reachLastByKeyboard(page, count) {
  const key = 'mq-layout-fixture-' + String(count).padStart(2, '0');
  for (let steps = 1; steps <= count + 14; steps++) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(target => {
      const active = document.activeElement;
      if (active?.dataset.layoutFixture !== target) return null;
      return { scrollY: Math.round(window.scrollY), focusVisible: active.matches(':focus-visible') };
    }, key);
    if (focused) {
      assert.equal(focused.focusVisible, true, 'last tile is keyboard focusable and focus is visible');
      return { steps, ...focused };
    }
  }
  assert.fail('last tile did not receive keyboard focus');
}

async function visibleEmpty(page) {
  const status = directory(page).getByRole('status');
  await status.waitFor();
  assert.match(await status.innerText(), /暂无|没有|还没有/);
  assert.equal(await cards(page).count(), 0);
  assertLayout(await describeLayout(page), 0);
  return (await status.innerText()).trim();
}

async function runStableCatalog(page, site, viewport) {
  const assets = await openCatalog(page, site);
  await settleArtwork(directory(page));
  const nativeLayout = await describeLayout(page);
  assertLayout(nativeLayout, approved.length);
  assert.ok(assets.every(Boolean), 'approved catalog covers resolve before variants');
  assert.ok(nativeLayout.list.every(card => card.art), 'all live covers loaded');
  const prefix = approved.length === original.length ? 'catalog' : 'real-catalog';
  await capture(page, `${prefix}-${String(approved.length).padStart(2, '0')}-${viewport.name}`);
  record(stage === '3' ? 'three approved candidate cards' : 'approved real candidate cards', viewport,
    { ids: approved, ...summarize(nativeLayout) });

  await renderFixture(page, [], '空目录');
  const empty = await visibleEmpty(page);
  await capture(page, 'catalog-empty-' + viewport.name);
  record('empty directory feedback', viewport, { text: empty });

  const fixtures = makeFixtures(8);
  const searchTerm = 'fixture-no-possible-match';
  const matches = fixtures.filter(row => row.name.includes(searchTerm));
  await renderFixture(page, fixtures, '模拟筛选无匹配，不在候选入口提供搜索', matches);
  const noMatch = await visibleEmpty(page);
  await capture(page, 'catalog-filter-empty-' + viewport.name);
  record('simulated filter zero results feeds existing empty state', viewport, { matchCount: matches.length, text: noMatch });
  await renderFixture(page, fixtures, '模拟清除条件后的目录');
  assert.equal(await cards(page).count(), fixtures.length, 'restoring unfiltered input restores all tiles');
  await openCatalog(page, site);
  assert.equal(await page.locator('[data-layout-fixture]').count(), 0, 'fixtures vanished when reopening app');
  return assets;
}

async function runScales(page, site, viewport, assets) {
  for (const [index, asset] of assets.slice(0, original.length).entries()) {
    const { width, height, color } = sizes[index];
    await page.route(asset, route => route.fulfill({
      status: 200,
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height +
        '"><rect width="100%" height="100%" fill="' + color + '"/></svg>',
    }));
  }
  await openCatalog(page, site);
  for (const count of [5, 8, 30]) {
    await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement.blur(); });
    const fixtures = makeFixtures(count);
    await renderFixture(page, fixtures, count + ' 项压力场景');
    await settleArtwork(directory(page));
    const layout = await describeLayout(page);
    assertLayout(layout, count);
    assert.equal(await directory(page).locator('[data-test-id], [data-action="open-intro"]').count(), 0);
    assert.equal(await directory(page).getByText('合成目录夹具', { exact: true }).count(), count);
    const unillustrated = layout.list.filter(card => !card.art);
    assert.ok(unillustrated.length > 0, 'includes cards with no art');
    assert.ok(unillustrated.every(card => !card.hasArtSlot && Math.abs(card.copyInset) <= 1),
      'cards without a cover use the full content column, including on touch widths');
    const shaped = layout.list.map(card => card.art).filter(Boolean);
    assert.deepEqual([...new Set(shaped.map(art => art.naturalRatio))].sort((a, b) => a - b), [0.33, 1, 4]);
    assert.ok(shaped.every(art => art.fitting === 'cover'), 'art crop preserves intended cover policy');
    const cropRatios = shaped.map(art => art.renderedRatio);
    assert.ok(Math.max(...cropRatios) - Math.min(...cropRatios) < 0.06, 'wide, tall and square source ratios have a consistent slot');
    await capture(page, 'catalog-' + String(count).padStart(2, '0') + '-' + viewport.name);

    if (evidenceDir && count === 5) {
      await cards(page).nth(3).scrollIntoViewIfNeeded();
      await capture(page, 'catalog-long-card-' + viewport.name);
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    const keyboard = await reachLastByKeyboard(page, count);
    if (count === 30) await capture(page, 'catalog-30-last-' + viewport.name);
    const priorRoute = page.url();
    await page.keyboard.press('Enter');
    assert.equal(page.url(), priorRoute, 'synthetic tile does not change the public route');
    assert.equal(await page.locator('#modal-content [data-action="start-test"]').count(), 0,
      'synthetic tile cannot enter a test');
    record('synthetic catalog scale', viewport, { count, ...summarize(layout), keyboard });
    await openCatalog(page, site);
  }
}

async function runBrokenImage(page, site, viewport, asset, index, titlePattern) {
  let requests = 0;
  await page.route(asset, route => {
    requests++;
    return route.fulfill({ status: 503, contentType: 'text/plain', body: 'Intentional catalog fixture' });
  });
  await openCatalog(page, site);
  const affected = cards(page).nth(index);
  await affected.locator('[data-art-unavailable]').waitFor();
  await settleArtwork(directory(page));
  assert.ok(requests > 0, 'a real request received the injected error');
  assert.equal(await affected.locator('img').count(), 0, 'no broken image in the card');
  assert.match(await affected.innerText(), titlePattern);
  const layout = await describeLayout(page);
  assertLayout(layout, approved.length);
  assert.equal(layout.list.filter(card => !card.art).length, 1);
  assert.equal(layout.list[index].hasArtSlot, true, 'failed cover preserves the themed fallback tile');
  if (evidenceDir) await affected.scrollIntoViewIfNeeded();
  const suffix = index === 1 ? '' : approved[index] + '-';
  await capture(page, 'catalog-cover-failure-' + suffix + viewport.name);
  record('real card cover failure fallback', viewport, { id: approved[index], requests, ...summarize(layout) });
}

async function runRealDirectoryJourneys(page, site, viewport) {
  await openCatalog(page, site);
  const modal = page.locator('#modal-content');
  const checked = [];
  for (const id of approved) {
    const card = cards(page).and(page.locator(`[data-test-id="${id}"]`));
    const title = await card.locator('.mq-test-text strong').innerText();
    const metadata = await card.locator('.mq-metadata').innerText();
    const numbers = metadata.match(/\d+\s*题|\d+\s*分钟/g);
    assert.equal(numbers?.length, 2, 'home card states actual question count and estimated time');
    if (viewport.touch) await card.tap();
    else await card.click();
    await modal.locator('[data-action="start-test"]').waitFor();
    assert.equal(new URL(page.url()).pathname, `/candidate/tests/${id}`);
    assert.equal(await modal.locator('[data-quiz-heading]').innerText(), title);
    const facts = await modal.locator('.mq-facts').innerText();
    for (const item of numbers) assert.ok(facts.replace(/\s+/g, '').includes(item.replace(/\s+/g, '')), 'intro and tile agree on expectations');
    await settleArtwork(modal);
    assert.ok(await modal.locator('.mq-intro-art img').evaluate(img => img.naturalWidth > 0));
    assert.equal(await modal.evaluate(node => node.scrollWidth > node.clientWidth + 1), false);
    if (!original.includes(id)) {
      // Chromium retains a transient native tap highlight after changing views.
      if (evidenceDir && viewport.touch) await page.waitForTimeout(400);
      await capture(page, `real-catalog-intro-${id}-${viewport.name}`);
    }
    await modal.locator('[data-action="close-modal"]').click();
    await page.locator('#test-modal').waitFor({ state: 'hidden' });
    assert.equal(new URL(page.url()).pathname, '/candidate/');
    checked.push({ id, title, hit: metadata });
  }
  assert.deepEqual(checked.map(({ id }) => id), approved);
  record('real candidate directory entry and return', viewport, { checked });
}

async function runLongIntro(page, site, viewport) {
  await page.goto(site.url + 'tests/spirit-animal');
  const modal = page.locator('#modal-content');
  await modal.locator('[data-action="start-test"]').waitFor();
  const fixture = { ...makeFixtures(5)[3], id: approved[0] };
  await page.evaluate(async test => {
    const { renderCandidateIntro } = await import('/js/productView.js');
    const container = document.getElementById('modal-content');
    renderCandidateIntro(test, container);
    const start = container.querySelector('[data-action="start-test"]');
    start.disabled = true;
    start.textContent = '合成夹具不可开测';
    delete start.dataset.action;
  }, fixture);
  await settleArtwork(modal);
  const height = await modal.evaluate(scope => {
    const title = scope.querySelector('[data-quiz-heading]');
    const lead = scope.querySelector('.mq-lead');
    return {
      titlePx: Math.round(title.getBoundingClientRect().height),
      leadPx: Math.round(lead.getBoundingClientRect().height),
      overflow: [scope, title, lead, document.documentElement].some(node => node.scrollWidth > node.clientWidth + 1),
    };
  });
  assert.equal(height.overflow, false, 'long synthetic title and introduction wrap');
  assert.equal(await modal.locator('[data-action="start-test"]').count(), 0);
  await capture(page, 'catalog-long-intro-' + viewport.name);
  record('synthetic long title and introduction', viewport, height);
}

const site = await startProductCandidate();
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    ...(process.env.MQ_CHROMIUM_EXECUTABLE ? { executablePath: process.env.MQ_CHROMIUM_EXECUTABLE } : {}),
  });
  for (const viewport of viewportCases) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: viewport.touch,
      hasTouch: viewport.touch,
      reducedMotion: 'reduce',
    });
    try {
      const uncaught = [];
      const native = await context.newPage();
      const makePage = async () => {
        const page = await context.newPage();
        page.on('pageerror', error => uncaught.push(error.message));
        return page;
      };
      native.on('pageerror', error => uncaught.push(error.message));
      const assets = await runStableCatalog(native, site, viewport);
      await runScales(await makePage(), site, viewport, assets);
      await runBrokenImage(await makePage(), site, viewport, assets[1], 1, /沟通/);
      if (approved.length > original.length) {
        await runRealDirectoryJourneys(await makePage(), site, viewport);
        const newTitles = [/社交/, /团队协作/];
        for (let index = original.length; index < approved.length; index++) {
          await runBrokenImage(await makePage(), site, viewport, assets[index], index, newTitles[index - original.length]);
        }
      }
      await runLongIntro(await makePage(), site, viewport);
      assert.deepEqual(uncaught, [], 'no uncaught runtime errors');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await site.close();
}
