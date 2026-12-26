import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { buildInternalCandidate } from '../../scripts/build-internal-candidate.mjs';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const suppliedOrigin = process.env.MQ_STORY_PREVIEW_ORIGIN;
const artifact = process.env.MQ_STORY_ARTIFACT_DIR;
assert.ok(!suppliedOrigin || !artifact, 'Choose an existing preview or a built artifact.');
async function startPreview() {
  const options = { profile: 'v3' };
  const temporary = artifact ? null : await mkdtemp(join(tmpdir(), 'mindquiz-twilight-'));
  let site;
  test.after(async () => {
    await site?.close();
    if (temporary) await rm(temporary, { recursive: true, force: true });
  });
  const output = artifact ?? join(temporary, 'v3');
  if (temporary) await buildInternalCandidate(output, options);
  site = await startInternalCandidate(output, options);
  return site.origin;
}
const origin = new URL(suppliedOrigin || await startPreview());
assert.equal(origin.href, `http://127.0.0.1:${origin.port}/`);
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const useWebKit = process.env.MQ_INTERNAL_WEBKIT === '1';
const engine = useWebKit ? webkit : chromium;
const executablePath = useWebKit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const evidence = process.env.MQ_STORY_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });
const id = 'twilight-station-story';
const motifs = ['sound', 'shadow', 'paper', 'trail'];
const fixture = 'AAABCCDD';

async function focusUsingTabs(page, target) {
  for (let index = 0; index < 45; index++) {
    if (await target.evaluate(node => node === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail(`Cannot reach ${target} with Tab`);
}

for (const touch of [false, true]) {
  test(`twilight story ${useWebKit ? 'WebKit' : 'Chromium'} ${touch ? '320px touch' : 'desktop keyboard'}`, { timeout: 90_000 }, async () => {
    const browser = await engine.launch({ headless: true, executablePath });
    try {
      const page = await browser.newPage({ viewport: touch ? { width: 320, height: 600 } : { width: 1280, height: 860 },
        isMobile: touch, hasTouch: touch, acceptDownloads: true });
      const requests = [];
      const errors = [];
      page.on('request', request => {
        if (/^https?:/u.test(request.url())) requests.push([new URL(request.url()), request.method()]);
      });
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => {
        window.writes = [];
        for (const method of ['setItem', 'removeItem', 'clear']) {
          const original = Storage.prototype[method];
          Storage.prototype[method] = function (key, ...args) {
            window.writes.push([method, key]);
            return original.call(this, key, ...args);
          };
        }
      });
      const act = async (target, key = 'Enter') => {
        await target.waitFor();
        if (touch) await target.tap();
        else {
          await focusUsingTabs(page, target);
          await page.keyboard.press(key);
        }
      };
      const shot = async stage => {
        if (evidence) await page.screenshot({ path: join(evidence, `${touch ? '320' : 'desktop'}-${stage}.png`), animations: 'disabled' });
      };
      const action = name => page.locator(`#modal-content [data-action="${name}"]`);
      const option = (index, letter) => page.locator(`[data-option-id="TS-0${index + 1}-${letter}"]`);
      const answer = async (index, letter) => {
        await page.locator(`[data-quiz-current]:text-is("${index + 1}")`).waitFor();
        if (index) assert.match(await page.locator('#candidate-question-hint').innerText(), /上一题.*浏览器后退/);
        assert.equal(await action('candidate-draft').count(), 0);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await act(option(index, letter), 'Space');
        assert.equal(await option(index, letter).getAttribute('aria-pressed'), 'true');
        await act(action('next-question'));
      };
      const assertReport = async (keys, counts) => {
        await page.locator('[data-story-count]').first().waitFor();
        assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes => nodes.map(node => node.dataset.resultKey)), keys);
        assert.deepEqual(await page.locator('[data-story-count]').evaluateAll(nodes => nodes.map(node => [
          node.dataset.storyCount, node.textContent.trim(),
        ])), motifs.map((key, index) => [key, `${counts[index]} 次`]));
        assert.match(await page.locator('.mq-result-entry').first().innerText(), /故事的尾声[\s\S]+两个人各留下了什么[\s\S]+让这幕出现的选择[\s\S]+接下去的一句台词/u);
        assert.equal(await action('candidate-save').count(), 0);
        assert.equal(await page.locator('[data-near-key]').count(), 0);
      };
      const openInvite = async () => {
        await act(action('candidate-share'));
        const canvas = page.locator('.mq-share-preview canvas');
        await canvas.waitFor();
        assert.equal(await canvas.getAttribute('data-card-theme'), id);
        assert.equal(await canvas.getAttribute('data-card-variant'), 'invite');
        assert.equal(await action('candidate-share-toggle').count(), 0);
        assert.equal(await action('candidate-copy-link').count(), 0);
        assert.doesNotMatch(await canvas.getAttribute('aria-label'), /留声盒里的雨|墙上开了一幕|口袋纸车站|绕一圈的星图/u);
        return canvas.evaluate(node => node.toDataURL());
      };

      assert.equal((await page.goto(origin.origin + '/candidate/')).status(), 200);
      const card = page.locator(`.mq-test[data-test-id="${id}"]`);
      await act(card);
      assert.equal(new URL(page.url()).pathname, `/candidate/tests/${id}`);
      const image = page.locator(`#modal-content img[src$="${id}.webp"]`);
      assert.deepEqual(await image.evaluate(async node => {
        await node.decode();
        return [node.naturalWidth, node.naturalHeight];
      }), [780, 520]);
      await shot('intro');
      await act(action('start-test'));
      await act(action('next-question'));
      await page.getByRole('alert').filter({ hasText: '请先选择' }).waitFor();
      await act(option(0, 'B'));
      await act(action('close-modal'));
      const warning = await page.locator('#quiz-exit-message').innerText();
      assert.match(warning, /退出.*丢失/);
      assert.doesNotMatch(warning, /已保存的进度|介绍页|续答/);
      await act(page.getByRole('button', { name: '继续答题', exact: true }));
      assert.equal(await option(0, 'B').getAttribute('aria-pressed'), 'true');
      await act(action('close-modal'));
      await act(page.getByRole('button', { name: '确定退出', exact: true }));
      await act(card);
      assert.equal(await action('resume-test').count(), 0);
      await act(action('start-test'));
      assert.equal(await page.locator('.mq-option[aria-pressed="true"]').count(), 0);
      await shot('opening');
      for (const [index, letter] of [...fixture].entries()) await answer(index, letter);
      await assertReport(['sound'], [3, 1, 2, 2]);
      await shot('sound-ending');
      const firstInvite = await openInvite();
      const pending = page.waitForEvent('download');
      await act(action('candidate-download'));
      const downloaded = await pending;
      assert.match(downloaded.suggestedFilename(), /\.png$/iu);
      assert.deepEqual(await readFile(await downloaded.path()), Buffer.from(firstInvite.split(',')[1], 'base64'));
      await shot('share');
      await act(action('candidate-share-back'));
      await act(action('restart-test'));
      await answer(0, 'A');
      await answer(1, 'A');
      await act(action('go-back'));
      assert.equal(await option(1, 'A').getAttribute('aria-pressed'), 'true');
      await answer(1, 'B');
      for (const [index, letter] of [...fixture].entries()) {
        if (index >= 2) await answer(index, letter);
      }
      await assertReport(motifs, [2, 2, 2, 2]);
      await page.getByRole('heading', { name: '今夜不止一个尾声' }).waitFor();
      const paperJump = page.getByRole('button', { name: '口袋纸车站', exact: true });
      await act(paperJump);
      assert.equal(await page.evaluate(() => document.activeElement.textContent), '口袋纸车站');
      await shot('paper-ending');
      assert.equal(await openInvite(), firstInvite, 'generic artwork is identical across different reports');
      assert.deepEqual(await page.evaluate(() => window.writes), []);
      await page.reload();
      await action('start-test').waitFor();
      assert.equal(await action('resume-test').count(), 0);
      assert.deepEqual(await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]), []);
      assert.deepEqual(errors, []);
      assert.ok(requests.every(([url, method]) => url.origin === origin.origin && !url.pathname.startsWith('/api/') && method === 'GET'));
    } finally {
      await browser.close();
    }
  });
}
