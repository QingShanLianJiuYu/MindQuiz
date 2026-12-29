import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { buildInternalCandidate } from '../../scripts/build-internal-candidate.mjs';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const rawOrigin = process.env.MQ_RELATIONSHIP_PREVIEW_ORIGIN;
const recordedArtifact = process.env.MQ_RELATIONSHIP_ARTIFACT_DIR;
assert.ok(!rawOrigin || !recordedArtifact, 'Choose an artifact or an existing preview, not both.');
async function startVerifiedExtension() {
  const options = { profile: 'extension' };
  const staging = recordedArtifact ? null : await mkdtemp(join(tmpdir(), 'mindquiz-relationship-'));
  let site;
  test.after(async () => {
    await site?.close();
    if (staging) await rm(staging, { recursive: true, force: true });
  });
  const artifact = recordedArtifact || join(staging, 'extension');
  if (!recordedArtifact) await buildInternalCandidate(artifact, options);
  site = await startInternalCandidate(artifact, options);
  return site.origin;
}
const origin = new URL(rawOrigin || await startVerifiedExtension());
assert.equal(origin.protocol, 'http:');
assert.equal(origin.hostname, '127.0.0.1');
assert.equal(origin.href, origin.origin + '/');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const detail = '/candidate/tests/relationship-plans';
const candidateHeading = '#modal-content [data-quiz-heading]';
const keys = ['confirm-time', 'shared-time', 'personal-time', 'fallback'];
const artifactArt = '/assets/internal-candidate/relationship-plans.webp';
const action = (page, name) => page.locator(`#modal-content [data-action="${name}"]`);
const evidence = process.env.MQ_RELATIONSHIP_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });

async function tabTo(page, target) {
  for (let index = 0; index < 40; index++) {
    if (await target.evaluate(node => node === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail(`Tab did not reach ${target}`);
}

async function run({ viewport, touch, name }) {
  const browser = await engine.launch({ headless: true, executablePath });
  try {
    const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, acceptDownloads: true });
    const page = await context.newPage();
    const requests = [];
    const errors = [];
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.protocol === 'http:' || url.protocol === 'https:') requests.push({ url, method: request.method() });
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      if (!localStorage.getItem('mindquiz.p02-r01.history')) localStorage.setItem('mindquiz.p02-r01.history', '[]');
      window.relationshipStorageOperations = [];
      for (const method of ['setItem', 'removeItem', 'clear']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (key, ...args) {
          window.relationshipStorageOperations.push(`${method}:${key}`);
          return original.call(this, key, ...args);
        };
      }
    });
    const activate = async (target, key = 'Enter') => {
      await target.waitFor();
      if (touch) await target.tap();
      else {
        await tabTo(page, target);
        await page.keyboard.press(key);
      }
    };
    const heading = page.locator(candidateHeading);
    const start = action(page, 'start-test');
    const screenshot = async label => {
      if (evidence) await page.screenshot({ path: join(evidence, `${engine.name()}-${name}-${label}.png`), animations: 'disabled' });
    };
    const option = (index, letter) => page.locator(`[data-option-id="RP-0${index + 1}-${letter}"]`);
    const assertQuestion = async number => {
      await page.locator(`[data-quiz-current]:text-is("${number}")`).waitFor();
      assert.equal(await action(page, 'candidate-draft').count(), 0);
      assert.ok(await heading.evaluate(node => node === document.activeElement));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    };
    const answer = async (index, letter) => {
      await assertQuestion(index + 1);
      if (index) assert.match(await page.locator('#candidate-question-hint').innerText(), /上一题.*浏览器后退/);
      const selected = option(index, letter);
      await activate(selected, 'Space');
      assert.equal(await selected.getAttribute('aria-pressed'), 'true');
      await activate(action(page, 'next-question'));
    };
    const report = async (scores, winners, near = []) => {
      await page.locator('[data-relationship-count]').first().waitFor();
      assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes => nodes.map(node => node.dataset.resultKey)), winners);
      assert.deepEqual(await page.locator('[data-near-key]').evaluateAll(nodes => nodes.map(node => node.dataset.nearKey)), near);
      assert.deepEqual(await page.locator('[data-relationship-count]').evaluateAll(nodes => nodes.map(node => [
        node.dataset.relationshipCount, node.textContent.trim(),
      ])), keys.map((key, index) => [key, `${scores[index]} 次`]));
      assert.equal(await action(page, 'candidate-save').count(), 0);
      assert.equal(await action(page, 'candidate-copy-action').count(), 0);
      assert.match(await page.locator('.mq-report-entries').innerText(), /下次可以提议[\s\S]+这次你选过的安排[\s\S]+什么时候修改或停下/u);
    };
    const share = async () => {
      await activate(action(page, 'candidate-share'));
      const canvas = page.locator('.mq-share-preview canvas');
      await canvas.waitFor();
      assert.equal(await canvas.getAttribute('data-card-theme'), 'relationship-plans');
      assert.equal(await canvas.getAttribute('data-card-variant'), 'invite');
      assert.equal(await action(page, 'candidate-share-toggle').count(), 0);
      assert.equal(await action(page, 'candidate-copy-link').count(), 0);
      assert.equal(await action(page, 'candidate-copy-link').count(), 0);
      assert.doesNotMatch(await page.locator('.mq-share-preview').innerText(), /约好确认时间|留一段共同时间|留一段各自时间|备一个可换方案/u);
      return canvas.evaluate(node => node.toDataURL());
    };

    const catalog = await page.goto(origin.origin + '/candidate/');
    assert.equal(catalog.status(), 200);
    const card = page.locator('.mq-test[data-test-id="relationship-plans"]');
    await card.waitFor();
    await activate(card);
    assert.equal(new URL(page.url()).pathname, detail);
    await page.locator(`[src$="${artifactArt}"]`).last().evaluate(async node => {
      await node.decode();
      if (node.naturalWidth !== 780 || node.naturalHeight !== 520) throw new Error('Unexpected cover size');
    });
    await screenshot('intro');
    await activate(start);
    await assertQuestion(1);
    await activate(action(page, 'next-question'));
    await page.getByRole('alert').filter({ hasText: /请先选择/u }).waitFor();
    await activate(option(0, 'A'));
    const entering = option(0, 'A');
    assert.equal(await entering.getAttribute('aria-pressed'), 'true');
    await activate(action(page, 'close-modal'));
    const warning = await page.locator('#quiz-exit-message').innerText();
    assert.match(warning, /退出.*丢失/);
    assert.doesNotMatch(warning, /已保存的进度|介绍页|续答/);
    await activate(page.getByRole('button', { name: '继续答题', exact: true }));
    assert.equal(await entering.getAttribute('aria-pressed'), 'true');
    await activate(action(page, 'close-modal'));
    await activate(page.getByRole('button', { name: '确定退出', exact: true }));
    await card.waitFor();
    await activate(card);
    assert.equal(await action(page, 'resume-test').count(), 0);
    assert.equal(new URL(page.url()).pathname, detail);
    assert.deepEqual(await page.evaluate(() => window.relationshipStorageOperations), []);
    // MQD-119: a reload after nested same-document traversal crashes even
    // on the three-button, product-free Linux WebKit 26 control. Exercise
    // direct entry in this same context before answering both attempts.
    // The original uninterrupted journey remains available for diagnosis.
    if (engine === webkit && process.platform === 'linux' && browser.version() === '26.0' &&
        process.env.MQ_UNINTERRUPTED_HISTORY !== '1') {
      const response = await page.goto(origin.origin + detail);
      assert.equal(response.status(), 200);
      await start.waitFor();
      assert.equal(await action(page, 'resume-test').count(), 0);
      assert.deepEqual(await page.evaluate(() => window.relationshipStorageOperations), []);
      console.log(JSON.stringify({ name, directEntryBeforeAttempts: true, blocked: 'MQD-119' }));
    }
    await activate(start);
    await assertQuestion(1);
    assert.equal(await page.locator('.mq-option[aria-pressed="true"]').count(), 0);
    await screenshot('question');

    const answers = 'AAABBCCD';
    for (const [index, letter] of [...answers].entries()) await answer(index, letter);
    await report([3, 2, 2, 1], [keys[0]], [keys[1], keys[2]]);
    await screenshot('raw-counts');
    const firstPng = await share();
    const download = page.waitForEvent('download');
    await activate(action(page, 'candidate-download'));
    const imageFile = await download;
    assert.match(imageFile.suggestedFilename(), /\.png$/i);
    const encoded = firstPng.slice(firstPng.indexOf(',') + 1);
    assert.deepEqual(await readFile(await imageFile.path()), Buffer.from(encoded, 'base64'));
    if (evidence) await imageFile.saveAs(join(evidence, `${name}-invitation-download.png`));
    await screenshot('share');
    await activate(action(page, 'candidate-share-back'));
    await activate(action(page, 'restart-test'));
    await answer(0, 'A');
    await answer(1, 'A');
    await assertQuestion(3);
    await activate(action(page, 'go-back'));
    await assertQuestion(2);
    assert.equal(await option(1, 'A').getAttribute('aria-pressed'), 'true');
    await answer(1, 'D');
    for (const [index, letter] of [...answers].entries()) {
      if (index >= 2) await answer(index, letter);
    }
    await report([2, 2, 2, 2], keys);
    await screenshot('four-way-tie');
    assert.equal(await share(), firstPng, 'a different outcome produces the identical generic invitation');
    await activate(action(page, 'candidate-share-back'));
    await report([2, 2, 2, 2], keys);
    assert.ok(await action(page, 'candidate-share').evaluate(node => node === document.activeElement));
    assert.deepEqual(await page.evaluate(() => window.relationshipStorageOperations), []);
    await page.reload();
    await start.waitFor();
    assert.equal(await action(page, 'resume-test').count(), 0);
    assert.equal(await page.locator('[data-result-key]').count(), 0);
    assert.deepEqual(await page.evaluate(() => window.relationshipStorageOperations), []);
    assert.deepEqual(await page.evaluate(() => Object.entries(localStorage)), [['mindquiz.p02-r01.history', '[]']]);
    assert.deepEqual(await page.evaluate(() => Object.keys(sessionStorage)), []);
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(errors, []);
    assert.equal(requests.some(({ url, method }) => method !== 'GET' || url.origin !== origin.origin || url.pathname.startsWith('/api/')), false);
  } finally {
    await browser.close();
  }
}

test(`${engine.name()} relationship preview actual keyboard, privacy and identical invite at desktop`, { timeout: 90_000 }, () => run({
  viewport: { width: 1280, height: 860 }, touch: false, name: 'desktop',
}));
test(`${engine.name()} relationship preview actual touch, short viewport, privacy and different outcome`, { timeout: 90_000 }, () => run({
  viewport: { width: 320, height: 600 }, touch: true, name: 'touch',
}));
