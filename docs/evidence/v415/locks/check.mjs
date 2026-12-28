import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [source, dir, engine, output, ...subset] = process.argv.slice(2);
const root = resolve(dir);
const scripts = pathToFileURL(resolve(source, 'scripts') + '/');
const { startCandidateArtifact } = await import(new URL('serve-candidate-artifact.mjs', scripts));
const manifest = await readFile(resolve(root, 'artifact-manifest.json'));
const require = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'));
const log = row => console.log(JSON.stringify(row));
await mkdir(output, { recursive: true });
const site = await startCandidateArtifact({ root });
const browser = await require('playwright')[engine].launch({executablePath:process.env['MQ_' + engine.toUpperCase() + '_EXECUTABLE']});
const viewport = { width: 390, height: 844 };
const id = 'spirit-animal';
const key = 'mindquiz.p02-r01.draft.' + id;
const url = site.origin + '/candidate/tests/' + id;
const day = 86_400_000;
const initial = Date.UTC(2030, 2, 9, 12);
const boundary = initial + day;
const digest = x => createHash('sha256').update(x).digest('hex');
const ctrl = (p, name) => p.locator('#modal-content [data-action="' + name + '"]');
const draft = p => ctrl(p, 'candidate-draft');
const receipt = p => p.locator('[data-candidate-draft-status]');
const message = p => p.locator('#quiz-exit-message');
const stay = p => p.locator('[data-confirm="cancel"]');
const leave = p => p.locator('[data-confirm="exit"]');
const read = p => p.evaluate(k => localStorage.getItem(k), key);
const idle = p => p.locator('.mq-draft:not([aria-busy=true])').waitFor();
const press = (p, name) => ctrl(p,name).press('Enter');
const option = (p,choice) => p.locator('[data-option-id="' + choice + '"]').press('Enter');
const notice = p => p.locator('#modal-content .mq-intro-main [role=status]');
const visible = p => p.locator('#modal-content .mq-intro-main [data-action="start-test"], #modal-content .mq-intro-main [data-action="resume-test"]').first().waitFor();
const delay = ms => new Promise(done => setTimeout(done, ms));
const shot = async (p, name) => {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({path:resolve(output, engine + '-' + name + '.png'),animations:'disabled'});
};
async function time(ctx, now) {
  await ctx.clock.setFixedTime(new Date(now));
  for (const p of ctx.pages()) assert.equal(await p.evaluate(() => Date.now()), now);
}
async function progress(p, choice = 'A-02-B') {
  assert.equal(await p.locator('[data-quiz-current]').innerText(),'2');
  assert.equal(await p.locator('[data-quiz-answered]').innerText(),'2');
  assert.equal(await p.locator('[aria-pressed=true][data-option-id]').getAttribute('data-option-id'), choice);
}
function check(raw, expiresAt, choice = 'A-02-B') {
  const record = JSON.parse(raw);
  assert.equal(record.expiresAt, expiresAt);
  assert.equal(record.questionId, 'A-02');
  assert.deepEqual(record.choices, { 'A-01': 'A-01-C', 'A-02': choice });
}
async function prepare(p) {
  await p.goto(url);
  await press(p,'start-test');
  await option(p,'A-01-C');
  await press(p,'next-question');
  await option(p,'A-02-B');
  await progress(p);
  await draft(p).press('Space');
  await receipt(p).filter({hasText:'已保存进度'}).waitFor();
  await idle(p);
  const raw = await read(p);
  check(raw, boundary);
  return raw;
}
async function resume(p, raw, choice) {
  await p.goto(url);
  await press(p, 'resume-test');
  await progress(p, choice);
  assert.equal(await read(p), raw);
  assert.equal(await draft(p).isChecked(), true);
}
async function held(p) {
  return p.evaluate(async k => (await navigator.locks.query()).held.filter(item => item.name === k && item.mode === 'exclusive').length, key);
}
async function hold(p) {
  await p.evaluate(k => new Promise(notify => {
    window.finished = navigator.locks.request(k, { mode: 'exclusive' }, lock => new Promise(done => {
      window.release = done;
      notify(lock.name);
    }));
  }), key);
  assert.equal(await held(p), 1);
}
async function release(p) {
  await p.evaluate(() => { window.release(); return window.finished; });
  assert.equal(await held(p), 0);
}
async function blockWriter(p) {
  // Gate only the application's next real write callback. It already owns
  // the browser lock and has captured the user's choice, but hasn't written.
  await p.evaluate(k => {
    const locks = navigator.locks;
    const request = locks.request.bind(locks);
    locks.request = (name, opts, callback) => {
      if (name !== k) return request(name, opts, callback);
      delete locks.request;
      window.finished = request(name, opts, async lock => {
        if (!lock) throw new Error('Writer did not acquire the lock');
        await new Promise(done => { window.release = done; });
        return callback(lock);
      });
      return window.finished;
    };
  }, key);
  await option(p, 'A-02-D');
  await p.waitForFunction(() => typeof window.release === 'function');
  assert.equal(await held(p), 1);
}
async function gateRemoval(p) {
  // A diagnostic pause, not an uninstrumented interleaving. Never fabricate
  // a record or replace its bytes. Call the native removal after resumption.
  await p.addInitScript(k => {
    const proto = Storage.prototype;
    const original = proto.removeItem;
    proto.removeItem = function(name) {
      if (name === k && this === localStorage) {
        proto.removeItem = original;
        window.alert('Pause before the native expiry removal');
      }
      return original.call(this, name);
    };
  }, key);
}
async function deny(p, method) {
  await p.evaluate(([k, name]) => {
    const obj = Storage.prototype;
    const original = obj[name];
    window.restore = () => { obj[name] = original; };
    obj[name] = function(item, ...args) {
      if (item === k && this === localStorage) throw new DOMException('QA', 'SecurityError');
      return original.call(this, item, ...args);
    };
  }, [key, method]);
}
async function exercise(ctx, scen, r) {
  if (scen.startsWith('without-')) {
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
  }
  const a = await ctx.newPage();
  const b = await ctx.newPage();
  await time(ctx, initial);
  if (scen === 'busy-start') {
    await b.goto(url);
    await ctrl(b,'start-test').waitFor();
  }
  const raw = await prepare(a);
  if (scen.startsWith('without-')) assert.equal(await a.evaluate(() => navigator.locks), undefined);
  if (scen === 'pause-remove') {
    r.timing='dialog immediately before actual native removal';
    await gateRemoval(b);
    await time(ctx, boundary);
    const dialog = b.waitForEvent('dialog');
    const open = b.goto(url).catch(error => error);
    const interrupt = await dialog;
    try {
      assert.equal(interrupt.message(), 'Pause before the native expiry removal');
      r.lockDuringRemoval = await held(a);
      await option(a, 'A-02-D');
      await idle(a);
      r.writerMessage = await receipt(a).innerText();
      const value = await read(a);
      r.savedBeforeResume = value !== null && value !== raw;
      if (r.savedBeforeResume) {
        check(value, boundary + day, 'A-02-D');
        assert.match(r.writerMessage, /已保存进度/);
      }
    } finally { await interrupt.accept(); }
    const response = await open;
    if (response instanceof Error) throw response;
    await visible(b);
    await delay(100);
    const after = await read(b);
    r.emptyAfterResume = after === null;
    r.afterMessage = await receipt(a).innerText();
    await shot(a,scen);
    if (r.savedBeforeResume && r.emptyAfterResume) throw new Error('A confirmed a new draft, then B deleted it');
    assert.equal(r.lockDuringRemoval, 1);
    assert.equal(r.savedBeforeResume, false);
    assert.equal(r.emptyAfterResume, true);
    assert.doesNotMatch(r.writerMessage, /已保存进度/);
    return;
  }
  if (scen === 'busy-resume') {
    await b.goto(url);
    await ctrl(b,'resume-test').waitFor();
  } else if (!scen.endsWith('intro') && scen !== 'busy-start') {
    await resume(b,raw);
  }
  if (scen === 'busy-clear') {
    await hold(a);
    await draft(b).press('Space');
    await idle(b);
    r.holdMessage = await receipt(b).innerText();
    assert.doesNotMatch(r.holdMessage, /已清除/);
    assert.equal(await read(a),raw);
    await release(a);
    await resume(b,raw);
    r.restored = true;
    return;
  }
  if (['busy-open','gated-open','changed-open','cleared-open','without-changed'].includes(scen)) {
    await time(ctx,boundary-1);
    await b.keyboard.press('Escape');
    await message(b).filter({hasText:'已保存'}).waitFor();
  }
  if (['changed-open','cleared-open','without-changed'].includes(scen)) {
    if (scen === 'cleared-open') await draft(a).press('Space');
    else await option(a,'A-02-D');
    await idle(a);
    const current = await read(a);
    if (scen === 'cleared-open') assert.equal(current,null);
    else check(current, boundary + day - 1, 'A-02-D');
    await time(ctx,boundary);
    await leave(b).press('Enter');
    await stay(b).waitFor();
    assert.equal(await stay(b).evaluate(el=>document.activeElement===el), true);
    r.holdMessage = await message(b).innerText();
    await stay(b).press('Enter');
    await progress(b);
    await draft(b).press('Space');
    await idle(b);
    assert.equal(await read(b),current);
    assert.equal(await draft(b).isChecked(),false);
    if (current) await resume(b,current,'A-02-D');
    else {
      await b.goto(url);
      await ctrl(b,'start-test').waitFor();
      assert.equal(await read(b),null);
    }
    r.staleRetryBlocked=true;
    return;
  }
  if (scen === 'denied-save') {
    await deny(b,'setItem');
    await option(b,'A-02-D');
    await idle(b);
    r.holdMessage=await receipt(b).innerText();
    assert.doesNotMatch(r.holdMessage,/已保存进度/);
    assert.equal(await draft(b).isChecked(),false);
    await b.evaluate(()=>window.restore());
    assert.equal(await read(a),raw);
    await resume(b,raw);
    r.restored=true;
    return;
  }
  await time(ctx,boundary);
  if (['denied-remove','denied-read','without-expiry'].includes(scen)) {
    if (scen.startsWith('denied-')) await deny(b,scen==='denied-read'?'getItem':'removeItem');
    await b.keyboard.press('Escape');
    await message(b).waitFor();
    await delay(100);
    r.holdMessage = await message(b).innerText();
    await stay(b).press('Enter');
    await progress(b);
    assert.equal(await draft(b).isChecked(),false);
    if (scen.startsWith('denied-')) {
      await b.evaluate(()=>window.restore());
      assert.equal(await read(a),raw);
      assert.doesNotMatch(r.holdMessage,/已清除|已保存的本机进度/);
      await b.goto(url);
      await ctrl(b,'start-test').waitFor();
      await notice(b).filter({hasText:'过期'}).waitFor();
      assert.equal(await read(b),null);
      r.cleanupAfterPermission=true;
    } else {
      assert.equal(await read(b),null);
      assert.match(r.holdMessage,/过期/);
      await option(b,'A-02-D');
      assert.equal(await read(b),null);
      await draft(b).press('Space');
      await idle(b);
      const current=await read(b);
      check(current,boundary+day,'A-02-D');
      await resume(a,current,'A-02-D');
      r.explicitRenewal=day;
    }
    return;
  }
  const gated = scen.startsWith('gated-');
  if (gated) {
    r.timing='pause real writer after lock grant, before commit';
    await blockWriter(a);
  } else {
    r.timing='native independent lock holder';
    await hold(a);
  }
  try {
    if (scen.endsWith('intro')) { await b.goto(url); await visible(b); }
    else if (scen==='busy-resume') await press(b,'resume-test');
    else if (scen==='busy-start') await press(b,'start-test');
    else if (scen.endsWith('open')) await leave(b).press('Enter');
    else await b.keyboard.press('Escape');
    await delay(180);
    r.heldAtRead=await held(a);
    r.oldBytesPreserved=await read(a)===raw;
    r.readerMatches=await read(b)===raw;
    r.holdMessage=await b.evaluate(()=>document.querySelector('#quiz-exit-message')?.innerText ??
      document.querySelector('#modal-content .mq-intro-main [role=status]')?.innerText ??
      (document.querySelector('#modal-content [data-quiz-current]') ? 'answering' : null));
    if (['busy-intro','busy-open','gated-exit','gated-intro'].includes(scen)) await shot(b,scen);
  } finally {await release(a);}
  if (!gated && r.oldBytesPreserved) {
    await option(a,'A-02-D');
  }
  await idle(a);
  const fresh = await read(a);
  r.writerMessage = await receipt(a).innerText();
  r.newDraftSaved = fresh !== null && fresh !== raw;
  if (r.newDraftSaved) {
    check(fresh,boundary+day,'A-02-D');
    assert.match(r.writerMessage,/已保存进度/);
    await resume(b, fresh, 'A-02-D');
    r.reloadRestored = true;
  }
  assert.equal(r.heldAtRead,1);
  if (!r.oldBytesPreserved || !r.readerMatches) throw new Error('Expired bytes were removed under a competing draft lock');
  assert.equal(r.newDraftSaved,true);
  assert.ok(r.reloadRestored);
  assert.doesNotMatch(r.holdMessage ?? '', /已清除|已保存的本机进度/);
}

const cases = ['busy-clear','busy-intro','busy-exit','busy-open','busy-resume','busy-start',
  'gated-intro','gated-exit','gated-open','pause-remove','changed-open','cleared-open',
  'denied-read','denied-remove','denied-save','without-expiry','without-changed'];
let failures=0;
try {
  log({engine,version:browser.version(),manifest:digest(manifest),viewport});
  for (const scenario of subset.length ? subset : cases) {
    const ctx = await browser.newContext({viewport});
    ctx.setDefaultTimeout(30000);
    const result={scenario};
    const errors=[];
    ctx.on('page',p=>p.on('pageerror',err=>errors.push(err.name)));
    try {
      assert.ok(cases.includes(scenario));
      await exercise(ctx, scenario,result);
      assert.deepEqual(errors,[]);
      result.passed=true;
    } catch (err) {
      result.passed=false;
      result.problem=err.message.split('\n')[0];
      console.error(scenario, err);
      failures++;
    } finally {
      await ctx.close();
    }
    log(result);
  }
} finally {await browser.close(); await site.close();}
process.exitCode=failures?1:0;
