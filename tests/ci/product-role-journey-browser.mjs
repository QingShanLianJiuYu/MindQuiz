import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source, ...extra] = process.argv.slice(2);
assert.ok(artifact && !extra.length, 'Usage: node tests/ci/product-role-journey-browser.mjs <artifact> [source]');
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

// Fixed score and evidence expectations from the option weights, independent of the report renderer.
const cases = [
  ['CDBADBBCAC', ['fox'], 'fox', 7, ['A-06-B', 'A-07-B']],
  ['AAAAAACDCB', ['dolphin'], 'dolphin', 8, ['A-02-A', 'A-10-B']],
  ['AAAAAAAACB', ['owl', 'dolphin', 'lion'], 'dolphin', 8, ['A-02-A', 'A-10-B']],
];

const points = {
  fox: [['A-06-B', '辅分 +2'], ['A-07-B', '辅分 +2'], ['A-04-A', '辅分 +1'], ['A-05-D', '辅分 +1'], ['A-10-C', '辅分 +1']],
  dolphin: [['A-02-A', '辅分 +2'], ['A-03-A', '辅分 +2'], ['A-09-C', '辅分 +2'], ['A-10-B', '主分 +2']],
};

async function firstScreen(locator) {
  assert.equal(await locator.count(), 1);
  assert.ok(await locator.isVisible());
  const box = await locator.evaluate(node => {
    const { left, right, top, bottom } = node.getBoundingClientRect();
    const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
    return { left, right, top, bottom, width: innerWidth, height: innerHeight, hit: node.contains(hit) };
  });
  assert.ok(box.hit && box.top >= 0 && box.left >= 0 && box.bottom <= box.height && box.right <= box.width,
    locator + ' outside first screen or obscured ' + JSON.stringify(box));
  return box;
}

// Download while the first render is held. A second render would see a
// different decode outcome and could export artwork absent from the preview.
async function downloadDuringPreview(page, toggle, download) {
  await page.evaluate(() => {
    const decode = HTMLImageElement.prototype.decode;
    const gate = window.foxPreview = { calls: 0 };
    const hold = new Promise(resolve => { gate.release = resolve; });
    HTMLImageElement.prototype.decode = async function () {
      if (!this.src.endsWith('/assets/p02-r02/fox.webp')) return decode.call(this);
      const first = ++gate.calls === 1;
      await decode.call(this);
      if (first) {
        await hold;
        HTMLImageElement.prototype.decode = decode;
        throw new DOMException('First fox image unavailable', 'EncodingError');
      }
    };
  });
  await toggle.press('Space');
  await page.waitForFunction(() => window.foxPreview.calls > 0);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    (async () => {
      await download.press('Enter');
      await page.evaluate(() => window.foxPreview.release());
    })(),
  ]);
  assert.equal(file.suggestedFilename(), '心测-角色卡-灵魂动物.png');
  const canvas = page.locator('.mq-share-preview canvas[data-card-variant="role"][data-card-art-fallback]');
  await canvas.waitFor();
  const bytes = await readFile(await file.path());
  const visible = await canvas.evaluate(node => node.toDataURL().split(',')[1]);
  const digest = data => createHash('sha256').update(data).digest('hex');
  assert.equal(digest(bytes), digest(Buffer.from(visible, 'base64')));
  assert.equal(await page.evaluate(() => window.foxPreview.calls), 1);
  console.log(JSON.stringify({ pendingPreview: 'fox', fallback: true, png: digest(bytes) }));
}

async function journey(browser, viewport) {
  const touch = viewport.width === 320;
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const action = name => page.locator('[data-action="' + name + '"]');
  const press = locator => touch ? locator.tap() : locator.click();
  const share = action('candidate-share');
  const toggle = action('candidate-share-toggle');
  async function preview(optedIn) {
    const canvas = page.locator('.mq-share-preview canvas[data-card-variant="' + (optedIn ? 'role' : 'invite') + '"]');
    await canvas.waitFor();
    assert.equal(await toggle.isChecked(), optedIn);
    const label = await canvas.getAttribute('aria-label');
    const caption = await page.locator('.mq-share-preview figcaption').innerText();
    for (const text of [label, caption]) {
      assert.match(text, /如果我们在森林里迷了路，你会先做什么？/);
      assert.doesNotMatch(text, /先试另一条路|加分|辅分|主分|7 分|智囊团|冷场/);
      if (optedIn) assert.match(text, /狐狸/);
      else {
        assert.doesNotMatch(text, /狐狸|海豚|猫头鹰|狮子|狼|鹰|熊|鹿|豹|蝴蝶|龟|蛇|先试另一条路/);
      }
    }
    return createHash('sha256').update(await canvas.evaluate(node => node.toDataURL())).digest('hex');
  }

  try {
    await page.goto(site.origin + '/candidate/');
    const card = page.locator('[data-action="open-intro"][data-test-id="spirit-animal"]');
    assert.match(await card.innerText(), /森林/);
    await press(card);
    await page.waitForURL(site.origin + '/candidate/tests/spirit-animal');
    const reports = [];
    let headline, button;
    for (const [answers, winners, key, score, expectedIds] of cases) {
      const selected = new Map();
      await press(action(reports.length ? 'restart-test' : 'start-test'));
      for (const [index, letter] of [...answers].entries()) {
        const id = 'A-' + String(index + 1).padStart(2, '0') + '-' + letter;
        const option = page.locator('[data-action="select-option"][data-option-id="' + id + '"]');
        selected.set(id, await option.locator('span:last-child').textContent());
        await press(option);
        await press(action('next-question'));
      }
      const role = page.locator('[data-result-key="' + key + '"]');
      await role.waitFor();
      assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes =>
        nodes.map(node => node.dataset.resultKey)), winners);
      const evidence = role.locator('.mq-evidence-list li');
      const ids = await evidence.evaluateAll(nodes => nodes.map(node => node.dataset.optionId));
      assert.deepEqual(ids, expectedIds);
      assert.deepEqual(await evidence.locator('strong').allTextContents(), ids.map(id => selected.get(id)));
      const note = await role.locator('.mq-score-note').innerText();
      assert.match(note, new RegExp('(?:^|[^0-9])' + score + '\\s*分'));
      if (key === 'fox') {
        assert.match(note, /辅分/);
        assert.equal(await page.locator('.mq-report-heading h2').innerText(), '狐狸');
        await firstScreen(page.locator('.mq-report-heading h2'));
        const title = page.locator('.mq-report-heading .mq-result-headline');
        assert.equal(await title.innerText(), '先试另一条路');
        headline = await firstScreen(title);
        assert.equal(await share.innerText(), '预览邀请卡');
        button = await firstScreen(share);
        await press(share);
        const invite = await preview(false);
        await press(toggle);
        assert.notEqual(await preview(true), invite);
        await press(action('candidate-share-back'));
        assert.ok(await share.evaluate(node => node === document.activeElement));
        await press(share);
        assert.equal(await preview(false), invite);
        if (!touch) await downloadDuringPreview(page, toggle, action('candidate-download'));
        await press(action('candidate-share-back'));
      }
      if (winners.length > 1) {
        const jump = action('candidate-report-actions');
        assert.equal(await jump.innerText(), '跳到分享与保存');
        await jump.press('Enter');
        await firstScreen(share);
        assert.ok(await share.evaluate(node => node === document.activeElement));
        assert.equal(await page.locator('.mq-share-preview').count(), 0);
        assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
      }
      const rows = role.locator('.mq-breakdown li');
      assert.ok(await rows.first().isHidden());
      await press(role.locator('.mq-breakdown summary'));
      await rows.first().waitFor();
      const weights = await rows.locator('b').allTextContents();
      assert.deepEqual(weights, points[key].map(([, weight]) => weight));
      assert.deepEqual(await rows.locator('span').allTextContents(), points[key].map(([id]) => selected.get(id)));
      reports.push({ answers, winners, ids, note, weights });
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    console.log(JSON.stringify({ engine: engine.name(), version: browser.version(), viewport, touch,
      scope: internal ? 'C' : 'A', manifest: createHash('sha256').update(manifest).digest('hex'),
      headline, button, reports, preview: ['invite', 'role', 'focus restored', 'invite'] }));
  } finally {
    await page.close();
  }
}

async function largeShare(browser) {
  const page = await browser.newPage({ viewport: { width: 568, height: 320 }, hasTouch: true, reducedMotion: 'reduce' });
  const action = name => page.locator('[data-action="' + name + '"]');
  const download = action('candidate-download');
  const toggle = action('candidate-share-toggle');
  const key = stroke => page.keyboard.press(stroke);
  try {
    await page.goto(site.origin + '/candidate/tests/spirit-animal/');
    await action('start-test').press('Enter');
    for (const digit of '3443422143') {
      await key(digit);
      await action('next-question').press('Enter');
    }
    await action('candidate-share').waitFor();
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await action('candidate-report-actions').press('Enter');
    await key('Enter');
    await page.locator('canvas[data-card-variant="invite"]').waitFor();
    await key('Tab');
    // Tab can leave the checkbox just above the bottom edge. A repeated
    // press must not land on a download button moved by the first tap.
    const downloads = [];
    page.on('download', item => downloads.push(item.suggestedFilename()));
    for (const pointer of [page.mouse, page.touchscreen]) {
      const { x, y, width, height } = await toggle.boundingBox();
      const point = [Math.round(x + width / 2), Math.round(y + height / 2)];
      const tap = () => pointer === page.mouse ? pointer.click(...point) : pointer.tap(...point);
      await tap();
      assert.ok(await toggle.isChecked());
      assert.ok(await toggle.evaluate((node, [x, y]) => document.elementFromPoint(x, y) === node, point),
        'The checkbox must stay at the original pointer position');
      await tap();
      assert.equal(await toggle.isChecked(), false);
      await page.locator('canvas[data-card-variant="invite"]').waitFor();
    }
    assert.deepEqual(downloads, []);
    await key('Space');
    const scope = page.locator('#mq-share-scope');
    await page.locator('canvas[data-card-variant="tie"]').waitFor();
    assert.match(await scope.innerText(), /将加入全部 9 个并列角色/);
    await firstScreen(page.locator('.mq-share-select'));
    await firstScreen(scope);
    await firstScreen(download);
    await key('Tab');
    await firstScreen(scope);
    assert.ok(await download.evaluate(node => node === document.activeElement));
    await key('Shift+Tab');
    await key('Space');
    assert.equal(await toggle.isChecked(), false);
    assert.equal(await scope.count(), 0);
    await firstScreen(download);
    await key('Tab');
    const canvas = page.locator('canvas[data-card-variant="invite"]');
    await canvas.evaluate(node => {
      node.toBlob = callback => { delete node.toBlob; requestAnimationFrame(() => callback(null)); };
    });
    await key('Enter');
    const status = page.locator('[data-candidate-download-feedback] [role=status]');
    await status.filter({ hasText: '重试' }).waitFor();
    await firstScreen(download);
    await firstScreen(status);
    assert.ok(await download.evaluate(node => node === document.activeElement));
    console.log(JSON.stringify({ scenario: 'large-share', roles: 9, withdrawn: true, failureInView: true }));
  } finally {
    await page.close();
  }
}

// Measure each actual preview target, return, then scroll the report so
// the same coordinates open the preview. No special layout or fake input.
async function repeatedShare(browser, touch, role) {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 },
    hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  const modal = page.locator('#modal-content');
  const action = key => modal.locator('[data-action="' + key + '"]');
  const share = action('candidate-share');
  const toggle = action('candidate-share-toggle');
  const downloads = [];
  page.on('download', item => downloads.push(item.suggestedFilename()));
  try {
    const id = role ? 'spirit-animal' : 'happiness-source';
    await page.goto(site.origin + '/candidate/tests/' + id);
    await action('start-test').press('Enter');
    for (const choice of role ? '3421422313' : '344134') {
      await modal.locator('[data-option-index="' + (choice - 1) + '"]').press('Enter');
      await action('next-question').press('Enter');
    }
    await page.evaluate(() => {
      for (const type of ['pointerdown', 'click']) document.addEventListener(type, event => {
        if (!event.isTrusted || !window.shareTrace) return;
        const target = event.target.closest('[data-action]')?.dataset.action || event.target.tagName;
        window.shareTrace.push({ type, target, at: event.timeStamp, pointer: event.pointerType,
          x: event.clientX, y: event.clientY, detail: event.detail });
      }, true);
    });
    for (const target of role ? ['LABEL', 'candidate-share-toggle'] : ['candidate-download']) {
      await share.press('Enter');
      await modal.locator('.mq-share-preview canvas').waitFor();
      const box = await (target === 'LABEL' ? modal.locator('.mq-share-select') : action(target)).boundingBox();
      await action('candidate-share-back').press('Enter');
      const y = Math.round(box.y + box.height / 2);
      const x = await share.evaluate((el, { y, box }) => {
        const panel = el.closest('#modal-content');
        const rect = el.getBoundingClientRect();
        panel.scrollTop += rect.top + rect.height / 2 - y;
        const left = Math.max(rect.left, box.x);
        const right = Math.min(rect.right, box.x + box.width);
        window.shareTrace = [];
        return Math.round((left + right) / 2);
      }, { y, box });
      const press = () => touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
      if (touch) {
        await press();
        await press();
      } else await page.mouse.dblclick(x, y);
      await modal.locator('.mq-share-preview canvas').waitFor();
      const trace = await page.evaluate(() => ({
        presses: window.shareTrace, focused: document.activeElement?.dataset.action || document.activeElement?.tagName,
      }));
      console.log(JSON.stringify({ sharePair: target, touch, ...trace }));
      const clicks = trace.presses.filter(event => event.type === 'click');
      assert.deepEqual(clicks.map(event => event.target), ['candidate-share', target]);
      assert.ok(await modal.locator('[data-quiz-heading]').evaluate(el => document.activeElement === el));
      await page.keyboard.press('Enter');
      await page.waitForTimeout(550); // Beyond the 500 ms repeated-press window.
      assert.deepEqual(downloads, []);
      if (role) {
        assert.equal(await toggle.isChecked(), false);
        await press();
        assert.equal(await toggle.isChecked(), true);
        await toggle.press('Space');
        assert.equal(await toggle.isChecked(), false);
      } else {
        const [file] = await Promise.all([page.waitForEvent('download'), press()]);
        assert.equal(file.suggestedFilename(), 'mindquiz-happiness-source.png');
        assert.equal(downloads.length, 1);
      }
      assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
      console.log(JSON.stringify({ repeatedShare: target, touch, x, y, explicit: true, downloads: downloads.length }));
      await action('candidate-share-back').press('Enter');
      await share.waitFor();
    }
  } finally {
    await page.close();
  }
}

// The top-right control changes from returning to a report to discarding it.
async function repeatedReturn(browser, touch) {
  const page = await browser.newPage({ viewport: touch ? { width: 375, height: 812 } : { width: 1280, height: 800 },
    hasTouch: touch, reducedMotion: 'reduce' });
  const modal = page.locator('#modal-content');
  const action = key => modal.locator('[data-action="' + key + '"]');
  const events = [];
  page.on('download', () => events.push('download'));
  page.on('pageerror', error => events.push(error.message));
  try {
    await page.goto(site.origin + '/candidate/');
    await page.locator('.mq-test[data-test-id="spirit-animal"]').press('Enter');
    await action('start-test').press('Enter');
    for (const n of '3421422313') {
      await modal.locator('[data-option-index="' + (Number(n) - 1) + '"]').press('Enter');
      await action('next-question').press('Enter');
    }
    const fox = modal.locator('[data-result-key="fox"]');
    const body = await fox.textContent();
    await action('candidate-share').press('Enter');
    await modal.locator('.mq-share-preview canvas').waitFor();
    const box = await action('candidate-share-back').boundingBox();
    const x = Math.floor(box.x + box.width / 2);
    const y = Math.floor(box.y + box.height / 2);
    await page.evaluate(() => {
      window.backHits = [];
      document.addEventListener('click', e => {
        if (e.isTrusted) window.backHits.push(e.target.closest('[data-action]')?.dataset.action);
      }, true);
    });
    const press = () => touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    await press();
    await press();
    assert.deepEqual(await page.evaluate(() => window.backHits), ['candidate-share-back', 'close-modal']);
    assert.ok(await fox.isVisible(), 'Repeated return dismissed the report');
    assert.ok(await modal.locator('.mq-report-heading [data-quiz-heading]').evaluate(el => el === document.activeElement));
    await page.keyboard.press('Enter');
    assert.equal(await fox.textContent(), body);
    await page.waitForTimeout(550);
    await press();
    await page.locator('#test-modal').waitFor({ state: 'hidden' });
    assert.equal(new URL(page.url()).pathname, '/candidate/');
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.deepEqual(events, []);
    console.log(JSON.stringify({ repeatedReturn: true, touch, x, y, deliberateExit: true }));
  } finally {
    await page.close();
  }
}

// Move only by Tab. A locator click or focus after rotation could repair
// an offscreen keyboard target and conceal the defect.
async function rotateReport(browser, percent) {
  const portrait = { width: 320, height: 568 };
  const page = await browser.newPage({ viewport: portrait, reducedMotion: 'reduce' });
  const downloads = [];
  page.on('download', file => downloads.push(file.suggestedFilename()));
  page.setDefaultTimeout(6000);
  const action = name => page.locator('[data-action="' + name + '"]');
  const misses = [];
  try {
    const response = page.waitForResponse(r => r.url() === site.origin + '/js/quizModal.js');
    await page.goto(site.origin + '/candidate/tests/spirit-animal');
    const loaded = await (await response).body();
    assert.ok(loaded.equals(await readFile(resolve(root, 'js/quizModal.js'))));
    await page.evaluate(n => { document.documentElement.style.fontSize = n + '%'; }, percent);
    await page.evaluate(() => document.fonts.ready);
    await action('start-test').press('Enter');
    for (const letter of cases[0][0]) {
      await page.locator('[data-option-index="' + 'ABCD'.indexOf(letter) + '"]').press('Enter');
      await action('next-question').press('Enter');
    }
    await page.locator('[data-result-key="fox"]').waitFor();
    const toggle = action('candidate-share-toggle');
    for (const name of ['candidate-share', 'candidate-save', 'candidate-share-toggle', 'candidate-download']) {
      if (name === 'candidate-share-toggle') {
        await action('candidate-share').press('Enter');
        await page.locator('canvas[data-card-variant="invite"]').waitFor();
      }
      const control = await action(name).elementHandle();
      const focused = () => control.evaluate(node => node === document.activeElement && node.matches(':focus-visible'));
      for (let n = 0; n < 60 && !await focused(); n++) await page.keyboard.press('Tab');
      assert.ok(await focused(), name);
      for (const viewport of [{ width: 568, height: 320 }, portrait]) {
        await page.setViewportSize(viewport);
        await page.waitForFunction(({ width, height }) => innerWidth === width && innerHeight === height, viewport);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        const box = await control.evaluate(node => {
          const { left, width, top, bottom } = node.getBoundingClientRect();
          const hit = node.contains(document.elementFromPoint(left + width / 2, (top + bottom) / 2));
          return { top, bottom, hit, visible: hit && top >= 0 && bottom <= innerHeight };
        });
        assert.ok(await focused(), name);
        assert.equal(await page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.history')), null);
        if (await toggle.count()) assert.equal(await toggle.isChecked(), false);
        assert.deepEqual(downloads, []);
        const record = { rotatedReport: name, percent, viewport, engine: engine.name(), version: browser.version(),
          module: createHash('sha256').update(loaded).digest('hex'), ...box };
        console.log(JSON.stringify(record));
        if (!box.visible) misses.push(record);
      }
    }
    const [file] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
    assert.equal(await file.failure(), null);
    assert.deepEqual(downloads, ['心测-邀请卡-灵魂动物.png']);
    await page.keyboard.press('Escape');
    await action('candidate-share').waitFor();
    assert.ok(await action('candidate-share').evaluate(node => node === document.activeElement));
    return misses;
  } finally {
    await page.close();
  }
}

let browser;
try {
  browser = await engine.launch({ executablePath });
  const misses = [...await rotateReport(browser, 100), ...await rotateReport(browser, 200)];
  for (const touch of [false, true]) {
    await repeatedReturn(browser, touch);
    await repeatedShare(browser, touch, true);
    await repeatedShare(browser, touch, false);
  }
  await largeShare(browser);
  await journey(browser, { width: 320, height: 568 });
  await journey(browser, { width: 1440, height: 900 });
  assert.deepEqual(misses, []);
} finally {
  await browser?.close();
  await site.close();
}
