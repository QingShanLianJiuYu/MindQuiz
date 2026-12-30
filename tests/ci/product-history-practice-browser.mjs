import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source, ...extra] = process.argv.slice(2);
assert.ok(artifact && !extra.length, 'Usage: node tests/ci/product-history-practice-browser.mjs <artifact> [source]');
const root = resolve(artifact);
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const manifest = await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json'));
const scripts = source ? pathToFileURL(resolve(source, 'scripts') + '/') : new URL('../../scripts/', import.meta.url);
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = internal
  ? await (await import(new URL('serve-internal-candidate.mjs', scripts))).startInternalCandidate(root, { profile: 'v32' })
  : await (await import(new URL('serve-candidate-artifact.mjs', scripts))).startCandidateArtifact({ root });

const catalog = site.origin + '/candidate/';
const history = catalog + '#history-section';
const read = page => page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.history'));
const cases = [
  ['CDBADBBCAC', ['fox']],
  ['AAAAAAAACB', ['owl', 'dolphin', 'lion']],
];
const exercises = {
  fox: ['狐狸', '下次一个小计划卡住，问一句「除了等回复，我还能找谁确认？」只试一条备选。'],
  owl: ['猫头鹰', '回一条有歧义的消息前，试着问「你说的调整，指时间还是分工？」'],
  dolphin: ['海豚', '下次同行意见不一，试着每人问一个最想保留的环节，再选一件大家能一起做的事。'],
  lion: ['狮子', '小组卡住时，试说「我提一个起点，大家先说哪部分最需要改？」'],
};

async function check(browser, answers, winners) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  context.setDefaultTimeout(6000);
  const errors = [];
  context.on('page', tab => tab.on('pageerror', error => errors.push(error.message)));
  const page = await context.newPage();
  const modal = page.locator('#modal-content');
  const reader = modal.locator('.mq-history-reader');
  const buttons = reader.locator('button[data-history-practice]');
  const press = action => modal.locator('[data-action="' + action + '"]').press('Enter');
  try {
    await page.goto(catalog + 'tests/spirit-animal');
    await press('start-test');
    for (const letter of answers) {
      await modal.locator('[data-option-id$="-' + letter + '"]').press('Enter');
      await press('next-question');
    }
    await modal.locator('[data-result-key]').first().waitFor();
    assert.deepEqual(await modal.locator('[data-result-key]').evaluateAll(nodes => nodes.map(n => n.dataset.resultKey)), winners);
    assert.equal(await read(page), null);
    await press('candidate-save');
    await modal.getByRole('button', { name: '已保存摘要' }).waitFor();
    const raw = await read(page);
    assert.deepEqual(JSON.parse(raw)[0].winners.map(w => w.key), winners);
    await page.goto(history);
    await page.locator('[data-action="candidate-history"][data-record-id="spirit-animal"]').press('Enter');
    await reader.waitFor();
    assert.equal(await buttons.count(), winners.length, 'Expected one history practice per saved winner');

    async function verify(active) {
      const text = await reader.innerText();
      for (const [i, key] of winners.entries()) {
        const [name, exercise] = exercises[key];
        assert.ok((await buttons.nth(i).innerText()).includes(name));
        assert.equal(await buttons.nth(i).getAttribute('aria-expanded'), String(i === active));
        assert.equal(text.includes(exercise), i === active, 'Expected only the selected practice');
      }
      assert.equal(await modal.locator('.mq-evidence-list, .mq-breakdown, [data-result-key], [data-action="candidate-share"]').count(), 0);
      assert.ok(await read(page) === raw, 'Practice must not change the stored summary');
    }

    await verify(-1);
    await reader.locator('.mq-versions summary').press('Tab');
    for (let i = 0; i < winners.length; i++) {
      if (i) await page.keyboard.press('Tab');
      assert.ok(await buttons.nth(i).evaluate(node => document.activeElement === node));
      await page.keyboard.press('Enter');
      await verify(i);
    }
    // Holding Enter to collapse a practice must not open it again.
    await page.keyboard.down('Enter');
    await verify(-1);
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await verify(-1);
    assert.ok(await buttons.last().evaluate(node => document.activeElement === node));
    await page.keyboard.press('Enter');
    await verify(winners.length - 1);
    const other = await context.newPage();
    await other.goto(history);
    await other.locator('[data-action="candidate-clear-history"]').click();
    assert.equal(await read(other), raw);
    await other.locator('[data-action="candidate-remove-confirm"]').click();
    await page.bringToFront();
    await reader.getByText('这条摘要已在其他页面清除', { exact: true }).waitFor();
    assert.equal(await reader.locator('button, summary').count(), 0);
    assert.equal(await reader.locator(':scope > :not(h2)').count(), 0);
    assert.ok(await reader.locator('h2').evaluate(node => document.activeElement === node));
    const back = modal.getByRole('button', { name: '返回本机历史', exact: true });
    for (const key of ['Tab', 'Tab', 'Shift+Tab']) {
      await page.keyboard.press(key);
      assert.ok(await back.evaluate(node => node === document.activeElement),
        key + ' must stay in the history dialog after a practice is revoked');
    }
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    if (winners.length === 1) {
      // A damaged import can have two different results for the same test.
      // It must never open the first one on a click on the second one.
      const [fox] = JSON.parse(raw);
      const wolf = { ...fox, winners: [{ key: 'wolf', name: '狼' }] };
      const rows = JSON.stringify([fox, wolf]);
      await press('close-modal');
      await reader.waitFor({ state: 'detached' });
      await other.evaluate(value => localStorage.setItem('mindquiz.p02-r01.history', value), rows);
      const entries = page.locator('[data-action="candidate-history"]');
      await entries.nth(1).waitFor();
      assert.notEqual(await entries.first().getAttribute('id'), await entries.last().getAttribute('id'));
      await entries.last().press('Enter');
      await reader.getByRole('heading', { name: '狼', exact: true }).waitFor();
      assert.equal(await buttons.count(), 0);
      assert.equal(await read(page), rows);
      await press('close-modal');
      await reader.waitFor({ state: 'detached' });
      assert.ok(await entries.last().evaluate(node => document.activeElement === node));
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ winners: winners.length, preserved: true, cleared: true }));
  } finally {
    await context.close();
  }
}

async function checkLargeHistory(browser) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });
  const modal = page.locator('#modal-content');
  const action = name => modal.locator('[data-action="' + name + '"]').first();
  page.setDefaultTimeout(9000);
  try {
    await page.goto(catalog + 'tests/meeting-role');
    await action('start-test').press('Enter');
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('1');
      await action('next-question').press('Enter');
    }
    await action('candidate-save').press('Enter');
    await modal.getByRole('button', { name: '已保存摘要' }).waitFor();
    const raw = await read(page);
    const names = JSON.parse(raw)[0].winners.map(w => w.name);
    assert.equal(names.length, 5);
    await page.goto(history);
    await page.evaluate(() => document.documentElement.style.fontSize = '200%');
    const opener = page.locator('[data-action=candidate-history][data-record-id=meeting-role]');
    for (const height of [568, 240]) {
      await page.setViewportSize({ width: 320, height });
      await opener.press('Enter');
      const heading = modal.locator('.mq-history-reader h2:focus');
      await heading.waitFor();
      assert.equal(await heading.textContent(), names.join('、'));
      const rect = await heading.evaluate(async node => {
        await document.fonts.ready;
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        const { top, bottom, height } = node.getBoundingClientRect();
        return { top, bottom, height };
      });
      console.log(JSON.stringify({ scenario: 'large-history-heading', height, rect }));
      assert.ok(rect.top >= -1 && (rect.height > height ? rect.top <= 1 : rect.bottom <= height + 1),
        'The focused history heading must fit or start at the top when taller than the screen');
      await action('close-modal').press('Enter');
      await page.locator('#test-modal').waitFor({ state: 'hidden' });
      assert.equal(await read(page), raw);
    }
  } finally { await page.close(); }
}

// Closing returns focus without browser scrolling. Rotation can move the
// history area above the restored catalog scroll position.
async function checkRotatedReturn(browser) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 },
    hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(8000);
  const action = key => page.locator('[data-action="' + key + '"]');
  const enter = key => action(key).press('Enter');
  const storage = () => page.evaluate(() => [
    localStorage.getItem('mindquiz.p02-r01.draft.spirit-animal'),
    localStorage.getItem('mindquiz.p02-r01.history'),
  ]);
  const results = [];
  try {
    for (const kind of ['progress','history']) {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(catalog + 'tests/spirit-animal');
      if (kind === 'progress') {
        await enter('start-test');
        await page.keyboard.press('3');
        await enter('next-question');
        await page.keyboard.press('4');
        await action('candidate-draft').check();
        await page.getByText('本机已保存进度', { exact: false }).waitFor();
      } else {
        await enter('resume-test');
        for (const digit of '421422313') {
          await page.keyboard.press(digit);
          await enter('next-question');
        }
        await enter('candidate-save');
        await page.getByRole('button', { name: '已保存摘要' }).waitFor();
      }
      const before = await storage();
      assert.ok(before[kind === 'progress' ? 0 : 1]);
      await page.goto(catalog);
      const opener = action(kind === 'progress' ? 'candidate-find-drafts' : 'candidate-history');
      const reader = page.locator('.mq-history-reader');
      await opener.press('Enter');
      if (kind === 'progress') {
        await enter('candidate-draft-intro');
        await action('resume-test').waitFor();
      } else await reader.waitFor();
      await page.setViewportSize({ width: 568, height: 320 });
      await page.keyboard.press('Escape');
      await page.locator('#test-modal').waitFor({ state: 'hidden' });
      const result = await opener.evaluate(el => {
        const { top, bottom, left, right } = el.getBoundingClientRect();
        const center = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        return { focused: document.activeElement === el, top, bottom,
          visible: top >= 0 && bottom <= innerHeight && el.contains(center) };
      });
      console.log(JSON.stringify({ scenario: 'rotated-return', kind, ...result }));
      results.push(result);
      await page.keyboard.press('Enter');
      await (kind === 'progress' ? action('candidate-draft-intro') : reader).waitFor();
      assert.deepEqual(await storage(), before);
      await page.keyboard.press('Escape');
    }
    assert.ok(results.every(r => r.focused && r.visible), JSON.stringify(results));
  } finally { await page.close(); }
}

let browser;
try {
  browser = await engine.launch({ executablePath });
  console.log(JSON.stringify({ scope: internal ? 'C' : 'A', engine: engine.name(), version: browser.version(),
    digest: createHash('sha256').update(manifest).digest('hex') }));
  await checkLargeHistory(browser);
  await checkRotatedReturn(browser);
  for (const [answers, winners] of cases) await check(browser, answers, winners);
} finally {
  await browser?.close();
  await site.close();
}
