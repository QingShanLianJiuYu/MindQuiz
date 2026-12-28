import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { startContentInspector } from '../../scripts/serve-content-inspector.mjs';
import { buildWorkbenchCandidate } from '../../scripts/build-workbench-candidate.mjs';
import { parseDraft, verifyVersions } from '../../scripts/content-workbench/contract.js';

const [directory, ...extra] = process.argv.slice(2);
assert.ok(directory && !extra.length, 'Usage: node tests/ci/workbench-progress-browser.mjs <v32>');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = await startContentInspector({ profile: 'v32', directory });
const work = await mkdtemp(join(await realpath(tmpdir()), 'mindquiz-progress-'));
const field = (page, name) => page.locator(`[data-path="${name}"]`);
const edit = (page, name, text) => field(page, name).fill(String(text));
const history = page => page.locator('#history option').allTextContents();
const click = (page, selector) => page.locator(selector).click();
const feedback = page => page.locator('#feedback');
const idle = page => page.waitForFunction(() => !document.getElementById('editor').inert);
const json = file => JSON.parse(file.buffer);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const notes = {};
const errors = [];
let browser, context;

// Recalculate even the tampered files' digests independently. Integrity alone
// must never turn unsafe scores or a fabricated approval into valid work.
function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, ordered(value[key])]));
}
function checksum(draft) {
  return sha(JSON.stringify(ordered({ progress: 1, draft, resultOrder: Object.keys(draft.results) })));
}

async function open() {
  const page = await context.newPage();
  await page.goto(site.origin + '/content-workbench/');
  assert.equal(await page.locator('#draft').isVisible(), false);
  return page;
}

async function download(page, progress) {
  const [file] = await Promise.all([page.waitForEvent('download'), click(page, progress ? '#save-progress' : '#export')]);
  const result = { name: file.suggestedFilename(), mimeType: 'application/json', buffer: await readFile(await file.path()) };
  assert.equal(result.name.endsWith('.progress.json'), progress);
  if (progress) {
    const data = json(result);
    assert.deepEqual(Object.keys(data).sort(), ['draft', 'progress', 'sha256']);
    assert.equal(data.progress, 1);
    assert.equal(data.sha256, checksum(data.draft));
    assert.throws(() => parseDraft(result.buffer.toString()));
    assert.match(await page.locator('#status').innerText(), /未完成稿.*请检查下载/);
    await click(page, '#confirm-download');
    assert.match(await page.locator('#status').innerText(), /未完成稿.*文件已核对/);
  } else {
    assert.ok(await verifyVersions(parseDraft(result.buffer.toString())));
  }
  return result;
}

async function upload(page, files, accept = true) {
  await page.locator('#import-file').setInputFiles(files);
  await idle(page);
  const message = await feedback(page).innerText();
  assert.equal(await page.locator('#feedback.error').count(), accept ? 0 : 1, message);
  return message;
}

async function blocked(page) {
  const snapshots = await history(page);
  const unexpected = file => errors.push('Unexpected download: ' + file.suggestedFilename());
  page.on('download', unexpected);
  for (const action of ['#preview', '#export']) {
    await click(page, action);
    await idle(page);
    assert.match(await feedback(page).innerText(), /结构错误/);
    assert.equal(await page.locator('#session').isVisible(), false);
    assert.equal(await page.locator('[data-result-key]').count(), 0);
    assert.deepEqual(await history(page), snapshots);
  }
  page.off('download', unexpected);
}

async function answer(page, draft, choices, winners) {
  await click(page, '#preview');
  assert.equal(await page.locator('[data-preview-revision]').getAttribute('data-preview-revision'), String(draft.revision));
  assert.equal(await page.locator('.mq-lead').innerText(), draft.summary);
  await click(page, '[data-action="start-test"]');
  for (const [i, index] of choices.entries()) {
    assert.equal(await page.locator('#test-modal-title').innerText(), draft.questions[i].question);
    await click(page, `[data-option-index="${index}"]`);
    await page.locator('[data-action="next-question"]').press('Enter');
  }
  assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(rows => rows.map(row => row.dataset.resultKey)), winners);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
}

// Validation errors can collapse and put the new download receipt under
// the pointer. Exercise two distinct trusted clicks, including a refused file.
async function repeatedExport() {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce', acceptDownloads: false });
  page.setDefaultTimeout(7000);
  const prompts = [];
  page.on('dialog', async dialog => { prompts.push(dialog.message()); await dialog.dismiss(); });
  try {
    await page.goto(site.origin + '/content-workbench/');
    await page.locator('#new-id').fill('desk');
    await click(page, '#blank');
    await edit(page, 'name', '雨后书桌');
    await edit(page, 'summary', '虚构的周末计划，留作工作台进度回读。');
    await click(page, '#validate');
    await page.locator('#feedback.error button').first().waitFor();
    const point = await page.locator('#save-progress').evaluate(async button => {
      await document.fonts.ready;
      button.scrollIntoView({ block: 'center', behavior: 'instant' });
      const box = button.getBoundingClientRect();
      window.presses = [];
      document.addEventListener('click', e => {
        if (e.isTrusted) window.presses.push(e.target.id);
      }, true);
      return { x: Math.round(box.left + 40), y: Math.round(box.bottom - 9) };
    });
    const [download] = await Promise.all([page.waitForEvent('download'), page.mouse.click(point.x, point.y)]);
    const confirm = page.locator('#confirm-download');
    await confirm.waitFor();
    // Font metrics differ between runners. Recreate the overlap if needed.
    await confirm.evaluate((button, { x, y }) => {
      if (document.elementFromPoint(x, y) === button) return;
      const rect = button.getBoundingClientRect();
      window.scrollBy({ top: rect.top + rect.height / 2 - y, behavior: 'instant' });
    }, point);
    await page.mouse.down({ clickCount: 2 });
    await page.mouse.up({ clickCount: 2 });
    assert.deepEqual(await page.evaluate(() => window.presses), ['save-progress', 'confirm-download']);
    await assert.rejects(download.path(), /acceptDownloads|cancel/i);
    assert.match(await page.locator('#status').innerText(), /请检查下载/);
    await page.locator('#new-id').fill('another-fiction');
    await click(page, '#blank');
    await idle(page);
    assert.equal(prompts.length, 1);
    assert.match(prompts[0], /未保存或核对/);
    assert.equal(await field(page, 'name').inputValue(), '雨后书桌');
    assert.equal(await field(page, 'summary').inputValue(), '虚构的周末计划，留作工作台进度回读。');
    notes.repeatedExport = { unchecked: true, cancelledSwitch: true };
  } finally {
    await page.close();
  }
}

async function incompleteBank() {
  const page = await open();
  await page.locator('#new-id').fill('recovery-note');
  await click(page, '#blank');
  await edit(page, 'name', '明天的便签');
  await edit(page, 'summary', '比较两种留记号的办法。<em data-plain>内部校对</em>');
  await click(page, '#questions');
  await click(page, '#add-question');
  await edit(page, 'questions.0.question', '读到一半要离开，想留什么？');
  await edit(page, 'questions.0.options.0.text', '夹一张写有页码的纸条');
  await edit(page, 'questions.0.options.0.scores.r1', 3);
  await edit(page, 'questions.0.options.0.scores.r2', 1);
  await edit(page, 'questions.0.options.1.text', '在书签上写下想问的问题');
  await edit(page, 'questions.0.options.1.scores.r1', 1);
  await edit(page, 'questions.0.options.1.scores.r2', 3);
  await click(page, '[data-option-up="1"]');
  await click(page, '#add-question');
  await edit(page, 'questions.1.question', '书架整理了一半，怎样留记号？');
  await edit(page, 'questions.1.options.0.text', '在刚摆完的格子上贴一张便签');
  await edit(page, 'questions.1.options.0.scores.r1', 2);
  // Progress accepts blanks, not invalid supplied values. Do not make an
  // author locate two weights in the full list of unfinished questions.
  const bad = 'questions.1.options.1.scores.';
  const returnButton = page.locator('#return-progress');
  assert.equal(await returnButton.count(), 0);
  async function returnToSave() {
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    assert.ok(await returnButton.evaluate(node => {
      const box = node.parentElement.getBoundingClientRect();
      const field = node.parentElement.querySelector('input');
      return document.activeElement === field && box.top >= 0 && box.bottom <= innerHeight &&
        box.left >= 0 && box.right <= innerWidth && node.clientHeight <= 5 * parseFloat(getComputedStyle(node).fontSize);
    }), 'Corrected field and return action must remain in view');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'return-progress');
    assert.match(await returnButton.innerText(), /返回.*另存未完成稿/);
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await idle(page);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'save-progress');
    assert.equal(await returnButton.count(), 0);
    assert.ok(await page.locator('#save-progress').evaluate(node => {
      const {top, bottom} = node.getBoundingClientRect();
      return top >= 0 && bottom <= innerHeight;
    }));
    assert.match(await page.locator('#status').innerText(), /有未保存修改/);
    assert.equal(await page.locator('#confirm-download').isVisible(), false);
  }
  const unexpected = () => errors.push('Invalid progress produced a download');
  page.on('download', unexpected);
  await edit(page, bad + 'r1', 10);
  await edit(page, bad + 'r2', -1);
  await click(page, '#basics');
  await click(page, '#save-progress');
  await idle(page);
  const links = feedback(page).locator('button');
  assert.equal(await links.count(), 2);
  assert.match(await links.first().innerText(), /第 2 题 · 选项 2/);
  const initialViewport = page.viewportSize();
  await page.setViewportSize({width: 320, height: 568});
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await links.last().press('Enter');
  assert.ok(await field(page, bad + 'r2').evaluate(node => document.activeElement === node));
  assert.ok(await returnButton.evaluate(node => {
    const rect = node.parentElement.getBoundingClientRect();
    return rect.top >= 0 && rect.bottom <= innerHeight;
  }), 'Locate must show the error, weight and return action together when they fit');
  await field(page, bad + 'r2').fill('');
  assert.deepEqual(await page.locator('#fields [aria-invalid="true"]').evaluateAll(
    nodes => nodes.map(node => node.dataset.path)), [bad + 'r1']);
  await returnToSave();
  await page.keyboard.press('Enter');
  await idle(page);
  assert.equal(await links.count(), 1);
  await links.first().press('Enter');
  assert.ok(await field(page, bad + 'r1').evaluate(node => document.activeElement === node));
  await field(page, bad + 'r1').fill('');
  assert.equal(await page.locator('#fields [aria-invalid="true"]').count(), 0);
  await returnToSave();
  await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  await page.setViewportSize(initialViewport);
  page.off('download', unexpected);
  notes.progressErrors = { multiple: 2, remaining: 1, blankAllowed: true, located: true, returnWithoutSaving: true };
  await click(page, '#question-up');
  assert.deepEqual(await history(page), []);
  const progress = await download(page, true);
  const saved = json(progress).draft;
  assert.deepEqual(saved.questions.map(question => question.id), ['q2', 'q1']);
  assert.deepEqual(saved.questions[1].options.map(option => option.id), ['q1-o2', 'q1-o1']);
  assert.deepEqual(saved.questions[1].options.map(option => option.scores), [{ r1: 1, r2: 3 }, { r1: 3, r2: 1 }]);
  assert.deepEqual(saved.questions[0].options[1], { id: 'q2-o2', text: '', scores: {} });
  assert.equal(saved.revision, 1);
  assert.equal(saved.source, null);
  assert.deepEqual(await history(page), []);
  await page.close();

  const next = await open();
  await upload(next, progress);
  assert.deepEqual(await history(next), []);
  assert.equal(await field(next, 'name').inputValue(), saved.name);
  assert.equal(await field(next, 'purpose').inputValue(), '');
  await blocked(next);
  await click(next, '#questions');
  for (const i of [1, 0]) {
    await click(next, `[data-q="${i}"]`);
    const path = 'questions.' + i;
    assert.equal(await field(next, path + '.question').inputValue(), saved.questions[i].question);
    for (const [j, option] of saved.questions[i].options.entries()) {
      const base = path + '.options.' + j;
      assert.equal(await field(next, base + '.text').inputValue(), option.text);
      for (const key of ['r1', 'r2']) {
        assert.equal(await field(next, base + '.scores.' + key).inputValue(), String(option.scores[key] ?? ''));
      }
    }
  }
  await edit(next, 'questions.0.options.1.text', '写下明天要找的书名');
  await edit(next, 'questions.0.options.1.scores.r2', 2);
  await click(next, '#basics');
  await edit(next, 'purpose', '试用便签选择。');
  await edit(next, 'audience', '想留下阅读线索的人。');
  await edit(next, 'limitations', '仅用于检查恢复功能。');
  await edit(next, 'authorNote', '内部浏览器验收用例。');
  await click(next, '#results');
  for (const [key, title] of [['r1', '记位置'], ['r2', '记问题']]) {
    await click(next, `[data-r="${key}"]`);
    for (const part of ['name', 'headline', 'rationale', 'example', 'action', 'strength', 'limitation']) {
      await edit(next, 'results.' + key + '.' + part, title + '（验收字段 ' + part + '）');
    }
  }
  const complete = json(await download(next, false));
  assert.equal(complete.revision, 1);
  assert.deepEqual(complete.questions[1], saved.questions[1]);
  assert.deepEqual(complete.questions[0].options[1], { id: 'q2-o2', text: '写下明天要找的书名', scores: { r2: 2 } });
  // Two points on location, then 1 on location and 3 on question. Total 3:3.
  await answer(next, complete, [0, 0], ['r1', 'r2']);
  assert.equal(await next.locator('[data-plain]').count(), 0);
  await next.close();
  notes.blank = { file: progress.name, bytes: progress.buffer.length, checksum: sha(progress.buffer),
    retained: saved.questions.map(item => item.id), normalVersion: complete.revision, tied: ['r1', 'r2'] };
  return progress;
}

async function incompleteCopy() {
  const page = await open();
  await page.locator('#source').selectOption('communication-style');
  await page.locator('#new-id').fill('recovery-dialogue');
  await click(page, '#copy');
  const first = await download(page, false);
  await click(page, '#confirm-download');
  await edit(page, 'name', '');
  const progress = await download(page, true);
  assert.equal(json(progress).draft.revision, 2);
  assert.equal(json(progress).draft.name, '');
  assert.equal((await history(page)).length, 1);
  await blocked(page);
  const before = await history(page);
  await edit(page, 'summary', '改从西门出发。');
  const changed = await download(page, true);
  const marker = file => json(file).sha256.slice(0, 10);
  assert.notEqual(changed.name, progress.name, 'Different progress at v2 needs distinguishable filenames');
  assert.ok(changed.name.includes(marker(changed)) && progress.name.includes(marker(progress)));
  const legacy = { ...progress, name: 'recovery-dialogue-v2.progress.json' };
  const prompts = [];
  let accept = false;
  page.on('dialog', async dialog => {
    prompts.push(dialog.message());
    if (accept) await dialog.accept();
    else await dialog.dismiss();
  });
  await upload(page, changed);
  assert.deepEqual(prompts, []);
  const multiple = await upload(page, [legacy, changed], false);
  assert.match(multiple, /请单独选择/);
  const cancelled = await upload(page, legacy);
  assert.match(cancelled, /已取消.*保留/);
  assert.equal(prompts.length, 1);
  assert.ok(prompts[0].includes(marker(changed)) && prompts[0].includes(marker(progress)));
  assert.equal(await field(page, 'summary').inputValue(), '改从西门出发。');
  assert.deepEqual(await history(page), before);
  assert.deepEqual((await download(page, true)).buffer, changed.buffer);
  accept = true;
  await upload(page, legacy);
  assert.equal(prompts.length, 2);
  assert.equal(await field(page, 'summary').inputValue(), json(progress).draft.summary);
  assert.deepEqual((await download(page, true)).buffer, progress.buffer);
  assert.deepEqual(await history(page), before);
  notes.sameRevision = { files: [progress.name, changed.name], cancel: true, replace: true, legacy: true };
  await page.close();

  const next = await open();
  await upload(next, progress);
  assert.deepEqual(await history(next), []);
  assert.equal(await field(next, 'name').inputValue(), '');
  await blocked(next);
  await edit(next, 'name', '如何开启这次对话？');
  const completed = json(await download(next, false));
  assert.equal(completed.revision, 2);
  assert.equal(completed.name, '如何开启这次对话？');
  assert.deepEqual(completed.questions, json(first).questions);
  assert.deepEqual(completed.source, json(first).source);
  assert.deepEqual(completed.results, json(first).results);
  assert.notEqual(completed.versions.content, json(first).versions.content);
  for (const key of ['scoring', 'report']) assert.equal(completed.versions[key], json(first).versions[key]);
  // Communication AAAAAB gives 7, 3, 7, 7 for the four source directions.
  await answer(next, completed, [0, 0, 0, 0, 0, 1], ['direct', 'expressive', 'amiable']);
  await next.close();
  notes.copy = { file: progress.name, checksum: sha(progress.buffer), normalVersion: completed.revision,
    previousVersion: json(first).revision, tied: ['direct', 'expressive', 'amiable'] };
  return { first, progress };
}

async function isolation(blank, { first, progress }) {
  const rejection = {};
  const page = await open();
  const altered = (change, recalculate = true) => {
    const data = json(blank);
    change(data.draft);
    if (recalculate) data.sha256 = checksum(data.draft);
    return { ...blank, buffer: Buffer.from(JSON.stringify(data)) };
  };
  const attempts = {
    mixed: [first, progress],
    reverse: [progress, first],
    renamed: { ...progress, name: 'other.json' },
    numbered: { ...progress, name: 'other.progress (1).json' },
    disguised: { ...first, name: 'other.progress.json' },
    stale: altered(item => item.revision++, false),
    weight: altered(item => { item.questions[0].options[0].scores.r1 = -1; }),
    rights: altered(item => { item.rights = 'approved'; }),
    release: altered(item => { item.publication = 'approved'; }),
    art: altered(item => { item.theme = 'https://example.invalid/cover.webp'; }),
  };
  for (const [name, incoming] of Object.entries(attempts)) {
    rejection[name] = await upload(page, incoming, false);
    if (name === 'numbered' || name === 'renamed') {
      assert.match(rejection[name], /\.progress\.json.*单独导入/);
      assert.doesNotMatch(rejection[name], /超过限制/);
    }
    assert.equal(await page.locator('#draft').isVisible(), false);
    assert.deepEqual(await history(page), []);
  }
  await upload(page, first);
  const titles = await history(page);
  await edit(page, 'summary', '保留当前修改');
  await upload(page, [first, progress], false);
  assert.equal(await field(page, 'summary').inputValue(), '保留当前修改');
  assert.deepEqual(await history(page), titles);
  await page.close();
  for (const name of ['partial.progress.json', 'partial.json']) {
    const file = join(work, name);
    const output = join(work, 'output');
    await writeFile(file, progress.buffer);
    await assert.rejects(buildWorkbenchCandidate(file, output));
    await assert.rejects(lstat(output), { code: 'ENOENT' });
  }
  notes.isolation = { rejected: rejection, mixedPreservesChanges: true, deniedBuilds: 2 };
}

try {
  browser = await engine.launch({ executablePath });
  context = await browser.newContext({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce', acceptDownloads: true });
  context.setDefaultTimeout(7000);
  context.on('weberror', error => errors.push(error.error().message));
  context.on('request', request => {
    if (request.method() !== 'GET' || new URL(request.url()).origin !== site.origin || new URL(request.url()).pathname.startsWith('/api/')) {
      errors.push(request.url());
    }
  });
  await repeatedExport();
  const blank = await incompleteBank();
  const copy = await incompleteCopy();
  await isolation(blank, copy);
  assert.deepEqual(await context.cookies(), []);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ browser: engine.name(), version: browser.version(), ...notes, result: 'pass' }));
} catch (error) {
  const last = context?.pages().at(-1);
  console.error(JSON.stringify({ ...notes, errors, feedback: await last?.locator('#feedback').allTextContents(),
    status: await last?.locator('#status').allTextContents() }));
  throw error;
} finally {
  await browser?.close();
  await site.close();
  await rm(work, { recursive: true, force: true });
}
