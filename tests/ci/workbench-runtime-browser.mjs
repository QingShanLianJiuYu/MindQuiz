import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { getCandidateTest } from '../../js/productContent.js';
import { fromTest, versionDraft } from '../../scripts/content-workbench/contract.js';
import { startContentInspector } from '../../scripts/serve-content-inspector.mjs';

const [directory, ...extra] = process.argv.slice(2);
assert.ok(directory && !extra.length, 'Usage: node tests/ci/workbench-runtime-browser.mjs <v32>');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;

// Individual control tests complement the editor-to-artifact journeys. Use an
// existing five-question test whose option directions rotate on every row.
const source = getCandidateTest('meeting-role');
const fixture = fromTest(source, 'rotation-check');
fixture.theme = 'happiness-source';
fixture.results.framing.asset = 'ei-person';
fixture.results.framing.headline = '<img src="/untrusted-image"> & "Q"';
fixture.questions[0].options[0].text = '<button data-action="next-question">文字</button>';
const snapshot = await versionDraft(fixture);
const site = await startContentInspector({ profile: 'v32', directory });
let browser;

async function check(viewport, touch) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  try {
    const errors = [];
    const requests = [];
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (!response.ok()) errors.push(response.url()); });
    page.on('request', request => requests.push([request.method(), new URL(request.url())]));
    await page.addInitScript(() => {
      window.writes = [];
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        window.writes.push(key);
        return set.call(this, key, value);
      };
    });
    await page.goto(site.origin + '/content-workbench/');
    await page.evaluate(async draft => {
      const { mountPreview } = await import('/content-workbench/runtime.js');
      const container = document.createElement('div');
      document.body.replaceChildren(container);
      window.exits = 0;
      window.dispose = mountPreview(container, draft, () => { window.exits++; });
      window.remount = next => mountPreview(container, next);
      // Mutation of caller-owned objects after mount must not affect any run.
      draft.questions[0].question = '后续题目';
      draft.questions[0].options[0].scores = { handoff: 9 };
      draft.results.framing.headline = '后续修改';
      draft.versions.report = 'stale';
    }, snapshot);
    const control = name => page.locator(`[data-action="${name}"]`);
    const choose = n => page.locator(`[data-option-index="${n}"]`);
    const click = locator => touch ? locator.tap() : locator.click();
    const advance = () => click(control('next-question'));
    const answer = async n => { await click(choose(n)); await advance(); };
    const values = attribute => page.locator(`[${attribute}]`).evaluateAll((nodes, name) =>
      nodes.map(node => node.getAttribute(name)), attribute);
    const noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const checkImage = async (selector, path) => {
      const image = page.locator(selector);
      await image.evaluate(img => img.decode());
      assert.equal(new URL(await image.getAttribute('src')).pathname, path);
    };
    const absent = '[data-action="candidate-draft"],[data-action="candidate-save"],[data-action="candidate-copy-action"],[data-action="candidate-share"],[data-action="open-recommend"]';

    await checkImage('.mq-intro-art img', '/assets/p02-r02/everyday.webp');
    await noOverflow();
    await click(control('start-test'));
    assert.equal(await page.locator('[data-quiz-heading]:focus').innerText(), snapshot.questions[0].question);
    assert.equal(await choose(0).locator('span:last-child').textContent(), snapshot.questions[0].options[0].text);
    assert.equal(await control('next-question').count(), 1);
    assert.equal(await page.locator(absent).count(), 0);
    await advance();
    assert.match(await page.locator('[role="alert"]').innerText(), /请先选择/);
    await choose(0).evaluate(button => { button.dataset.optionIndex = '999'; });
    await click(choose(999));
    assert.match(await page.locator('[role="alert"]').innerText(), /无法识别/);
    await advance();
    assert.equal(await page.locator('[data-quiz-current]').innerText(), '1');
    assert.equal(await page.locator('[data-quiz-answered]').innerText(), '0');
    assert.equal(await page.locator('[data-result-key]').count(), 0);
    await choose(999).evaluate(button => { button.dataset.optionIndex = '0'; });

    const hint = page.locator('#candidate-question-hint');
    assert.match(await hint.innerText(), /后退/);
    assert.doesNotMatch(await hint.innerText(), /上一题/);
    await answer(1);
    assert.match(await hint.innerText(), /用「上一题」修改/);
    assert.match(await hint.innerText(), /后退/);
    assert.equal(await page.locator('.mq-options').getAttribute('aria-describedby'), 'candidate-question-hint');
    // IMEs can report 229 before composition starts. Neither those events
    // nor shortcuts handled by the host should change the preview session.
    await page.locator('[data-quiz-heading]').evaluate(heading => {
      for (const init of [{ key: '2', keyCode: 229 }, { key: '1', isComposing: true },
        { key: '3', ctrlKey: true }, { key: 'ArrowLeft', consumed: true },
        { key: 'Escape', keyCode: 229 }]) {
        const event = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
        if (init.consumed) event.preventDefault();
        heading.dispatchEvent(event);
      }
    });
    assert.equal(await page.locator('[data-quiz-current]').innerText(), '2');
    assert.equal(await page.locator('[data-quiz-answered]').innerText(), '1');
    assert.equal(await page.locator('[data-option-index][aria-pressed=true]').count(), 0);
    if (touch) await click(control('go-back'));
    else await page.keyboard.press('ArrowLeft');
    assert.equal(await choose(1).getAttribute('aria-pressed'), 'true');
    if (touch) await click(choose(0));
    else await page.keyboard.press('1');
    assert.equal(await choose(0).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-quiz-answered]').innerText(), '1');
    await advance();
    // After correction: framing 2, coordination 1, alternatives 1, verification 1, handoff 0.
    for (const n of [1, 1, 0, 4]) await answer(n);
    const winners = await values('data-result-key');
    const near = await values('data-near-key');
    assert.deepEqual(winners, ['framing']);
    assert.deepEqual(near, ['alternatives', 'verification', 'coordination']);
    assert.equal(await page.locator('.mq-result-headline').innerText(), snapshot.results.framing.headline);
    assert.equal(await page.locator(absent).count(), 0);
    await checkImage('.mq-result-art img', '/assets/p03-r01/social-recovery.webp');
    await click(page.locator('.mq-versions summary'));
    assert.ok((await page.locator('.mq-versions p').innerText()).includes(snapshot.versions.report));
    await noOverflow();

    await click(control('restart-test'));
    assert.equal(await page.locator('[data-quiz-answered]').innerText(), '0');
    // First option on every row credits exactly one of the five distinct results.
    for (let i = 0; i < 5; i++) await answer(0);
    const tied = await values('data-result-key');
    assert.deepEqual(tied, ['framing', 'alternatives', 'verification', 'coordination', 'handoff']);
    assert.deepEqual(await values('data-near-key'), []);
    await click(control('candidate-report-jump').last());
    assert.equal(await page.locator('[data-result-heading]:focus').innerText(), snapshot.results.handoff.name);
    await click(control('candidate-report-top').last());
    assert.equal(await page.locator('[data-quiz-heading]:focus').innerText(), '并列结果');
    await noOverflow();
    await click(control('close-modal').first());
    assert.equal(await page.locator('.mq-session').count(), 0);
    assert.equal(await page.evaluate(() => window.exits), 1);

    // A stale cleanup must never clear a new session on the same host element.
    await page.evaluate(next => { window.remount(next); window.dispose(); }, snapshot);
    await click(control('start-test'));
    await click(choose(4));
    page.once('dialog', dialog => dialog.dismiss());
    await click(control('close-modal'));
    assert.equal(await choose(4).getAttribute('aria-pressed'), 'true');
    page.once('dialog', dialog => dialog.accept());
    await click(control('close-modal'));
    await click(control('start-test'));
    assert.equal(await page.locator('[data-quiz-answered]').innerText(), '0');
    assert.equal(await page.evaluate(() => window.exits), 1);
    assert.deepEqual(await page.evaluate(() => [window.writes, localStorage.length, sessionStorage.length]), [[], 0, 0]);
    assert.deepEqual(await context.cookies(), []);
    assert.ok(requests.every(([method, url]) => method === 'GET' && url.origin === site.origin &&
      !url.pathname.startsWith('/api/') && url.pathname !== '/untrusted-image'));
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ engine: engine.name(), version: browser.version(), viewport, touch, winners, near, tied,
      missingAndInvalidBlocked: true, isolatedSnapshot: true, exitAndRemount: true, storageWrites: 0, result: 'pass' }));
  } finally {
    await context.close();
  }
}

try {
  browser = await engine.launch({ executablePath });
  await check({ width: 1280, height: 800 }, false);
  await check({ width: 320, height: 600 }, true);
} finally {
  await browser?.close();
  await site.close();
}
