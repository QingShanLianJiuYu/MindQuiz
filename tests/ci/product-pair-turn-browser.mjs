import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { candidateTopic } from '../../js/productArt.js';
import { listCandidateTests } from '../../js/productContent.js';
import { startContentPractice } from '../../scripts/serve-content-practice.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const tests = listCandidateTests();
assert.equal(tests.length, 5);
const covers = tests.map(test => '/assets/' + candidateTopic(test.id).cover.split('/assets/').at(-1));

async function exercise(browser, site, { width, height, scale, keyboard, cards }) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: !keyboard, isMobile: !keyboard });
  context.setDefaultTimeout(4000);
  try {
    const errors = [];
    // WebKit reports cover revalidation on reload as "ping". Check the exact GET URLs.
    const allowed = new Set([site.url, ...[
      '/assets/p02-r03/brand-favicon.svg', ...covers, '/css/style.css', '/css/product-candidate.css',
      '/css/product-brand.css', '/css/product-pair-turn.css', '/js/content-practice-entry.js',
      '/js/productBrand.js', '/js/productPairTurn.js', '/js/pairPrompts.js',
    ].map(path => site.origin + path)]);
    await context.route('**/*', route => {
      const request = route.request();
      if (allowed.has(request.url()) && request.method() === 'GET') return route.continue();
      errors.push('Unexpected request: ' + request.resourceType());
      return route.abort();
    });
    // Detect writes even if a reset or reload subsequently removes the data.
    await context.exposeBinding('recordPairWrite', (_, method) => errors.push(method));
    await context.addInitScript(() => {
      for (const method of ['setItem', 'removeItem', 'clear']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (...args) {
          void window.recordPairWrite(method);
          return Reflect.apply(original, this, args);
        };
      }
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('framenavigated', frame => {
      if (frame.url() !== site.url && frame.url() !== 'about:blank') errors.push('Unexpected navigation');
    });
    const response = await page.goto(site.url);
    assert.equal(response.status(), 200);
    assert.match(response.headers()['content-security-policy'], /connect-src 'none'/);
    await page.evaluate(percent => { document.documentElement.style.fontSize = percent + '%'; }, scale);
    const root = page.locator('main');
    const action = name => root.locator('[data-action="' + name + '"]');
    const reset = action('reset').last();
    const options = root.locator('button[data-option]');
    const topics = root.locator('button[data-card]');
    const results = root.locator('[data-picked], [data-guessed]');

    async function phase(name) {
      await page.locator('main[data-phase="' + name + '"]').waitFor();
      assert.equal(page.url(), site.url);
      assert.deepEqual(await page.evaluate(() => [
        innerWidth, document.documentElement.scrollWidth, localStorage.length, sessionStorage.length,
      ]), [width, width, 0, 0], name);
      const description = await root.locator('h1').evaluate(node =>
        document.getElementById(node.getAttribute('aria-describedby'))?.textContent);
      assert.ok(description, name);
      if (name === 'answer') assert.equal(description, '第一位 · 选你的答案');
      if (name === 'guess') assert.equal(description, '第二位 · 猜朋友选了什么');
      if (name !== 'reveal') assert.equal(await results.count(), 0);
      if (name !== 'answer' && name !== 'guess') assert.equal(await options.count(), 0);
      if (name === 'choose') assert.equal(await topics.count(), tests.length);
      else {
        assert.ok(await reset.isVisible());
        assert.ok(await root.locator('h1').evaluate(node => node === document.activeElement), name);
      }
    }

    async function activate(target, key = 'Enter') {
      if (!keyboard) return target.tap();
      for (let i = 0; i < 12; i++) {
        if (await target.evaluate(node => node === document.activeElement)) {
          assert.ok(await target.evaluate(node => node.matches(':focus-visible')));
          return page.keyboard.press(key);
        }
        await page.keyboard.press('Tab');
      }
      assert.fail('Cannot reach ' + target + ' with Tab');
    }

    async function play(index, stop = 'reveal') {
      const question = tests[index].questions[0];
      const labels = question.options.map(option => option.text);
      const answer = index % labels.length;
      const guess = index % 2 ? (answer + 1) % labels.length : answer;
      await activate(topics.nth(index));
      for (const [stage, pick, handoff] of [['answer', answer, 'pass'], ['guess', guess, 'ready']]) {
        if (stage === 'guess') await activate(action('take'));
        await phase(stage);
        assert.ok((await root.innerText()).includes(question.question));
        const texts = await options.allInnerTexts();
        assert.equal(texts.length, labels.length);
        assert.ok(texts.every((text, i) => text.includes(labels[i])), 'Option order changed');
        assert.equal(await options.first().evaluate(node => getComputedStyle(node).fontSize), 16 * scale / 100 + 'px');
        assert.ok(await action('confirm').isDisabled());
        const pressed = () => options.evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-pressed')));
        assert.deepEqual(await pressed(), labels.map(() => 'false'));
        for (const choice of [(pick + 1) % labels.length, pick]) {
          await activate(options.nth(choice), 'Space');
          assert.equal(await root.getAttribute('data-phase'), stage);
          assert.deepEqual(await pressed(), labels.map((_, i) => String(i === choice)));
        }
        if (stop === stage) return;
        await activate(action('confirm'));
        await phase(handoff);
        const markup = await page.locator('body').innerHTML();
        assert.ok(labels.every(label => !markup.includes(label)), 'An answer remains in the handoff DOM');
        if (stop === handoff) return;
      }
      await activate(action('reveal'));
      await phase('reveal');
      assert.equal((await root.locator('h1').innerText()).includes('猜中了'), answer === guess);
      assert.ok((await root.locator('[data-picked]').innerText()).includes(labels[answer]));
      assert.ok((await root.locator('[data-guessed]').innerText()).includes(labels[guess]));
    }

    await phase('choose');
    assert.deepEqual(await topics.evaluateAll(nodes => nodes.map(node => node.dataset.topic)), tests.map(test => test.id));
    assert.deepEqual(await topics.locator('img').evaluateAll(nodes => nodes.map(node => node.getAttribute('src'))), covers);
    assert.ok(await topics.evaluateAll(nodes => nodes.every(node => node.querySelector('img')?.naturalWidth > 0)));
    for (const index of cards) {
      await play(index);
      await activate(reset);
      await phase('choose');
    }
    if (keyboard) {
      for (const stop of ['answer', 'pass', 'guess', 'ready']) {
        await play(0, stop);
        await activate(reset);
        await phase('choose');
      }
      await play(1);
      await page.goto('about:blank');
      await page.goBack();
      await phase('choose');
    }
    await play(1, keyboard ? 'reveal' : 'ready');
    await page.reload();
    await phase('choose');
    assert.deepEqual(await page.evaluate(async () => [await indexedDB.databases(), await caches.keys()]), [[], []]);
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ engine: engine.name(), width, height, scale, keyboard, topics: cards.length,
      clearedOn: keyboard ? ['reset', 'reload', 'back'] : ['reset', 'reload'] }));
  } finally {
    await context.close();
  }
}

const site = await startContentPractice({ profile: 'pair-turn' });
let browser;
try {
  assert.equal(site.url, 'http://127.0.0.1:' + new URL(site.origin).port + '/candidate/research/pair-turn/');
  browser = await engine.launch({ executablePath });
  await exercise(browser, site, { width: 320, height: 568, scale: 100, keyboard: false, cards: [0, 1, 2, 3, 4] });
  await exercise(browser, site, { width: 320, height: 568, scale: 200, keyboard: false, cards: [0, 3, 4] });
  await exercise(browser, site, { width: 1280, height: 800, scale: 100, keyboard: true, cards: [1, 4] });
} finally {
  await browser?.close();
  await site.close();
}
