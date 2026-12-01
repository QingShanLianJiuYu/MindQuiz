import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const mode = process.argv[2];
const root = resolve(process.argv[3]);
assert.ok(['guarded-baseline', 'guarded-proposal', 'closed-baseline', 'closed-proposal'].includes(mode));
const closed = mode.startsWith('closed');
const sharedPresentation = mode.endsWith('proposal');
const server = closed ? 'serve.mjs' : 'scripts/serve-product-candidate.mjs';
const { startProductCandidate } = await import(pathToFileURL(join(root, server)));
const { chromium } = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const site = await startProductCandidate();
const browser = await chromium.launch({ headless: true, executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
const views = [{ width:1440, height:900 }, { width:320, height:600 }];
// The same independent vectors used in the frozen product and 37-file package tests.
const fixtures = [
  { id:'spirit-animal', prefix:'A', vector:'AAAAAAAAAA', keys:['owl'] },
  { id:'communication-style', prefix:'C', vector:'AAAAAB', keys:['amiable','direct','expressive'] },
];
const modal = page => page.locator('#modal-content');
const action = (page, name) => modal(page).locator(`[data-action="${name}"]`).first();
const heading = page => modal(page).locator('[data-quiz-heading]');
const focused = element => element.evaluate(node => node === document.activeElement);
const currentKeys = async page => (await modal(page).locator('[data-result-key]').evaluateAll(nodes => nodes.map(node => node.dataset.resultKey))).sort();
const localHistory = 'mindquiz.p02-r01.history';
const oldKey = 'quiz_site_history:guest';

async function navigateReport(page, activate, keys) {
  const jumps = modal(page).locator('.mq-winner-list [data-action="candidate-report-jump"]');
  assert.equal(await jumps.count(), keys.length > 1 ? keys.length : 0);
  if (keys.length === 1) {
    assert.equal(await modal(page).locator('[data-action="candidate-report-top"]').count(), 0);
    return [];
  }
  assert.equal(await heading(page).innerText(), '并列结果');
  const visited = [];
  for (const key of keys) {
    const control = jumps.and(modal(page).locator(`[data-winner-key="${key}"]`));
    const result = modal(page).locator(`[data-result-key="${key}"]`);
    const resultHeading = result.locator('[data-result-heading]');
    const label = await control.innerText();
    await activate(control);
    assert.equal(await focused(resultHeading), true);
    assert.equal(await resultHeading.innerText(), label);
    await activate(result.locator('[data-action="candidate-report-top"]'));
    assert.equal(await focused(heading(page)), true);
    assert.equal(await modal(page).evaluate(node => node.scrollTop), 0);
    visited.push(key);
  }
  return visited;
}

async function exercise(viewport, fixture) {
  const touch = viewport.width < 500;
  const context = await browser.newContext({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    const activate = control => touch ? control.tap() : control.click();
    const requests = [];
    const errors = [];
    page.on('request', request => requests.push({ url:request.url(), method:request.method(), type:request.resourceType() }));
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(({ oldKey }) => {
      const original = Storage.prototype.setItem;
      if (localStorage.getItem(oldKey) === null) original.call(localStorage, oldKey, 'existing-legacy-fixture');
      window.qaReportStorage = [];
      Storage.prototype.setItem = function (key, value) {
        window.qaReportStorage.push(key);
        return original.call(this, key, value);
      };
    }, { oldKey });
    assert.equal((await page.goto(site.url + 'tests/' + fixture.id))?.status(), 200);
    await activate(action(page, 'start-test'));
    for (const [index, letter] of [...fixture.vector].entries()) {
      const id = `${fixture.prefix}-${String(index + 1).padStart(2, '0')}-${letter}`;
      const option = modal(page).locator(`[data-option-id="${id}"]`);
      await activate(option);
      assert.equal(await option.getAttribute('aria-pressed'), 'true');
      await activate(action(page, 'next-question'));
    }
    await modal(page).locator('[data-result-key]').first().waitFor();
    assert.deepEqual(await currentKeys(page), fixture.keys);
    assert.equal(await focused(heading(page)), true);
    const reportHeading = await heading(page).innerText();
    const visited = await navigateReport(page, activate, fixture.keys);
    const layout = await modal(page).evaluate(node => ({ client:node.clientWidth, scroll:node.scrollWidth }));
    assert.ok(layout.scroll <= layout.client + 1);
    assert.equal(await modal(page).locator('[data-action="open-recommend"]').count(), 4);
    assert.equal(await modal(page).locator(`[data-action="open-recommend"][data-test-id="${fixture.id}"]`).count(), 0);
    await activate(action(page, 'candidate-share'));
    await modal(page).locator('.mq-share-preview canvas').waitFor();
    await activate(action(page, 'candidate-share-back'));
    assert.equal(await focused(action(page, 'candidate-share')), true);
    assert.equal(await heading(page).innerText(), reportHeading);
    assert.deepEqual(await currentKeys(page), fixture.keys);
    const before = () => page.evaluate(key => ({ writes:window.qaReportStorage, raw:localStorage.getItem(key) }), localHistory);
    assert.deepEqual(await before(), { writes:[], raw:null });
    assert.equal(await page.locator('#history-container [data-action="candidate-history"]').count(), 0);

    await activate(action(page, 'candidate-save'));
    const feedback = modal(page).locator('.mq-report-tools [role="status"]');
    assert.match(await feedback.innerText(), /已保存结果摘要/);
    assert.equal(await focused(feedback), true);
    assert.equal(await action(page, 'candidate-save').isDisabled(), true);
    const { writes, raw } = await before();
    assert.deepEqual(writes, [localHistory]);
    const summaries = JSON.parse(raw);
    assert.equal(summaries.length, 1);
    assert.deepEqual(Object.keys(summaries[0]).sort(), ['completedAt','testId','testName','version','winners']);
    assert.deepEqual(summaries[0].winners.map(winner => winner.key).sort(), fixture.keys);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), oldKey), 'existing-legacy-fixture');
    assert.equal(await page.locator('#history-container [data-action="candidate-history"]').count(), 1);
    assert.deepEqual(errors, []);
    assert.ok(requests.every(({url,method,type}) => {
      const parsed = new URL(url);
      return parsed.origin === site.origin && !parsed.pathname.startsWith('/api/') && method === 'GET' &&
        !['fetch','xhr','websocket','eventsource'].includes(type);
    }));
    const moduleFetches = requests.filter(item => new URL(item.url).pathname === '/js/productReportPresentation.js').length;
    assert.equal(moduleFetches > 0, sharedPresentation);
    console.log(JSON.stringify({ mode, viewport, touch, fixture:fixture.id, winners:fixture.keys, visitedHeadings:visited,
      topAndHeadingFocus:fixture.keys.length > 1, ordinaryNoTieControls:fixture.keys.length===1, initialHeadingFocused:true,
      afterShareBackFocus:true, saveNoticeFocused:true, automaticStorageWrites:0, manualSummaryWrites:1, api:0, moduleFetches }));
  } finally {
    await context.close();
  }
}

try {
  assert.equal((await fetch(site.origin + '/js/productReportPresentation.js')).status, sharedPresentation ? 200 : 404);
  for (const viewport of views) for (const fixture of fixtures) await exercise(viewport, fixture);
} finally {
  await browser.close();
  await site.close();
}
