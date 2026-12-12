import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [build, engine, option, ...extra] = process.argv.slice(2);
assert.ok(build && ['chromium', 'webkit'].includes(engine) && (!option || option === '--require-progress') && !extra.length,
  'Usage: node readback.mjs <directory containing source/ and a/> <chromium|webkit> [--require-progress]');
const require = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'));
const { startCandidateArtifact } = await import(pathToFileURL(resolve(build, 'source/scripts/serve-candidate-artifact.mjs')));
const root = resolve(build, 'a');
const hash = raw => raw === null ? null : createHash('sha256').update(raw).digest('hex');
const manifest = hash(await readFile(resolve(root, 'artifact-manifest.json')));
const viewport = { width: 320, height: 568 };
const large = process.env.BIG_TYPE === '1';
const { getCandidateTest } = await import(pathToFileURL(resolve(root, 'js/productContent.js')));
const shots = process.env.STALE_SHOTS;
if (shots) await mkdir(shots, { recursive: true });
const shot = async (page, name) => {
  if (shots) await page.screenshot({ path: resolve(shots, engine + '-' + name + '.png') });
};
const log = (stage, fields) => console.log(JSON.stringify({ stage, ...fields }));
const id = 'spirit-animal';
const key = 'mindquiz.p02-r01.draft.' + id;
const vector = 'CDBADB';
const q = n => 'A-' + String(n).padStart(2, '0');
const expected = Object.fromEntries([...vector].map((c, i) => [q(i + 1), q(i + 1) + '-' + c]));
const cursor = 4;
const read = page => page.evaluate(k => localStorage.getItem(k), key);
const stores = page => page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]);
const now = page => page.evaluate(() => Date.now());
const action = (page, name) => page.locator('#modal-content [data-action="' + name + '"]');
const errors = [], dialogs = [];
const site = await startCandidateArtifact({ root });
let browser;

async function screen(page) {
  return page.evaluate(() => {
    const modal = document.querySelector('#modal-content');
    const intro = modal.querySelector('.mq-intro-main');
    const button = name => modal.querySelector('[data-action="' + name + '"]');
    const visible = node => {
      if (!node) return false;
      const rect = node.getBoundingClientRect();
      return rect.top >= 0 && rect.left >= 0 && rect.bottom <= innerHeight && rect.right <= innerWidth &&
        node.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2));
    };
    const text = intro?.innerText || '';
    return {
      viewport: [innerWidth, innerHeight], intro: text,
      start: !!button('start-test'), resume: !!button('resume-test'), restart: !!button('restart-test'),
      resumeVisible: visible(button('resume-test')),
      showsCursor: /第\s*4\s*题/u.test(text), showsCount: /(?:已答|答过|已完成)\s*6(?!\d)/u.test(text),
      question: modal.querySelector('[data-quiz-current]')?.innerText || null,
      answered: modal.querySelector('[data-quiz-answered]')?.innerText || null,
      selected: [...modal.querySelectorAll('[data-option-index][aria-pressed=true]')].map(el => el.dataset.optionId),
      dialog: document.querySelector('[role=alertdialog], dialog[open]')?.innerText || null,
    };
  });
}

try {
  const executablePath = engine === 'webkit' ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
  browser = await require('playwright')[engine].launch({ executablePath });
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, locale: 'zh-CN', reducedMotion: 'reduce' });
  context.setDefaultTimeout(7500);
  context.on('weberror', error => errors.push(error.error().message));
  await context.route('**/*', route => {
    const request = route.request();
    if (request.method() === 'GET' && new URL(request.url()).origin === site.origin) return route.continue();
    errors.push(request.method() + ' ' + request.url());
    return route.abort();
  });
  const stale = await context.newPage(), writer = await context.newPage();
  const url = site.url + 'tests/' + id;
  log('environment', { engine, version: browser.version(), node: process.version,
    playwright: require('playwright/package.json').version, manifest, origin: site.origin, viewport });
  for (const page of [stale, writer]) {
    page.on('dialog', async dialog => {
      dialogs.push({ type: dialog.type(), message: dialog.message() });
      await dialog.dismiss();
    });
    if (large && engine === 'chromium') {
      const devtools = await context.newCDPSession(page);
      await devtools.send('Page.setFontSizes', {fontSizes:{standard:32}});
    } else if (large) {
      await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.fontSize = '200%';
      }));
    }
    await page.goto(url);
    await action(page, 'start-test').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await action(page, 'resume-test').count(), 0);
    assert.deepEqual(await stores(page), [[], []]);
  }
  const initial = await screen(stale);
  assert.deepEqual(initial.viewport, [320, 568]);
  log('both-intros-without-draft', initial);
  await writer.bringToFront();
  await action(writer, 'start-test').tap();
  assert.equal(await action(writer, 'candidate-draft').isChecked(), false);
  const begin = await now(writer);
  await action(writer, 'candidate-draft').tap();
  assert.ok(await action(writer, 'candidate-draft').isChecked());
  for (let n = 1; n <= vector.length; n++) {
    const answer = writer.locator('[data-option-id="' + expected[q(n)] + '"]');
    await answer.tap();
    assert.equal(await answer.getAttribute('aria-pressed'), 'true');
    await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    if (n < vector.length) await action(writer, 'next-question').press('Enter');
  }
  for (let n = vector.length; n > cursor; n--) {
    await action(writer, 'go-back').press('Enter');
    await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  }
  await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  const reached = await screen(writer);
  assert.equal(reached.question, '4');
  assert.equal(reached.answered, '6');
  assert.deepEqual(reached.selected, ['A-04-A']);
  const raw = await read(writer);
  const record = JSON.parse(raw);
  assert.equal(record.questionId, q(cursor));
  assert.deepEqual(record.choices, expected);
  assert.ok(record.expiresAt >= begin + 86400000 && record.expiresAt <= await now(writer) + 86400000);
  assert.deepEqual(await stores(writer), [[key], []]);
  log('opted-in', { ...reached, record, sha256: hash(raw) });
  await shot(writer, 'saved');

  // Refresh only the writer. Neither page may save, resume, or change an
  // answer during the observation of the stale Start button.
  await writer.reload();
  await action(writer, 'resume-test').waitFor();
  const fresh = await screen(writer);
  assert.equal(await read(writer), raw);
  log('fresh-intro', fresh);
  await shot(writer, 'fresh');
  await writer.evaluate(k => {
    window.changes = [];
    addEventListener('storage', e => {
      if (e.key === k || e.key === null) window.changes.push({ key: e.key, removed: e.newValue === null });
    });
  }, key);

  await stale.bringToFront();
  const before = await screen(stale);
  log('stale-intro-before-start', before);
  assert.equal(await read(stale), raw);
  await shot(stale, 'stale');
  const clicked = before.start && await action(stale, 'start-test').isEnabled();
  if (clicked) await action(stale, 'start-test').tap();
  else assert.ok(before.resume, 'A live refresh must present the resume action');
  const immediate = await read(stale);
  // Allow both documents to receive storage notifications without taking
  // another user action or changing either page's draft state.
  await stale.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const after = await screen(stale);
  const latest = await read(writer), other = await read(stale);
  const events = await writer.evaluate(() => window.changes);
  const bytesRetained = raw === immediate && raw === other && raw === latest;
  const expiresAt = JSON.parse(latest)?.expiresAt ?? null;
  log('after-stale-start', { clicked, ...after, dialogs, events, errors, bytesRetained,
    beforeSha256: hash(raw), immediateSha256: hash(immediate), staleSha256: hash(other), writerSha256: hash(latest),
    originalExpiresAt: record.expiresAt, expiresAt, stores: await stores(stale) });
  await shot(stale, 'after');
  assert.deepEqual(errors, []);
  assert.ok(bytesRetained, 'A stale intro must not remove, overwrite, or renew a newer saved draft');
  assert.equal(expiresAt, record.expiresAt);
  assert.deepEqual(events, [], 'Starting from a stale intro must not modify the saved draft');
  assert.deepEqual(await stores(stale), [[key], []]);
  if (option === '--require-progress') assert.ok(fresh.showsCursor && fresh.showsCount && fresh.resumeVisible,
    'The saved intro must distinguish question 4 from six answered items and show Continue on the first screen');
  const test = getCandidateTest(id);
  const rect = node => node.evaluate(el => {
    const modal = document.querySelector('#modal-content');
    const range = document.createRange();
    range.selectNodeContents(el);
    const hit = (x,y) => el.contains(document.elementFromPoint(x,y));
    function geometry({left,top,right,bottom,width,height}) {
      const midX = (left+right)/2;
      return {left,top,right,bottom,width,height,
        visible:left>=-0.5 && top>=-0.5 && right<=innerWidth+0.5 && bottom<=innerHeight+0.5 &&
          hit(midX,top+3) && hit(midX,(top+bottom)/2) && hit(midX,bottom-3)};
    }
    return { text:el.innerText, font:getComputedStyle(el).fontSize,
      rootFont:getComputedStyle(document.documentElement).fontSize,
      viewport:[innerWidth,innerHeight], overflow:[document.documentElement,modal,el].map(x=>x.scrollWidth-x.clientWidth),
      scrollTop:modal.scrollTop, box:geometry(el.getBoundingClientRect()),
      lines:[...range.getClientRects()].map(geometry) };
  });
  const verifyLayout = (metrics, stage, button = false) => {
    assert.deepEqual(metrics.viewport, [320,568]);
    assert.equal(metrics.rootFont, large?'32px':'16px',stage);
    assert.ok(metrics.overflow.every(delta=>delta<=1),stage+' overflow');
    assert.ok(metrics.box.visible,stage+' obscured');
    assert.ok(metrics.lines.length>0 && metrics.lines.every(line=>line.visible),stage+' line obscured');
    if (button) {
      assert.ok(metrics.box.height>=44 && metrics.box.width>=44,stage+' too small');
      assert.ok(metrics.lines.every(line => line.left>=metrics.box.left-0.5 && line.right<=metrics.box.right+0.5 &&
        line.top>=metrics.box.top-0.5 && line.bottom<=metrics.box.bottom+0.5),stage+' text outside button');
    }
  };
  async function inspect(page, title, node, text, button, firstRequired=false) {
    const first = await rect(node);
    log(title+'-initial',first);
    assert.equal(first.text,text);
    if (firstRequired) verifyLayout(first,title,button);
    await node.scrollIntoViewIfNeeded();
    const current = await rect(node);
    log(title+'-in-view',current);
    await shot(page,title);
    verifyLayout(current,title,button);
  }
  for(const [name,page] of [['corrected',stale],['fresh',writer]]) {
    await page.bringToFront();
    const count = page.locator('.mq-resume-count');
    const resume = action(page,'resume-test'), restart = action(page,'restart-test');
    const initial = await Promise.all([count,resume,restart].map(rect));
    log(name+'-first-screen',{large,initial});
    for(const metric of initial) {
      assert.equal(metric.scrollTop,0);
      assert.ok(metric.overflow.every(d=>d<=1));
    }
    const [summary, go, clear] = initial.map(x => x.box);
    assert.ok(summary.bottom <= Math.min(go.top,clear.top));
    assert.ok(go.right <= clear.left || go.bottom <= clear.top, 'Continue and clear buttons overlap or out of order');
    verifyLayout(initial[0],name+'-first-screen-progress',false);
    verifyLayout(initial[1],name+'-first-screen-continue',true);
    if (!large) verifyLayout(initial[2],name+'-first-screen-clear',true);
    await inspect(page,name+'-count',count,'已答 6 / 10 题 · 回到第 4 题',false,true);
    await inspect(page,name+'-continue',resume,'继续答题',true,true);
    await inspect(page,name+'-restart',restart,'清除进度并重答',true,true);
    const intro = page.locator('.mq-intro-grid .mq-aside');
    await inspect(page,name+'-method-title',intro.locator('h3'),'方法与使用范围',false);
    await inspect(page,name+'-method',intro.locator('p').nth(0),test.method,false);
    await inspect(page,name+'-limits',intro.locator('p').nth(1),test.limitations,false);
    await resume.scrollIntoViewIfNeeded();
    await resume.tap();
    await page.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    const continued = await screen(page);
    log(name+'-continued',{...continued,retained:await read(page)===raw});
    assert.equal(continued.question,'4');
    assert.equal(continued.answered,'6');
    assert.deepEqual(continued.selected,['A-04-A']);
    assert.ok(await action(page,'candidate-draft').isChecked());
    assert.equal(await read(page),raw);
    await shot(page,name+'-resumed');
    await page.locator('[data-option-id="A-04-A"]').scrollIntoViewIfNeeded();
    await shot(page,name+'-resumed-selection');
  }
  let previous = cursor;
  for(const n of [3,2,1,2,3,4,5,6]) {
    await action(writer,n<previous?'go-back':'next-question').press('Enter');
    previous=n;
    await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
    const here=await screen(writer);
    log('stored-choice',here);
    assert.equal(here.question,String(n));
    assert.equal(here.answered,'6');
    assert.deepEqual(here.selected,[expected[q(n)]]);
    assert.deepEqual(JSON.parse(await read(writer)).choices,expected);
  }
  await writer.reload();
  await action(writer,'restart-test').waitFor();
  assert.equal(await writer.locator('.mq-resume-count').innerText(),'已答 6 / 10 题 · 回到第 6 题');
  await action(writer,'restart-test').tap();
  await writer.locator('.mq-draft:not([aria-busy="true"])').waitFor();
  const cleared=await screen(writer);
  log('explicit-reset',{...cleared,stores:await stores(writer),errors,dialogs});
  assert.equal(cleared.question,'1');
  assert.equal(cleared.answered,'0');
  assert.deepEqual(cleared.selected,[]);
  assert.equal(await action(writer,'candidate-draft').isChecked(),false);
  assert.deepEqual(await stores(writer),[[],[]]);
  assert.deepEqual(errors,[]);
  assert.deepEqual(dialogs,[]);
  await shot(writer,'cleared');
  log('pass',{large,retained:true,bothContinued:true,allSixChoices:true,cleared:true});
} finally {
  await browser?.close();
  await site.close();
}
