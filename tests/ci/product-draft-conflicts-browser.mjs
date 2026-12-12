import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source] = process.argv.slice(2);
assert.ok(artifact, 'Provide a standalone candidate directory and optionally its source checkout.');
const root = resolve(artifact);
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const manifest = await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json'));
const scripts = source ? pathToFileURL(resolve(source, 'scripts') + '/') : new URL('../../scripts/', import.meta.url);
const server = internal
  ? await (await import(new URL('serve-internal-candidate.mjs', scripts))).startInternalCandidate(root, { profile: 'v32' })
  : await (await import(new URL('serve-candidate-artifact.mjs', scripts))).startCandidateArtifact({ root });
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const browser = await engine.launch({ executablePath });
const id = 'spirit-animal';
const fox = 'CDBADBBCAC';
const control = (page, action) => page.locator('#modal-content [data-action="' + action + '"]');
const draft = page => control(page, 'candidate-draft');
const select = (page, letter) => page.locator('[data-option-id$="-' + letter + '"]').press('Enter');
const press = (page, action) => control(page, action).press('Enter');
const intro = (page, test = id) => page.goto(server.origin + '/candidate/tests/' + test);

// Only the application writes drafts. Compare its exact bytes without logging answers.
const read = (page, test = id) => page.evaluate(key => localStorage.getItem(key), 'mindquiz.p02-r01.draft.' + test);
const saved = page => page.locator('[data-candidate-draft-status]').filter({ hasText: '本机已保存进度' }).waitFor();
async function checkProgress(page, question, answered, selected = null) {
  assert.equal(await page.locator('[data-quiz-current]').innerText(), String(question));
  assert.equal(await page.locator('[data-quiz-answered]').innerText(), String(answered));
  const picked = page.locator('[data-option-id][aria-pressed=true]');
  if (selected) assert.ok((await picked.getAttribute('data-option-id')).endsWith('-' + selected));
  else assert.equal(await picked.count(), 0);
}

async function prepare(page, count, retain = true, test = id) {
  await intro(page, test);
  await press(page, 'start-test');
  for (let i = 0; i < count; i++) {
    if (i) await press(page, 'next-question');
    await select(page, fox[i]);
  }
  if (retain) {
    await draft(page).check();
    await saved(page);
  }
  const raw = await read(page, test);
  assert.equal(Boolean(raw), retain);
  return raw;
}

async function staleIntro(first, writer) {
  await intro(first);
  await control(first, 'start-test').waitFor();
  await prepare(writer, 6);
  await press(writer, 'go-back');
  await press(writer, 'go-back');
  await checkProgress(writer, 4, 6, fox[3]);
  await writer.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.questionId === 'A-04', 'mindquiz.p02-r01.draft.' + id);
  const latest = await read(writer);
  assert.ok(latest);
  await control(first, 'start-test').click();
  assert.ok(await read(first) === latest, 'Starting from a stale introduction deleted the other draft');
  await control(first, 'resume-test').waitFor();
  const text = await first.locator('#modal-content').innerText();
  assert.match(text, /已答\s*6\s*\/\s*10\s*题/);
  assert.match(text, /第\s*4\s*题/);
  await press(first, 'resume-test');
  assert.ok(await draft(first).isChecked());
  await checkProgress(first, 4, 6, fox[3]);
  await press(first, 'go-back');
  for (let q = 3; q <= 6; q++) {
    if (q > 3) await press(first, 'next-question');
    await checkProgress(first, q, 6, fox[q - 1]);
  }
}

async function staleAnswer(first, writer, action) {
  const finish = action === 'finish' || action === 'finish-saved';
  const previous = await prepare(first, finish ? 10 : 2, action !== 'finish');
  await intro(writer);
  await press(writer, previous ? 'resume-test' : 'start-test');
  await select(writer, 'B');
  if (!previous) {
    await draft(writer).check();
    await saved(writer);
  } else {
    await writer.waitForFunction(([key, before]) => localStorage.getItem(key) !== before,
      ['mindquiz.p02-r01.draft.' + id, previous]);
  }
  const latest = await read(writer);
  assert.ok(latest && latest !== previous, 'The other page must actually change the draft');
  if (finish) {
    await press(first, 'next-question');
    await first.locator('[data-result-key="fox"]').waitFor();
    assert.match(await first.locator('.mq-report-tools .mq-save-hint').innerText(),
      /结果摘要只包含.*保存时间.*续答进度单独保存/);
  } else if (action === 'edit') await select(first, 'A');
  else if (action === 'disable') await draft(first).uncheck();
  else await press(first, action);
  if (!finish) await first.locator('[role="status"]').filter({ hasText: '停止保存' }).first().waitFor();
  assert.ok(await read(first) === latest, action + ' changed another page’s saved progress');
  if (!finish) {
    if (action === 'go-back') await checkProgress(first, 1, 2, fox[0]);
    else if (action === 'next-question') await checkProgress(first, 3, 2);
    else await checkProgress(first, 2, 2, action === 'edit' ? 'A' : fox[1]);
    assert.equal(await draft(first).isChecked(), false);
    const status = first.locator('#modal-content [role="status"]');
    await status.filter({ hasText: /进度/ }).first().waitFor();
    await first.keyboard.press('Escape');
    const exit = await first.locator('.confirm-dialog p').innerText();
    assert.doesNotMatch(exit, /需要重新开始/);
    assert.match(exit, /未保存的选择.*丢失/);
    assert.ok(await read(first) === latest, 'Stored draft must not change');
    assert.doesNotMatch((await status.allInnerTexts()).join(' '), /本机已保存进度|已清除本机草稿/);
  }
}

async function revisedResume(first, writer, remove) {
  await prepare(writer, 2);
  await intro(first);
  await control(first, 'resume-test').waitFor();
  const progress = first.locator('.mq-resume-count');
  assert.match(await progress.innerText(), /第 2 题/);
  if (remove) {
    await draft(writer).uncheck();
    await writer.locator('[data-candidate-draft-status]').filter({ hasText: '已清除本机草稿' }).waitFor();
  } else {
    await press(writer, 'next-question');
    await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  }
  const latest = await read(writer);
  assert.equal(Boolean(latest), !remove);
  await press(first, 'resume-test');
  assert.equal(await first.locator('[data-quiz-current]').count(), 0, 'Do not jump to an unseen draft');
  assert.match(await first.locator('#modal-content').innerText(), /本机进度已改变/);
  assert.ok(await read(first) === latest, 'Stored draft must not change');
  if (remove) {
    await control(first, 'start-test').waitFor();
    assert.equal(await control(first, 'resume-test').count(), 0);
    return;
  }
  assert.match(await progress.innerText(), /第 3 题/);
  await press(first, 'resume-test');
  await checkProgress(first, 3, 2);
  assert.ok(await read(first) === latest, 'Stored draft must not change');
}

async function revisedRestart(first, writer) {
  const original = await prepare(writer, 2);
  await intro(first);
  await control(first, 'restart-test').waitFor();
  await select(writer, 'A');
  await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  const updated = await read(writer);
  assert.ok(updated && original !== updated);
  await press(first, 'restart-test');
  await first.locator('[role="status"]').filter({ hasText: '本机进度已改变' }).waitFor();
  assert.ok(await read(first) === updated, 'Discarding an older version must not clear a more recent one');
  await press(first, 'resume-test');
  await checkProgress(first, 2, 2, 'A');
}

async function restart(first, writer) {
  const other = 'communication-style';
  const keep = await prepare(writer, 1, true, other);
  const current = await prepare(writer, 2);
  await intro(first);
  await control(first, 'restart-test').waitFor();
  assert.ok(await read(first) === current);
  await control(first, 'restart-test').click();
  await checkProgress(first, 1, 0);
  assert.equal(await draft(first).isChecked(), false);
  assert.ok(await read(writer) === null, 'One explicit restart must discard the reviewed draft');
  assert.ok(await read(writer, other) === keep, 'Restart discarded a different test’s draft');
}

console.log(JSON.stringify({ engine: engine.name(), version: browser.version(),
  digest: createHash('sha256').update(manifest).digest('hex') }));
try {
  for (const scenario of ['intro', 'finish', 'finish-saved', 'edit', 'go-back', 'next-question', 'disable', 'restart', 'revised-restart', 'revised-resume', 'cleared-resume']) {
    const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
    context.setDefaultTimeout(4000);
    try {
      const first = await context.newPage();
      const writer = await context.newPage();
      if (scenario === 'intro') await staleIntro(first, writer);
      else if (scenario === 'restart') await restart(first, writer);
      else if (scenario === 'revised-restart') await revisedRestart(first, writer);
      else if (scenario.endsWith('-resume')) await revisedResume(first, writer, scenario === 'cleared-resume');
      else await staleAnswer(first, writer, scenario);
      console.log(JSON.stringify({ scenario, passed: true }));
    } catch (error) {
      console.error(scenario, error);
      process.exitCode = 1;
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
