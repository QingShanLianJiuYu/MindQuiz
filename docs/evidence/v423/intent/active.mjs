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
const scripts = source ? pathToFileURL(resolve(source, 'scripts') + '/') : new URL('../../../../scripts/', import.meta.url);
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

const path=resolve(process.env.MQ_EVIDENCE);
const key='mindquiz.p02-r01.draft.'+id;
console.log(JSON.stringify({engine:engine.name(),version:browser.version(),digest:createHash('sha256').update(manifest).digest('hex')}));
let failed = 0;
try {
  for (const mode of ['deny-write', 'deny-clear']) {
    const ctx = await browser.newContext({ viewport: {width:375,height:812}, locale:'zh-CN', reducedMotion:'reduce' });
    ctx.setDefaultTimeout(60000);
    const page = await ctx.newPage();
    const writer = await ctx.newPage();
    await intro(writer);
    const old = await prepare(page, 1);
    assert.equal(JSON.parse(old).choices['A-01'], 'A-01-C');
    const resave = mode === 'deny-clear';
    // Hold only the release timer after a successful update. Keep real Web Locks
    // and DOM events. Deny one storage operation on this page, never its successor.
    await page.evaluate(({key,resave}) => {
      const timer = window.setTimeout;
      const set = Storage.prototype.setItem;
      const remove = Storage.prototype.removeItem;
      window.trace = [];
      let denied = false;
      Storage.prototype.setItem = function(name,value) {
        if (key === name) {
          if (trace.length && !resave && !denied) {
            denied = true;
            trace.push('write refused');
            throw new DOMException('Once', 'QuotaExceededError');
          }
          trace.push('write');
          if (trace.length === 1) window.setTimeout = function(callback,ms,...args) {
            if (ms !== 16) return timer.call(window,callback,ms,...args);
            window.setTimeout = timer;
            window.release = callback;
          };
        }
        return set.call(this,name,value);
      };
      Storage.prototype.removeItem = function(name) {
        if (key === name) {
          if (resave && !denied) {
            denied = true;
            trace.push('clear refused');
            throw new DOMException('Once', 'SecurityError');
          }
          trace.push('clear');
        }
        return remove.call(this,name);
      };
    }, {key,resave});
    await select(page, 'B');
    await page.waitForFunction(() => typeof window.release === 'function');
    const mid = await read(page);
    assert.equal(JSON.parse(mid).choices['A-01'], 'A-01-B');
    if (!resave) await select(page, 'A');
    await draft(page).press('Space');
    if (resave) {
      await select(page,'D');
      await draft(page).press('Space');
    }
    assert.ok(await writer.evaluate(key => navigator.locks.request(key,{ifAvailable:true},lock=>!lock),key));
    await page.evaluate(() => window.release());
    await page.locator('.mq-draft:not([aria-busy=true])').waitFor();
    const trace = await page.evaluate(()=>window.trace);
    assert.deepEqual(trace.slice(0,2), ['write',resave?'clear refused':'write refused']);
    const status = page.locator('[data-candidate-draft-status]');
    const notice = await status.innerText();
    const checked = await draft(page).isChecked();
    await status.evaluate(el=>el.scrollIntoView({block:'center'}));
    await page.screenshot({path:resolve(path,mode+'.png')});
    const raw = await read(page);
    assert.equal(await read(writer),raw);
    await page.reload();
    let resumed = null;
    if (raw !== null) {
      await press(page,'resume-test');
      resumed = JSON.parse(raw).choices['A-01'].slice(-1);
      await checkProgress(page,1,1,resumed);
    } else assert.equal(await control(page,'resume-test').count(),0);
    const passed = checked === resave && trace.length === 3 && (resave
      ? trace[2]==='write' && resumed==='D' && notice.includes('本机已保存')
      : trace[2]==='clear' && resumed===null && notice.includes('已清除'));
    if (!passed) failed++;
    console.log(JSON.stringify({mode,trace,notice,checked,resumed,passed}));
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.close();
}
assert.equal(failed,0);
