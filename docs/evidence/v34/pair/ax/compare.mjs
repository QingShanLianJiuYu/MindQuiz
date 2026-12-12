import assert from 'node:assert/strict';
import { createHash, randomInt } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(process.env.QA_BROWSER_DIR ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = require('playwright');
const { startContentPractice } = await import(pathToFileURL(resolve(process.argv[2], 'scripts/serve-content-practice.mjs')));
const site = await startContentPractice({ profile: 'pair-turn' });
const moduleURL = site.origin + '/js/productPairTurn.js';
const sha = s => createHash('sha256').update(s).digest('hex');
const log = row => console.log(JSON.stringify(row));
const action = (page, key) => page.locator('[data-action="' + key + '"]');
const phase = page => page.locator('main').getAttribute('data-phase');

async function tree(browser, version, source) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  if (version === 'before') await page.route(moduleURL, route => route.fulfill({ contentType: 'text/javascript', body: source }));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Accessibility.enable');
  await page.goto(site.url);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await page.locator('[data-card]').first().press('Enter');
  const labels = await page.locator('[data-option]').allInnerTexts();
  const question = await page.locator('h1').innerText();
  for (const stage of ['answer', 'pass', 'guess', 'ready']) {
    assert.equal(await phase(page), stage);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const has = (n, name) => n.properties?.some(p => p.name === name && String(p.value.value) === 'true');
    const h = nodes.find(n => n.role.value === 'heading' && has(n, 'focused'));
    assert.ok(h);
    const description = h.description?.value ?? null;
    const handoff = stage === 'pass' || stage === 'ready';
    const expected = await page.locator(handoff ? '.pair-lead' : '.pair-turn').innerText();
    assert.ok(description === (version === 'before' ? null : expected));
    const row = { version, stage, focused: h.role.value, description };
    if (handoff) {
      const content = JSON.stringify(nodes) + await page.locator('body').innerHTML();
      row.containsOptionText = labels.some(s => content.includes(s));
      row.pressedCount = nodes.filter(n => has(n, 'pressed')).length;
      row.optionOrResultNodes = await page.locator('[data-option],[data-picked],[data-guessed]').count();
      assert.ok(!row.containsOptionText && !row.pressedCount && !row.optionOrResultNodes);
    } else assert.equal(h.name.value, question);
    log(row);
    if (!handoff) {
      await page.locator('[data-option]').nth(randomInt(labels.length)).press('Space');
      await action(page, 'confirm').press('Enter');
    } else if (stage === 'pass') await action(page, 'take').press('Enter');
  }
  await page.close();
}

async function repeat(browser, engine) {
  const page = await browser.newPage({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  for (const [width,height] of [[320,568],[360,640],[375,667],[390,844],[412,915],[768,1024],[1024,768]]) {
    await page.setViewportSize({ width, height });
    await page.goto(site.url);
    await page.locator('[data-card]').first().tap();
    for (const stage of ['answer', 'guess']) {
      assert.equal(await phase(page), stage);
      const options = page.locator('[data-option]');
      await options.nth(randomInt(await options.count())).tap();
      if (stage === 'answer') {
        await action(page, 'confirm').tap();
        await action(page, 'take').tap();
      }
    }
    const confirm = action(page, 'confirm');
    await confirm.scrollIntoViewIfNeeded();
    const b = await confirm.boundingBox();
    const tap = () => page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await tap();
    const first = await phase(page);
    await tap();
    const second = await phase(page);
    log({ version: 'after', engine, width, height, first, second });
    assert.ok(first === 'ready' && second === 'ready');
  }
  await page.close();
}

try {
  const after = await (await fetch(moduleURL)).text();
  const before = after.replaceAll(' aria-describedby="pair-description"', '').replaceAll(' id="pair-description"', '');
  assert.equal(sha(before), 'f31e4b250d07fc928eb4f137e0bd708947a0d4ad51014a22367ed6453b60f987');
  log({ before: sha(before), after: sha(after) });
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      log({ engine: engine.name(), version: browser.version() });
      if (engine === chromium) {
        await tree(browser, 'before', before);
        await tree(browser, 'after', after);
      }
      await repeat(browser, engine.name());
    } finally { await browser.close(); }
  }
} finally { await site.close(); }
