import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Run in a clean checkout with its matching, local-only five build.
const root = resolve(process.argv[2]);
const { startCandidateArtifact } = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const require = createRequire(resolve(process.env.QA_BROWSER_DIR || '.', 'package.json'));
const { chromium } = require('playwright');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = readFileSync(resolve(root, 'artifact-manifest.json'));
const main = hash(readFileSync('js/main.js'));
assert.equal(main, JSON.parse(manifest).source.mainSha256, 'Rebuild from this checkout first');
const cases = [
  ['spirit-animal', '3421422313', 7, ['fox']],
  ['communication-style', '111112', 7, ['direct', 'expressive', 'amiable']],
  ['happiness-source', '214323', 7, ['relational', 'freedom']],
  ['ei-person', '1114331', 3, ['solo']],
  ['meeting-role', '11111', 1, ['framing', 'alternatives', 'verification', 'coordination', 'handoff']],
];
const ids = cases.map(([id]) => id);
const extras = ['night-shop', 'resume-task', 'rain-radio', 'relationship-plans', 'twilight-station-story',
  'logic-challenge', 'sequence-memory', 'study-recall-practice', 'observation-challenge', 'tide-letter-story',
  'daily-reset-reflection'];
const forbidden = ['/internal/', '/workbench/', '/scripts/content-workbench/', '/admin/', '/api/auth/me',
  '/api/orders', '/recharge.html', '/internal-manifest.json', '/artifact-manifest.json',
  ...extras.map(id => '/candidate/tests/' + id + '/')];
const site = await startCandidateArtifact({ root });
let browser;
try {
  const { files, routes, testIds, publicOrigin } = site.manifest;
  assert.equal(publicOrigin, null);
  assert.deepEqual(testIds, ids);
  assert.deepEqual(Object.keys(routes).sort(), ['/', '/candidate/', ...ids.map(id => '/candidate/tests/' + id + '/')].sort());
  for (const {path} of files) if (/\.(js|html|css)$/.test(path)) {
    const file = readFileSync(resolve(root, path), 'utf8');
    for (const term of extras) assert.ok(!file.includes(term), path + ' embeds ' + term);
  }
  for (const path of forbidden) {
    const result = await fetch(site.origin + path, { redirect: 'manual' });
    assert.equal(result.status, 404, path);
    await result.text();
  }
  browser = await chromium.launch({executablePath: process.env.MQ_CHROMIUM_EXECUTABLE});
  const result = { node: process.version, playwright: require('playwright/package.json').version,
    chromium: browser.version(), manifest: hash(manifest), main, files: files.length, rejected: forbidden,
    reports: cases, versions: {}, checks: [] };
  for (const denied of [false, true]) {
    const context = await browser.newContext({ viewport: {width: 390, height: 844}, serviceWorkers: 'block',
      locale: 'zh-CN', reducedMotion: 'reduce' });
    const seen = new Set(), invalid = [], pending = [];
    let count = 0;
    await context.addInitScript(denied => {
      window.qa = { writes: 0, violations: 0, denied: 0 };
      document.addEventListener('securitypolicyviolation', () => window.qa.violations++);
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (...args) {window.qa.writes++; return set.apply(this, args)};
      if (denied) for (const key of ['localStorage', 'sessionStorage']) {
        Object.defineProperty(window, key, {get() {window.qa.denied++; throw new DOMException('QA', 'SecurityError')}});
      }
    }, denied);
    await context.route('**/*', route => {
      const request = route.request(), url = new URL(request.url());
      if (url.origin !== site.origin || url.search || request.method() !== 'GET' || request.postData() ||
          request.headers().authorization || request.headers().cookie) {
        invalid.push('unexpected request');
        return route.abort();
      }
      return route.continue();
    });
    context.on('requestfailed', () => invalid.push('request failed'));
    context.on('response', response => {
      count++;
      pending.push((async () => {
        const path = new URL(response.url()).pathname;
        const name = routes[path] || path.slice(1);
        const entry = files.find(file => file.path === name);
        assert.equal(response.status(), 200, name);
        assert.ok(entry, 'Unlisted response');
        const bytes = await response.body();
        assert.equal(bytes.length, entry.bytes, name);
        assert.equal(hash(bytes), entry.sha256, name);
        seen.add(name);
      })().catch(e => invalid.push(e.message)));
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', () => invalid.push('page error'));
    const action = name => page.locator('[data-action="' + name + '"]');
    const readIds = locator => locator.evaluateAll(nodes => nodes.map(n => n.dataset.testId));
    async function audit() {
      await page.waitForLoadState('networkidle');
      await Promise.all(pending);
      assert.deepEqual(invalid, []);
      assert.equal(await page.locator('form, input[type=password], .paywall-modal, [data-art-unavailable]').count(), 0);
      const stats = await page.evaluate(async denied => ({ ...window.qa,
        stores: denied ? 0 : localStorage.length + sessionStorage.length,
        databases: (await indexedDB.databases()).length }), denied);
      assert.equal(stats.writes + stats.violations + stats.stores + stats.databases, 0);
      assert.equal(stats.denied > 0, denied);
      assert.deepEqual(await context.cookies(), []);
    }
    for (const path of ['/', '/candidate/']) {
      await page.goto(site.origin + path);
      await action('open-intro').nth(4).waitFor();
      assert.deepEqual(await readIds(action('open-intro')), ids);
      assert.match(await page.locator('#tests-section').innerText(), /免登录 · 免费完整报告/);
      assert.match(await page.locator('#candidate-privacy').innerText(), /24 小时.*下次.*清除/s);
      await audit();
    }
    for (const [id, vector, score, winners] of cases) {
      await page.goto(site.url + 'tests/' + id + '/');
      await action('start-test').click();
      for (const n of vector) {
        await action('select-option').nth(Number(n)-1).click();
        await action('next-question').click();
      }
      const entries = page.locator('[data-result-key]');
      await entries.first().waitFor();
      assert.deepEqual(await entries.evaluateAll(nodes => nodes.map(n => n.dataset.resultKey)), winners);
      for (const card of await entries.all()) {
        await card.locator('.mq-context summary').click();
        await card.locator('.mq-breakdown summary').click();
        for (const block of ['example', 'action', 'strength', 'limitation']) {
          const text = card.locator('[data-report-block="' + block + '"] p');
          assert.ok(await text.isVisible() && (await text.innerText()).trim().length > 0);
        }
        const points = await card.locator('.mq-breakdown li b').allInnerTexts();
        assert.equal(points.reduce((s, v) => s + Number(v.match(/\+(\d+)/)[1]), 0), score);
      }
      await page.locator('.mq-versions summary').click();
      const versions = (await page.locator('.mq-versions p').innerText()).split('\n').map(v => v.split(' ').at(-1));
      assert.equal(versions.length, 3);
      if (denied) assert.deepEqual(versions, result.versions[id]);
      else result.versions[id] = versions;
      assert.deepEqual(await readIds(action('open-recommend')), ids.filter(other => other !== id));
      await audit();
    }
    const extraImages = files.map(f => f.path).filter(path => !seen.has(path)).sort();
    assert.ok(extraImages.every(name => /^assets\/.+\.(webp|svg)$/.test(name)), 'Missing browser code or page');
    // Cover the remaining artwork explicitly. Keep it distinct from product requests.
    const naturalResponses = count;
    await page.evaluate(async paths => {
      await Promise.all(paths.map(async path => {
        const image = new Image();
        image.src = '/' + path;
        await image.decode();
        if (!image.naturalWidth) throw new Error('Missing pixels');
      }));
    }, extraImages);
    await audit();
    assert.equal(seen.size, files.length);
    assert.equal(count, naturalResponses + extraImages.length);
    result.checks.push({ storage: denied ? 'SecurityError' : 'default', naturalResponses,
      naturalUnique: files.length - extraImages.length, extraImages, verified: seen.size,
      unexpected: invalid.length, storageWrites: 0, cookies: 0, indexedDB: 0 });
    await context.close();
  }
  console.log(JSON.stringify(result, null, 2));
} finally { await browser?.close(); await site.close(); }
