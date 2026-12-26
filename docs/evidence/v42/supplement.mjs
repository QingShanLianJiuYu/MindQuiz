// node supplement.mjs <source> <artifact> <five|six|v32> <chromium|webkit> <output>
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [source, directory, profile, engine, output] = process.argv.slice(2);
const root = resolve(directory);
const browserType = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright')[engine];
const browser = await browserType.launch({ executablePath: process.env['MQ_' + engine.toUpperCase() + '_EXECUTABLE'] });
const load = name => import(pathToFileURL(resolve(source, 'scripts', name + '.mjs')));
const site = profile === 'five' ? await (await load('serve-candidate-artifact')).startCandidateArtifact({root}) :
  await (await load('serve-internal-candidate')).startInternalCandidate(root,{profile});
const manifest = await readFile(resolve(root, profile === 'five' ? 'artifact-manifest.json' : 'internal-manifest.json'));
const digest = createHash('sha256').update(manifest).digest('hex');
const key = 'mindquiz.p02-r01.draft.spirit-animal';
const read = page => page.evaluate(k => localStorage.getItem(k), key);
const intro = page => page.goto(site.origin + '/candidate/tests/spirit-animal');
const act = (page, name) => page.locator('#modal-content [data-action="' + name + '"]');
const press = (page, name) => act(page, name).press('Enter');
const choose = (page, id) => page.locator('[data-option-id="' + id + '"]').press('Enter');
const status = (page, message) => page.locator('[data-candidate-draft-status]').filter({hasText:message}).waitFor();
const idle = page => page.locator('.mq-draft:not([aria-busy="true"])').waitFor();
const draft = page => act(page, 'candidate-draft');
const before = { 'A-01': 'A-01-C', 'A-02': 'A-02-B' };
async function answer(page) {
  await intro(page);
  await press(page, 'start-test');
  await choose(page, 'A-01-C');
  await press(page, 'next-question');
  await choose(page, 'A-02-B');
  await draft(page).check();
  await status(page, '本机已保存进度');
  const raw = await read(page);
  assert.deepEqual(JSON.parse(raw).choices, before);
  return raw;
}
async function verify(page, number, id) {
  assert.equal(await page.locator('[data-quiz-current]').innerText(), String(number));
  assert.equal(await page.locator('[data-quiz-answered]').innerText(), '2');
  assert.equal(await page.locator('[data-option-id][aria-pressed="true"]').getAttribute('data-option-id'), id);
}
async function capture(page, name) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(im => im.getClientRects().length && im.complete).map(im => im.decode()));
  });
  await page.screenshot({path: resolve(output, engine + '-' + profile + '-' + name + '.png'), animations:'disabled'});
}
async function staleStart(first, second) {
  await intro(first);
  const start = act(first, 'start-test');
  await start.waitFor();
  await first.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const original = await answer(second);
  await first.bringToFront();
  const point = await start.evaluate(el => {
    el.scrollIntoView({block:'end', behavior:'instant'});
    const rect = el.getBoundingClientRect();
    window.presses = [];
    document.addEventListener('pointerdown', e => {
      if (e.isTrusted && e.pointerType === 'mouse') window.presses.push([e.target.closest('[data-action]')?.dataset.action, e.timeStamp]);
    }, {capture:true});
    return [Math.floor(rect.left + rect.width / 2), Math.floor(rect.top + rect.height / 2)];
  });
  await first.mouse.click(...point);
  await first.mouse.click(...point);
  const taps = await first.evaluate(() => window.presses);
  assert.deepEqual(taps.map(x => x[0]), ['start-test', 'restart-test']);
  const gap = taps[1][1] - taps[0][1];
  assert.ok(gap <= 350);
  assert.equal(await read(first), original);
  assert.equal(await read(second), original);
  await first.reload();
  await press(first, 'resume-test');
  await verify(first, 2, 'A-02-B');
  await press(first, 'go-back');
  await idle(first);
  await verify(first, 1, 'A-01-C');
  const stored = JSON.parse(await read(second));
  assert.deepEqual(stored.choices, before);
  assert.equal(stored.questionId, 'A-01');
  await first.reload();
  await act(first, 'restart-test').waitFor();
  await first.waitForTimeout(400);
  await act(first, 'restart-test').tap();
  assert.equal(await first.locator('[data-quiz-current]').innerText(), '1');
  assert.equal(await first.locator('[data-quiz-answered]').innerText(), '0');
  assert.equal(await read(second), null);
  return {gap, reloadedBoth:true, delayedRestart:true};
}
async function exit(first, second, mode, large) {
  const original = await answer(first);
  if (large) await first.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await press(first, 'close-modal');
  const message = first.locator('#quiz-exit-message');
  assert.match(await message.innerText(), /退出前会再次核对/);
  await intro(second);
  await press(second, 'resume-test');
  await verify(second, 2, 'A-02-B');
  if (mode === 'remove') {
    await draft(second).uncheck();
    await status(second, '已清除本机草稿');
  } else {
    await choose(second, 'A-02-D');
    await idle(second);
    await verify(second,2,'A-02-D');
    assert.ok(await draft(second).isChecked());
  }
  const latest = await read(second);
  if (mode === 'remove') assert.equal(latest,null);
  else {
    assert.notEqual(latest,original);
    assert.deepEqual(JSON.parse(latest).choices, {...before,'A-02':'A-02-D'});
  }
  await first.bringToFront();
  const stay = first.locator('[data-confirm="cancel"]');
  const abandon = first.locator('[data-confirm="exit"]');
  await abandon.tap();
  await first.locator('#quiz-exit-message').filter({hasText:'无法确认'}).waitFor();
  assert.ok(await stay.evaluate(node => document.activeElement === node));
  assert.equal(await abandon.innerText(),'放弃并退出');
  await verify(first,2,'A-02-B');
  assert.equal(await draft(first).isChecked(),false);
  assert.equal(await read(first),latest);
  const { width, height } = first.viewportSize();
  for (const button of [stay, abandon]) {
    await button.scrollIntoViewIfNeeded();
    const rect = await button.boundingBox();
    assert.ok(rect.x >= 0 && rect.x + rect.width <= width && rect.y >= 0 && rect.y + rect.height <= height);
  }
  const box = first.locator('.confirm-box');
  assert.ok(await box.evaluate(el => el.clientWidth === el.scrollWidth));
  await box.evaluate(el => { el.scrollTop=0; });
  await capture(first,'conflict-' + mode);
  await stay.tap();
  await status(first, '停止保存');
  await verify(first,2,'A-02-B');
  await choose(first, 'A-02-A');
  await press(first, 'go-back');
  await idle(first);
  await verify(first,1,'A-01-C');
  await press(first, 'next-question');
  await verify(first,2,'A-02-A');
  assert.equal(await read(second),latest);
  await first.reload();
  if (mode === 'remove') {
    await act(first,'start-test').waitFor();
    assert.equal(await act(first,'resume-test').count(),0);
    assert.equal(await read(first),null);
  } else {
    await press(first,'resume-test');
    await verify(first,2,'A-02-D');
    assert.equal(await read(first),latest);
  }
  return {stoppedSaving:true, reloadMatchesWriter:true};
}
try {
  await mkdir(output,{recursive:true});
  for(const mode of ['change','remove','stale']) {
    const large = mode !== 'change';
    const viewport = large ? {width:320,height:568} : {width:390,height:844};
    const context = await browser.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    context.setDefaultTimeout(15000);
    const faults=[];
    context.on('page', page => page.on('pageerror', e => faults.push(e.message)));
    try {
      if(large) await context.addInitScript(() => Object.defineProperty(navigator, 'locks', {value:undefined}));
      const first = await context.newPage(), second = await context.newPage();
      const details = mode === 'stale' ? await staleStart(first,second) : await exit(first,second,mode,large);
      for(const page of [first,second]) assert.equal(await page.evaluate(()=>Boolean(navigator.locks)), !large);
      assert.deepEqual(faults,[]);
      console.log(JSON.stringify({profile, digest, engine, version:browser.version(), viewport, scale:large?2:1, locks:!large, mode, ...details, passed:true}));
    } finally { await context.close(); }
  }
} finally { await browser.close(); await site.close(); }
