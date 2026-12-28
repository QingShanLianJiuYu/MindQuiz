import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { startContentInspector } from '../../scripts/serve-content-inspector.mjs';

const [target, folder, ...extra] = process.argv.slice(2);
const standalone = target === '--candidate';
assert.ok(target && (standalone ? folder : !folder) && !extra.length,
  'Usage: node tests/ci/workbench-cases-browser.mjs <v32 directory> | --candidate <D directory>');
const evidence = process.env.MQ_WORKBENCH_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const example = new URL('../../scripts/content-workbench/examples/resume-task.json', import.meta.url);
const copy = JSON.parse(await readFile(example, 'utf8'));

// Fixed calculations, documented before running the product. Read the actual
// download to re-sum the weights. Do not ask the engine to predict the result.
const before = ['AAAAAB', [7, 3, 7, 7], ['direct', 'expressive', 'amiable']];
const after = ['AAAAAB', [7, 3, 7, 8], ['amiable']];
const pathways = [
  ['ACBACB', [6, 0, 0], ['r1']],
  ['BACCBA', [0, 6, 0], ['r2']],
  ['CBABAC', [0, 0, 6], ['r3']],
  ['AAAAAA', [2, 2, 2], ['r1', 'r2', 'r3']],
  ['AAAAAC', [2, 1, 3], ['r3'], ['r1']],
  // Regression from editorial review. The user did not select the time cue in Q5.
  ['BACCAA', [0, 5, 1], ['r2']],
];
const number = letter => 'ABCDEFGH'.indexOf(letter);
const log = (step, data) => console.log(JSON.stringify({ browser: engine.name(), step, ...data }));

function checkTotals(draft, letters, totals) {
  const keys = draft.id === 'communication-style'
    ? ['direct', 'analytical', 'expressive', 'amiable'] : Object.keys(draft.results);
  assert.equal(keys.length, totals.length);
  assert.deepEqual(Object.keys(draft.results), keys);
  const actual = keys.map(key => draft.questions.reduce((sum, question, i) =>
    sum + (question.options[number(letters[i])].scores[key] ?? 0), 0));
  assert.equal(draft.questions.length, letters.length);
  assert.deepEqual(actual, totals);
}

// Six equally weighted responses admit 3^6 answer strings. Count the
// outcomes of the actual download, independently of the runtime and validator.
function enumerate(draft) {
  const counts = { r1: 0, r2: 0, r3: 0, twoWay: 0, threeWay: 0, near: 0 };
  assert.deepEqual(draft.questions.map(q => q.options.length), [3, 3, 3, 3, 3, 3]);
  for (let index = 0; index < 729; index++) {
    const scores = { r1: 0, r2: 0, r3: 0 };
    let position = index;
    for (const question of draft.questions) {
      const { scores: weights } = question.options[position % 3];
      position = Math.floor(position / 3);
      for (const [key, weight] of Object.entries(weights)) scores[key] += weight;
    }
    const ordered = Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
    const [a, b, c] = ordered.map(key => scores[key]);
    if (a === c) counts.threeWay++;
    else if (a === b) counts.twoWay++;
    else {
      counts[ordered[0]]++;
      if (b > 0 && a - b === 1) counts.near++;
    }
  }
  // 3*choose(6,3) ties at 3:3:0, 6!/(2!)^3 ties at 2:2:2.
  // 3!*6!/(3!2!1!) near results have a 3:2:1 distribution.
  assert.deepEqual(counts, { r1: 193, r2: 193, r3: 193, twoWay: 60, threeWay: 90, near: 360 });
  log('downloaded-bank', { combinations: 729, counts });
}

async function play(page, draft, [letters, totals, winners, near = []], { retry, resume, change } = {}) {
  checkTotals(draft, letters, totals);
  const action = name => page.locator('[data-action="' + name + '"]').first();
  const advance = () => action('next-question').press('Enter');
  const choose = index => page.locator('[data-option-index="' + index + '"]').click();
  const heading = page.locator('#test-modal-title');
  const revision = page.locator('[data-preview-revision]');
  await heading.waitFor();
  assert.equal(await revision.getAttribute('data-preview-revision'), String(draft.revision));
  if (!resume && !retry) {
    assert.equal(await heading.innerText(), draft.name);
    if (draft.source?.id !== draft.id) assert.equal(await page.locator('.mq-intro-main .mq-category').innerText(), '本次测试');
    assert.equal(await page.locator('.mq-lead').innerText(), draft.summary);
    await page.locator('.mq-intro-art img').evaluate(image => image.decode());
    await action('start-test').click();
  }
  if (retry) await action('restart-test').click();
  if (change) {
    await advance();
    assert.match(await page.locator('#candidate-question-error').innerText(), /请先选择/);
    assert.equal(await page.locator('[data-result-key]').count(), 0);
    await choose(1);
    await advance();
    assert.equal(await page.locator('[data-quiz-current]').innerText(), '2');
    await action('go-back').press('Enter');
    assert.equal(await page.locator('[aria-pressed=true][data-option-index]').getAttribute('data-option-index'), '1');
  }
  for (let i = resume ? 1 : 0; i < letters.length; i++) {
    const question = draft.questions[i];
    assert.equal(await heading.innerText(), question.question);
    assert.deepEqual(await page.locator('.mq-option > span:last-child').allTextContents(), question.options.map(o => o.text));
    assert.equal(await page.locator('[data-quiz-current]').innerText(), String(i + 1));
    await choose(number(letters[i]));
    assert.equal(await page.locator('[data-quiz-answered]').innerText(), String(i + 1));
    await advance();
  }
  const keys = (selector, attribute) => page.locator(selector).evaluateAll((rows, attr) =>
    rows.map(row => row.getAttribute(attr)), attribute);
  assert.deepEqual(await keys('[data-result-key]', 'data-result-key'), winners);
  assert.deepEqual(await keys('[data-near-key]', 'data-near-key'), near);
  assert.equal(await heading.innerText(), winners.length > 1 ? '并列结果' : draft.results[winners[0]].name);
  if (draft.source?.id !== draft.id) assert.equal(await page.locator('.mq-report-heading .mq-category').innerText(), '本次测试结果');
  for (const key of winners) {
    const entry = page.locator('[data-result-key="' + key + '"]');
    assert.equal(await entry.locator('[data-report-block=action] p').innerText(), draft.results[key].action);
    const explanation = winners.length > 1 ? entry.locator('.mq-result-rationale') : page.locator('.mq-lead');
    assert.equal(await explanation.innerText(), draft.results[key].rationale);
    if (letters === 'BACCAA') {
      assert.doesNotMatch(await explanation.innerText(), /先看余下的时间/);
      await shot(page, 'B-scope');
    }
  }
  await page.locator('.mq-result-art img').first().evaluate(image => image.decode());
  const versions = await page.locator('.mq-versions').textContent();
  for (const version of Object.values(draft.versions)) assert.ok(versions.includes(version));
  assert.equal(await page.locator('[data-action=candidate-save],[data-action=candidate-share],[data-action=open-recommend]').count(), 0);
  log('report', { id: draft.id, revision: draft.revision, letters, totals, winners, near,
    retry: Boolean(retry), resume: Boolean(resume), change: Boolean(change) });
}

async function download(page, label) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  assert.match(file.suggestedFilename(), /\.json$/u);
  const bytes = await readFile(await file.path());
  const draft = JSON.parse(bytes);
  assert.equal(draft.scope, 'draft-only');
  assert.equal(draft.storage, 'session-only');
  assert.equal(draft.rights, 'pending');
  assert.equal(draft.publication, 'pending');
  if (evidence) await writeFile(join(evidence, label + '.json'), bytes);
  log(label, { id: draft.id, revision: draft.revision, sha256: createHash('sha256').update(bytes).digest('hex') });
  return { draft, file: { name: file.suggestedFilename(), mimeType: 'application/json', buffer: bytes } };
}

const field = (page, path) => page.locator('[data-path="' + path + '"]');
const edit = (page, path, value) => field(page, path).fill(String(value));
const select = (page, path, value) => field(page, path).selectOption(String(value));
const exit = page => page.locator('[data-action=close-modal]').first().click();
const shot = (page, name) => evidence && page.screenshot({ path: join(evidence, name + '.png') });

async function validate(page) {
  await page.locator('#validate').click();
  await page.locator('#feedback').filter({ hasText: '结构校验通过' }).waitFor();
}

async function checkFit(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');
}

// Start in the player, outside #editor. Holding Enter across the focus
// transfer must not immediately reopen a suspended or closed preview.
async function leavePreview(page, control, destination) {
  await control.focus();
  await page.keyboard.down('Enter');
  try {
    await page.locator('#editor').waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), destination);
    await page.keyboard.down('Enter');
  } finally {
    await page.keyboard.up('Enter');
  }
  assert.ok(await page.locator('#editor').isVisible(), 'held Enter reopened the preview');
  assert.equal(await page.evaluate(() => document.activeElement.id), destination);
}

async function heldPreview(page) {
  await page.locator('#import-file').setInputFiles(fileURLToPath(example));
  const summary = field(page, 'summary');
  await summary.fill('未导出的简介');
  await summary.press('End');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  assert.equal(await summary.inputValue(), '未导出的简介\n\n');

  await page.locator('#preview').click();
  await leavePreview(page, page.locator('[data-action=close-modal]').first(), 'preview');
  await page.keyboard.press('Enter');
  await page.locator('[data-action=start-test]').click();
  await page.keyboard.press('2');
  await leavePreview(page, page.locator('#pause-preview'), 'resume-preview');
  assert.equal(await summary.inputValue(), '未导出的简介\n\n');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('[data-option-index="1"]').getAttribute('aria-pressed'), 'true');
}

async function revise(page) {
  const id = 'communication-style';
  await page.locator('#source').selectOption(id);
  await page.locator('#revise').press('Enter');
  await validate(page);
  const { draft: original } = await download(page, 'A-base');
  assert.equal(original.id, id);
  assert.deepEqual(original.source, { id, versions: {
    content: 'communication-style-p02-r01-content-v1',
    scoring: 'p02-r01-weighted-highest-ties-v1',
    report: 'communication-style-p02-r02-report-v4',
  } });
  await page.locator('#preview').click();
  await play(page, original, before);
  // Keep a real, answered copy of the old attempt alive while editing the next version.
  await page.locator('[data-action=restart-test]').click();
  await page.locator('[data-option-index="0"]').click();
  await page.locator('[data-action=next-question]').press('Enter');
  await page.locator('#pause-preview').click();

  const summary = '从换场地、核对数据到朋友倾诉，试一句愿意在真实对话里说的开场。';
  const question = '读书会临时换了场地。群里有人问「座位怎么排？」你想先回哪一句？';
  const option = '我今天先画张桌位图，想听听大家最担心哪里不方便。';
  const action = '安排座位前，可以问「你希望靠门方便进出，还是想坐到能看清投影的位置？」';
  await page.locator('#basics').click();
  await edit(page, 'summary', summary);
  await page.locator('#questions').click();
  await page.locator('[data-q="0"]').click();
  await edit(page, 'questions.0.question', question);
  await edit(page, 'questions.0.options.0.text', option);
  await edit(page, 'questions.0.options.0.scores.amiable', 2);
  await checkFit(page);
  await shot(page, 'A-weight');
  await page.locator('#results').click();
  await page.locator('[data-r="amiable"]').click();
  await edit(page, 'results.amiable.action', action);
  await validate(page);
  const { draft: revised, file } = await download(page, 'A-revised');
  const expected = structuredClone(original);
  expected.summary = summary;
  expected.questions[0].question = question;
  expected.questions[0].options[0].text = option;
  expected.questions[0].options[0].scores.amiable = 2;
  expected.results.amiable.action = action;
  assert.ok(revised.revision > original.revision);
  for (const axis of ['content', 'scoring', 'report']) assert.notEqual(revised.versions[axis], original.versions[axis]);
  assert.deepEqual(revised, { ...expected, revision: revised.revision, versions: revised.versions });
  await page.locator('#resume-preview').click();
  await play(page, original, before, { resume: true });
  await exit(page);
  await page.locator('#preview').click();
  await play(page, revised, after, { change: true });
  await shot(page, 'A-report');
  await exit(page);
  // An empty second tab cannot fall back to the still-open original draft.
  const incoming = await page.context().newPage();
  incoming.setDefaultTimeout(7000);
  try {
    await incoming.goto(page.url());
    assert.equal(await incoming.locator('#draft').isVisible(), false);
    await incoming.locator('#import-file').setInputFiles(file);
    await validate(incoming);
    assert.deepEqual((await download(incoming, 'A-readback')).draft, revised);
    await incoming.locator('#preview').click();
    await play(incoming, revised, after);
    assert.deepEqual(await incoming.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  } finally {
    await incoming.close();
  }
  await page.locator('#history').selectOption('0');
  await page.locator('#revisions summary').click();
  const differences = await page.locator('#difference').innerText();
  assert.match(differences, /5 处变化/);
  for (const change of ['summary', 'questions.0.question', 'questions.0.options.0.text',
    'questions.0.options.0.scores.amiable', 'results.amiable.action']) assert.ok(differences.includes(change));
  await shot(page, 'A-difference');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#restore').click();
  await validate(page);
  const { draft: restored } = await download(page, 'A-restored');
  assert.ok(restored.revision > revised.revision);
  assert.deepEqual(restored, { ...original, revision: restored.revision });
  await page.locator('#preview').click();
  await play(page, restored, before);
  await exit(page);
}

async function create(page) {
  // Enter the copy through visible controls. No file import, in-page helpers,
  // injected state, direct editor calls or generated questionnaire source.
  await page.locator('#new-id').fill('resume-task');
  await page.locator('#blank').tap();
  await page.locator('#basics').tap();
  for (const key of ['name', 'summary', 'purpose', 'audience', 'limitations', 'duration', 'authorNote']) {
    await edit(page, key, copy[key]);
  }
  await select(page, 'theme', 'happiness-source');
  await select(page, 'nearScoreGap', 1);
  await checkFit(page);
  await page.locator('#results').tap();
  await page.locator('#add-result').tap();
  for (const key of ['r1', 'r2', 'r3']) {
    await page.locator('[data-r="' + key + '"]').tap();
    for (const part of ['name', 'headline', 'rationale', 'example', 'strength', 'limitation', 'action']) {
      await edit(page, 'results.' + key + '.' + part, copy.results[key][part]);
    }
    await select(page, 'results.' + key + '.asset', copy.results[key].asset);
  }
  await checkFit(page);
  await page.locator('#questions').tap();
  const directions = ['123', '231', '312', '132', '321', '213'];
  for (const [i, row] of directions.entries()) {
    await page.locator('#add-question').tap();
    const base = 'questions.' + i;
    await edit(page, base + '.question', copy.questions[i].question);
    await page.locator('#add-option').tap();
    for (let j = 0; j < row.length; j++) {
      const option = base + '.options.' + j;
      await edit(page, option + '.text', copy.questions[i].options[j].text);
      await edit(page, option + '.scores.r' + row[j], 1);
    }
  }
  await checkFit(page);
  await validate(page);
  await page.locator('#checks').scrollIntoViewIfNeeded();
  assert.equal(await page.locator('#checks p').filter({ hasText: '已证明可达' }).count(), 3);
  await shot(page, 'B-validation');
  const { draft: validated } = await download(page, 'B-before');
  assert.equal(validated.id, 'resume-task');
  assert.deepEqual(validated, copy);
  assert.deepEqual(validated.results, copy.results);
  assert.equal(validated.nearScoreGap, 1);
  assert.equal(validated.source, null);
  for (const [i, { question, options }] of validated.questions.entries()) {
    assert.equal(question, copy.questions[i].question);
    assert.deepEqual(options.map(o => o.text), copy.questions[i].options.map(o => o.text));
    assert.deepEqual(options.map(o => o.scores), [...directions[i]].map(n => ({ ['r' + n]: 1 })));
  }
  await page.locator('#preview').tap();
  await play(page, validated, pathways[0], { change: true });
  await checkFit(page);
  await shot(page, 'B-report');
  for (const sample of pathways.slice(1)) await play(page, validated, sample, { retry: true });
  await exit(page);
  const { draft } = await download(page, 'resume-task');
  assert.deepEqual(draft, validated);
  enumerate(draft);
}

async function candidate(page) {
  assert.equal(await page.locator('#open-workbench, #new-id, #export').count(), 0);
  // The build has independently verified the file, admission and scope. Derive
  // expected winners only from the editor's fixed totals, never the runtime.
  const registrations = JSON.parse(await readFile(new URL('../../scripts/content-workbench/admissions.json', import.meta.url)));
  const manifest = JSON.parse(await readFile(join(folder, 'internal-manifest.json')));
  const row = registrations.find(record => record.sha256 === manifest.registration.source.draftSha256);
  const draft = JSON.parse(await readFile(new URL(row.file, example)));
  const keys = Object.keys(draft.results);
  const samples = row.vectors.map(([indices, totals]) => {
    const top = Math.max(...totals);
    const winners = keys.filter((_, i) => totals[i] === top);
    const near = keys.filter((_, i) => winners.length === 1 && draft.nearScoreGap === 1 &&
      totals[i] > 0 && totals[i] === top - 1);
    return [indices.map(i => 'ABCDEFGH'[i]).join(''), totals, winners, near];
  });
  if (draft.id === copy.id) {
    assert.deepEqual(samples, pathways.map(([letters, totals, winners, near = []]) => [letters, totals, winners, near]));
  }
  for (const [index, sample] of samples.entries()) {
    await play(page, draft, sample, { change: index === 0, retry: index > 0 });
    await checkFit(page);
    if (index === 0) await shot(page, 'D-report');
  }

  // Returning to a new introduction must not restore a long report's scroll.
  async function checkIntro(stage) {
    await page.locator('.mq-intro-art img').evaluate(image => image.decode());
    const state = await page.locator('[data-quiz-heading]').evaluate(async heading => {
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const { top, bottom } = heading.getBoundingClientRect();
      return { focused: document.activeElement === heading, visible: top >= 0 && bottom <= innerHeight,
        top, bottom, scrollY };
    });
    log(stage, { id: draft.id, ...state });
    assert.ok(state.focused && state.visible, 'The fresh introduction heading must be focused and visible');
  }
  await page.locator('[data-action=restart-test]').scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(() => scrollY > innerHeight));
  // Unloading a report must not re-fetch the intro artwork during pagehide.
  // Both Chromium and WebKit reject that late request under connect-src 'none'.
  const failed = [];
  page.on('requestfailed', request => failed.push(new URL(request.url()).pathname));
  await page.reload();
  const start = page.locator('[data-action=start-test]');
  await start.waitFor();
  await checkIntro('reload');
  assert.deepEqual(failed, []);
  assert.equal(await page.locator('[data-result-key]').count(), 0);

  // Exercise the cached-page lifecycle even when the test browser disables bfcache.
  await start.click();
  await page.locator('[data-option-index="0"]').click();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  assert.equal(await page.locator('[data-preview-revision] > *').count(), 0);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await checkIntro('simulated-restore');
  await start.click();
  assert.equal(await page.locator('[data-quiz-answered]').innerText(), '0');
  assert.equal(await page.locator('[data-option-index][aria-pressed=true]').count(), 0);
  log('reset', { id: draft.id, reload: 'intro', simulatedRestore: 'empty answer sheet', failed });
}

async function journey(browser, site, task, touch) {
  const viewport = touch ? { width: 320, height: 640 } : { width: 1280, height: 880 };
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  const errors = [], requests = [];
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  context.on('weberror', error => errors.push(error.error().message));
  context.on('request', request => requests.push([request.method(), new URL(request.url())]));
  try {
    await page.goto(site.url);
    if (!standalone) {
      const entry = page.locator('#open-workbench');
      if (touch) await entry.tap();
      else await entry.press('Enter');
      await page.waitForURL(site.origin + '/content-workbench/');
    }
    await task(page);
    await checkFit(page);
    assert.deepEqual(errors, []);
    assert.ok(requests.every(([method, url]) => method === 'GET' && url.origin === site.origin && !url.pathname.startsWith('/api/')));
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.deepEqual(await context.cookies(), []);
    log(task.name, { version: browser.version(), viewport, requests: requests.length, storage: 0, result: 'pass' });
  } catch (error) {
    await shot(page, task.name + '-failure');
    console.error(JSON.stringify({ task: task.name, errors, feedback: await page.locator('#feedback').allTextContents() }));
    throw error;
  } finally {
    await context.close();
  }
}

const site = standalone
  ? await (await import('../../scripts/build-workbench-candidate.mjs')).startWorkbenchCandidate(folder)
  : await startContentInspector({ profile: 'v32', directory: target });
let browser;
try {
  browser = await engine.launch({ executablePath });
  if (standalone) await journey(browser, site, candidate, true);
  else {
    await journey(browser, site, heldPreview, false);
    await journey(browser, site, revise, false);
    await journey(browser, site, create, true);
  }
} finally {
  if (browser) await browser.close();
  await site.close();
}
