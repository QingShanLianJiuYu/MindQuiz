import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source, ...extra] = process.argv.slice(2);
assert.ok(artifact && !extra.length, 'Usage: node tests/ci/product-report-return-browser.mjs <artifact> [source]');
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
const original = 'spirit-animal';
const target = 'happiness-source'; // Available in both catalogs, second recommendation in A.
const link = '.mq-related [data-test-id="' + target + '"]';

async function cardDetails(locator) {
  return locator.evaluate(async node => {
    const image = node.querySelector('img');
    if (image) await image.decode();
    return { text: node.innerText.replace(/\s+/g, ' '), art: image?.naturalWidth ? image.currentSrc : '' };
  });
}

async function checkRoute(page, id) {
  const url = id ? catalog + 'tests/' + id : catalog;
  await page.waitForURL(url);
  assert.equal(page.url(), url);
  const expected = id ? { mindquizCandidateRoute: {
    path: new URL(url).pathname, distance: id === original ? 1 : 2,
  } } : null;
  assert.deepEqual(await page.evaluate(() => history.state), expected);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
}

async function check(browser, scenario) {
  // A fresh page per route keeps reload independent of WebKit's multi-step history/reload bug.
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const modal = page.locator('#modal-content');
  const action = name => modal.locator('[data-action="' + name + '"]');
  const report = modal.locator('[data-result-key="fox"]');
  const back = modal.locator('[data-report-return]');
  const sourceLink = modal.locator(link);
  async function plainIntro(id) {
    await checkRoute(page, id);
    await action('start-test').waitFor();
    assert.equal(await back.count(), 0);
    assert.equal(await modal.locator('.mq-report-heading, [data-result-key]').count(), 0);
  }
  try {
    await page.goto(catalog);
    const opener = page.locator('.mq-test[data-test-id="' + original + '"]');
    if (scenario === 'catalog') {
      // Scrolling independently of keyboard focus must not leave the restored card offscreen.
      await opener.focus();
      assert.ok(await opener.evaluate(node => {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
        return document.activeElement === node && node.getBoundingClientRect().bottom <= 0;
      }), 'Expected the focused card to start above the viewport');
      await page.keyboard.press('Enter');
    } else await opener.press('Enter');
    await action('start-test').press('Enter');
    for (const letter of 'CDBADBBCAC') {
      await modal.locator('[data-option-id$="-' + letter + '"]').press('Enter');
      await action('next-question').press('Enter');
    }
    await report.waitFor();
    await checkRoute(page, original);
    const body = await report.textContent();
    assert.ok(body.includes('辅分') && body.includes('7 分'));
    if (scenario === 'share-refresh' || scenario === 'share-exit') {
      const depth = await page.evaluate(() => history.length);
      await action('candidate-share').press('Enter');
      await action('candidate-share-toggle').check();
      await checkRoute(page, original);
      await page.goBack();
      await report.waitFor();
      await checkRoute(page, original);
      assert.equal(await report.textContent(), body);
      assert.equal(await page.evaluate(() => history.length), depth);
      assert.ok(await action('candidate-share').evaluate(el => el === document.activeElement));
      if (scenario === 'share-exit') {
        await page.goBack();
        await modal.waitFor({ state: 'hidden' });
        await checkRoute(page);
        assert.ok(await opener.evaluate(node => document.activeElement === node));
        await page.goForward();
      } else {
        await page.reload();
      }
      await plainIntro(original);
      assert.equal(await modal.locator('.mq-share-preview').count(), 0);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ scenario, passed: true }));
      return;
    }
    if (scenario === 'focus-ring') {
      await page.setViewportSize({ width: 568, height: 320 });
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      const visibleRing = async control => {
        const box = await control.evaluate(async node => {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const rect = node.getBoundingClientRect();
          const panel = node.closest('#modal-content').getBoundingClientRect();
          const style = getComputedStyle(node);
          return {
            focused: node === document.activeElement && node.matches(':focus-visible'),
            hit: node.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)),
            ring: parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset),
            space: Math.min(rect.top - Math.max(0, panel.top), Math.min(innerHeight, panel.bottom) - rect.bottom,
              rect.left - Math.max(0, panel.left), Math.min(innerWidth, panel.right) - rect.right),
          };
        });
        assert.ok(box.focused && box.hit && box.ring > 0 && box.space >= box.ring, JSON.stringify(box));
        return box.space;
      };
      await action('candidate-share').press('Enter');
      await modal.locator('.mq-share-preview canvas').waitFor();
      await page.keyboard.press('Escape');
      await report.waitFor();
      const share = await visibleRing(action('candidate-share'));
      await sourceLink.press('Enter');
      await back.waitFor();
      await page.keyboard.press('Tab');
      const intro = await visibleRing(back);
      await page.keyboard.press('Tab');
      await visibleRing(action('start-test'));
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Enter');
      await report.waitFor();
      assert.equal(await report.textContent(), body);
      await checkRoute(page, original);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ scenario, share, intro, passed: true }));
      return;
    }
    if (scenario === 'short') {
      await page.setViewportSize({ width: 320, height: 568 });
      const id = internal ? 'twilight-station-story' : 'meeting-role';
      await modal.locator('.mq-related [data-test-id="' + id + '"]').press('Enter');
      await checkRoute(page, id);
      await page.evaluate(() => document.fonts.ready);
      for (const control of [back, action('start-test')]) {
        assert.ok(await control.evaluate(el => {
          const { top, bottom, left, width } = el.getBoundingClientRect();
          return top >= 0 && bottom <= innerHeight && el.closest('#modal-content').scrollTop === 0 &&
            [top + 2, bottom - 2].every(y => el.contains(document.elementFromPoint(left + width / 2, y)));
        }), 'Preview actions must be fully reachable on a short screen');
      }
      await page.keyboard.press('Tab');
      assert.ok(await back.evaluate(node => document.activeElement === node));
      await page.keyboard.press('Tab');
      assert.ok(await action('start-test').evaluate(node => document.activeElement === node));
      await page.keyboard.press('Enter');
      await modal.locator('[data-quiz-current]').waitFor();
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ scenario, passed: true }));
      return;
    }
    const expanded = () => modal.locator('details').evaluateAll(rows =>
      rows.map(row => [row.className, row.open]));
    const returning = ['button', 'back', 'escape'].includes(scenario);
    async function escapePreview(trigger) {
      await page.keyboard.down('Escape');
      await trigger.waitFor();
      await page.keyboard.down('Escape'); // Key repeat after replacing the preview.
      await page.keyboard.up('Escape');
      assert.ok(await trigger.evaluate(node => document.activeElement === node));
    }
    let reading;
    if (returning) {
      await report.locator('.mq-breakdown summary').press('Enter');
      await modal.locator('.mq-versions summary').press('Enter');
      reading = await expanded();
      assert.deepEqual(reading.filter(([, open]) => open).map(([name]) => name), ['mq-breakdown', 'mq-versions']);
      await action('candidate-share').press('Enter');
      await action('candidate-share-toggle').press('Space');
      assert.ok(await action('candidate-share-toggle').isChecked());
      await checkRoute(page, original);
      if (scenario === 'back') await page.goBack();
      else if (scenario === 'escape') await escapePreview(action('candidate-share'));
      else await action('candidate-share-back').press('Enter');
      await report.waitFor();
      await checkRoute(page, original);
      assert.equal(await report.textContent(), body);
      assert.ok(await action('candidate-share').evaluate(node => document.activeElement === node));
      assert.deepEqual(await expanded(), reading, 'preserve only open sections after share');
      await action('candidate-share').press('Enter');
      assert.equal(await action('candidate-share-toggle').isChecked(), false);
      await action('candidate-share-back').press('Enter');
      await report.locator('.mq-breakdown summary').press('Enter');
      reading = await expanded();
      assert.deepEqual(reading.filter(([, open]) => open).map(([name]) => name), ['mq-versions']);
    }
    const card = await cardDetails(sourceLink);
    await sourceLink.press('Enter');
    await action('start-test').waitFor();
    await checkRoute(page, target);
    assert.equal(await back.count(), 1, 'Missing way back to the current report');
    assert.equal(await back.innerText(), '返回上一份报告');
    assert.equal(await report.count(), 0);
    const intro = await cardDetails(modal.locator('.mq-intro-grid'));
    for (const phrase of ['你的幸福感来源于什么？', '过去两周', '6 题', '约 2 分钟']) {
      assert.ok(card.text.includes(phrase) && intro.text.includes(phrase), 'Preview mismatch: ' + phrase);
    }
    assert.ok(card.art && card.art === intro.art, 'Missing or inconsistent artwork');

    if (returning) {
      if (scenario === 'button') await back.click();
      else if (scenario === 'escape') await escapePreview(sourceLink);
      else await page.goBack();
      await report.waitFor();
      await checkRoute(page, original);
      assert.deepEqual(await expanded(), reading, 'remember intentional collapse after a recommendation');
      assert.ok((await report.textContent()) === body, 'Report body changed');
      assert.deepEqual(await cardDetails(sourceLink), card);
      assert.equal(await back.count(), 0);
      assert.ok(await sourceLink.evaluate(node => {
        const { top, bottom } = node.getBoundingClientRect();
        return document.activeElement === node && top >= 0 && bottom <= innerHeight;
      }), 'Expected focus on the visible recommendation');
      await page.keyboard.press('Tab');
      assert.ok(await sourceLink.evaluate(node =>
        node.nextElementSibling === document.activeElement && !document.activeElement.disabled));
      if (scenario === 'escape') {
        await page.keyboard.press('Escape');
        await modal.waitFor({ state: 'hidden' });
        await checkRoute(page);
        assert.ok(await opener.evaluate(node => document.activeElement === node));
      } else {
        await page.goForward();
        await plainIntro(target);
      }
    } else if (scenario === 'catalog') {
      await action('close-modal').first().click();
      await modal.waitFor({ state: 'hidden' });
      await checkRoute(page);
      assert.ok(await opener.evaluate(node => {
        const { top, bottom, left, right } = node.getBoundingClientRect();
        return document.activeElement === node && top >= 0 && bottom <= innerHeight &&
          left >= 0 && right <= innerWidth && node.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
      }), 'Expected focus on the fully visible and clickable original catalog card');
      await page.goForward();
      await plainIntro(original);
      await page.goForward();
      await plainIntro(target);
    } else {
      if (scenario === 'start') {
        await action('start-test').press('Enter');
        await modal.locator('[data-quiz-current]').waitFor();
      } else {
        const covers = new Set();
        page.on('request', request => {
          if (request.url().endsWith('.webp')) covers.add(new URL(request.url()).pathname);
        });
        await page.addInitScript(() => {
          const observer = new MutationObserver(() => {
            const dialog = document.querySelector('#test-modal:not(.hidden)');
            if (!dialog || document.getElementById('mq-candidate-boot')) return;
            observer.disconnect();
            window.initialOpacity = getComputedStyle(dialog).opacity;
          });
          observer.observe(document, { childList: true, subtree: true });
        });
        await page.reload();
        await plainIntro(target);
        assert.equal(await page.evaluate(() => window.initialOpacity), '1');
        await modal.locator('.mq-intro-art img').evaluate(image => image.decode());
        const images = page.locator('#test-cards-grid .mq-card-art img');
        assert.equal(await images.count(), internal ? 12 : 5);
        assert.equal(await page.locator('#test-cards-grid .mq-card-art img[src]').count(), 0);
        assert.deepEqual([...covers], ['/assets/p02-r02/everyday.webp']);
      }
      await page.goBack();
      await plainIntro(original);
      if (scenario === 'reload') {
        await page.keyboard.press('Escape');
        await modal.waitFor({ state: 'hidden' });
        await checkRoute(page);
        await page.waitForFunction(isInternal => {
          const images = [...document.querySelectorAll('#test-cards-grid .mq-card-art img')];
          if (images.length !== (isInternal ? 12 : 5)) return false;
          const expected = isInternal ? images.filter(img => {
            const box = img.getBoundingClientRect();
            return box.bottom > 0 && box.top < innerHeight;
          }) : images;
          return expected.length > 0 && expected.every(img => img.naturalWidth > 0);
        }, internal);
      }
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ scenario, passed: true }));
  } finally {
    await page.close();
  }
}

// An address opened directly has no preceding in-app catalog entry.
// History navigation alone must never re-create the role card or report.
async function directShare(browser, reload) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 } });
  page.setDefaultTimeout(6000);
  const url = catalog + 'tests/' + original;
  const modal = page.locator('#modal-content');
  const action = name => modal.locator('[data-action="' + name + '"]');
  const state = async () => {
    assert.equal(page.url(), url);
    assert.deepEqual(await page.evaluate(() => [history.state, localStorage.length, sessionStorage.length]), [null, 0, 0]);
  };
  try {
    await page.goto(url);
    await action('start-test').press('Enter');
    for (const letter of 'CDBADBBCAC') {
      await modal.locator('[data-option-id$="-' + letter + '"]').press('Enter');
      await action('next-question').press('Enter');
    }
    await action('candidate-share').press('Enter');
    await action('candidate-share-toggle').check();
    await state();
    if (reload) await page.reload();
    else {
      await page.goBack();
      await modal.locator('[data-result-key="fox"]').waitFor();
      assert.ok(await action('candidate-share').evaluate(el => el === document.activeElement));
      await state();
      await page.goForward();
    }
    await action('start-test').waitFor();
    await state();
    assert.equal(await modal.locator('[data-result-key], .mq-share-preview').count(), 0);
    console.log(JSON.stringify({ scenario: reload ? 'share-reload' : 'share-forward', passed: true }));
  } finally {
    await page.close();
  }
}

// The same tie combines wishes with secondary recall on one side and
// direct recall with secondary wishes on the other. Check each jump.
async function reflectionJumps(browser) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(9000);
  const modal = page.locator('#modal-content');
  try {
    await page.goto(catalog + 'tests/happiness-source');
    await modal.locator('[data-action=start-test]').press('Enter');
    for (const key of '344134') {
      await page.keyboard.press(key);
      await modal.locator('[data-action=next-question]').press('Enter');
    }
    const jump = key => modal.locator('[data-action="candidate-report-jump"][data-winner-key="' + key + '"]');
    await jump('relational').waitFor();
    assert.equal(await modal.locator('.mq-tie-score').innerText(), '2 个方向各得 8 分');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.evaluate(() => document.fonts.ready);
    for (const key of ['relational', 'serenity']) {
      const card = modal.locator('[data-result-key="' + key + '"]');
      assert.match(await card.locator('.mq-score-note').innerText(), /的 8 分/);
      await jump(key).press('Enter');
      await card.locator('[data-result-heading]:focus').waitFor();
      const note = card.locator('.mq-preference-note');
      const heading = await card.locator('[data-report-block=example] h4').innerText();
      if (key === 'relational') {
        assert.match(await note.innerText(), /主分来自.*回忆题.*辅分/);
        assert.equal(heading, '想象一个你期待的片段');
        const bounds = await card.evaluate(async element => {
          await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
          return {
            top: element.querySelector('[data-result-heading]').getBoundingClientRect().top,
            bottom: element.querySelector('.mq-preference-note').getBoundingClientRect().bottom,
            height: innerHeight,
          };
        });
        assert.ok(bounds.top >= 0 && bounds.bottom <= bounds.height, JSON.stringify(bounds));
        console.log(JSON.stringify({ scenario: 'secondary-recall-jump', ...bounds, passed: true }));
      } else {
        assert.equal(await note.count(), 0);
        assert.equal(heading, '回看一个近期片段');
      }
      await card.locator('[data-action=candidate-report-top]').press('Enter');
    }
    const find = modal.locator('[data-action=candidate-find-action]');
    assert.equal(await find.count(), 1);
    await modal.locator('[data-action=candidate-find-action][data-winner-key=relational]').press('Enter');
    const entry = modal.locator('[data-result-key=relational]');
    await entry.locator('.mq-action-note > p:focus').waitFor();
    await page.keyboard.press('Tab');
    await entry.locator('[data-action=candidate-copy-action]:focus').waitFor();
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    assert.equal(await modal.locator('.mq-share-preview').count(), 0);
    console.log(JSON.stringify({ reflectionJumps: '344134', scores: [8, 8], suggestion: 'relational' }));
  } finally { await page.close(); }
}

async function reverseFromReport(browser) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(9000);
  const modal = page.locator('#modal-content');
  const action = name => modal.locator('[data-action="' + name + '"]');
  async function reverseTo(target, message) {
    await page.keyboard.press('Shift+Tab');
    assert.ok(await target.evaluate(node => {
      const rect = node.getBoundingClientRect();
      return document.activeElement === node && rect.top >= 0 && rect.bottom <= innerHeight;
    }), message);
  }
  try {
    await page.goto(catalog + 'tests/meeting-role');
    await action('start-test').press('Enter');
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('1');
      await action('next-question').press('Enter');
    }
    const jumps = action('candidate-report-jump');
    await jumps.first().waitFor();
    assert.equal(await jumps.count(), 5);
    await jumps.first().press('Enter');
    await modal.locator('[data-result-key=framing] [data-result-heading]:focus').waitFor();
    await reverseTo(jumps.last(), 'reverse from first result reaches the last jump link');
    await action('candidate-save').press('Enter');
    await modal.locator('.mq-report-tools [role=status]:focus').waitFor();
    await reverseTo(action('candidate-share'), 'reverse from saved status skips disabled Save');
    await action('close-modal').first().focus();
    await reverseTo(action('close-modal').last(), 'first control still wraps to last');
    await page.keyboard.press('Tab');
    assert.ok(await action('close-modal').first().evaluate(node => document.activeElement === node));
    console.log(JSON.stringify({ scenario: 'reverse-from-report', passed: true }));
  } finally { await page.close(); }
}

let browser;
try {
  browser = await engine.launch({ executablePath });
  console.log(JSON.stringify({ scope: internal ? 'C' : 'A', engine: engine.name(), version: browser.version(),
    digest: createHash('sha256').update(manifest).digest('hex') }));
  await directShare(browser, false);
  await directShare(browser, true);
  await reflectionJumps(browser);
  await reverseFromReport(browser);
  for (const scenario of ['focus-ring', 'share-refresh', 'share-exit', 'escape', 'button', 'back', 'catalog', 'start', 'reload', 'short']) await check(browser, scenario);
} finally {
  await browser?.close();
  await site.close();
}
