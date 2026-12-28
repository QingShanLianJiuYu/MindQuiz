import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, appendFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source, output, mode = 'baseline', ...extras] = process.argv.slice(2);
assert(artifact && source && output && !extras.length && ['baseline', 'verify'].includes(mode));
const root = resolve(artifact);
const require = createRequire(process.env.QA_BROWSER_DIR ?
  resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const engine = require('playwright')[process.env.MQ_INTERNAL_WEBKIT === '1' ? 'webkit' : 'chromium'];
const executablePath = engine.name() === 'webkit' ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const sha = value => createHash('sha256').update(value).digest('hex');
const manifest = sha(await readFile(resolve(root, 'artifact-manifest.json')));
const { startCandidateArtifact } = await import(pathToFileURL(resolve(source, 'scripts/serve-candidate-artifact.mjs')));
await mkdir(output);
const log = async (event, data) => {
  const line = JSON.stringify({ event, ...data });
  await appendFile(resolve(output, 'record.jsonl'), line + '\n');
  console.log(line);
};
const key = 'mindquiz.p02-r01.history';
const inputs = { fox: 'CDBADBBCAC', dolphin: 'AAAAAACDCB', tie: 'AAAAAAAACB', wolf: 'ADBDABCAAC' };
const action = (tab, name) => tab.locator('[data-action="' + name + '"]');
const raw = tab => tab.evaluate(k => localStorage.getItem(k), key);
const results = tab => tab.locator('#modal-content [data-result-key]').evaluateAll(nodes => nodes.map(n => n.dataset.resultKey));
const site = await startCandidateArtifact({ root });
let browser;
const cases = [], errors = [];
async function answer(tab, type) {
  await tab.goto(site.url + 'tests/spirit-animal');
  await action(tab, 'start-test').press('Enter');
  for (const letter of inputs[type]) {
    await tab.locator('#modal-content [data-option-id$="-' + letter + '"]').press('Enter');
    await action(tab, 'next-question').press('Enter');
  }
  await tab.locator('#modal-content [data-result-key]').first().waitFor();
  assert.deepEqual(await results(tab), type === 'tie' ? ['owl', 'dolphin', 'lion'] : [type]);
  await log('answered', { type, keys: await results(tab) });
}
async function save(tab, expected) {
  let confirmation;
  if (expected === 'wolf') tab.once('dialog', async dialog => {
    confirmation = [dialog.type(), dialog.message()];
    await dialog.accept();
  });
  await action(tab, 'candidate-save').press('Enter');
  await tab.getByRole('button', { name: '已保存摘要', exact: true }).waitFor();
  if (expected === 'wolf') assert.deepEqual(confirmation, ['confirm', '本机只保留这项测试最近一次保存的摘要。用本次结果替换上次摘要吗？']);
  const bytes = await raw(tab);
  assert.deepEqual(JSON.parse(bytes).map(row => [row.testId, row.winners.map(w => w.key)]), [['spirit-animal', [expected]]]);
  await log('saved', { expected, confirmation, bytes: Buffer.byteLength(bytes), sha256: sha(bytes) });
  return bytes;
}
async function watch(tab) {
  await tab.evaluate(historyKey => {
    const trace = [];
    const start = performance.now();
    const emit = (event, props) => trace.push({
      type: event.type, ms: Math.round(performance.now() - start), trusted: event.isTrusted,
      focus: document.hasFocus(), visibility: document.visibilityState, ...props,
    });
    // At window bubble phase the application's key handlers have already run.
    for (const type of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'click']) window.addEventListener(type, e => {
      if (e.target.matches('[data-check-summary], [data-history-practice]')) emit(e, {
        key: e.key, repeat: e.repeat, detail: e.detail, prevented: e.defaultPrevented,
        expanded: e.target.getAttribute('aria-expanded'), label: e.target.textContent,
      });
    });
    window.addEventListener('storage', event => { if (event.key === historyKey) emit(event); });
    document.addEventListener('visibilitychange', e => emit(e));
    for (const type of ['blur', 'focus']) window.addEventListener(type, e => emit(e));
    window.__heldEvents = trace;
  }, key);
}
async function trial(kind, viewport={width:375,height:812}) {
  const context=await browser.newContext({viewport,reducedMotion:'reduce',serviceWorkers:'block'});
  context.setDefaultTimeout(10000);
  context.on('page',t=>t.on('pageerror',e=>errors.push(e.message)));
  const first=await context.newPage(),writer=await context.newPage();
  try {
    await answer(first,'fox');
    const original=await save(first,'fox');
    await answer(first,'dolphin');
    await answer(writer,'wolf');
    const button=first.locator('[data-check-summary]');
    const comparison=first.locator('#mq-local-summary');
    await first.bringToFront();
    await action(first,'candidate-save').press('Shift+Tab');
    const trace=()=>first.evaluate(()=>window.__heldEvents);
    const snapshot=()=>button.evaluate(b=>{
      const box=b.getBoundingClientRect(),style=getComputedStyle(b);
      const message=document.getElementById(b.getAttribute('aria-controls'));
      const note=b.parentElement.previousElementSibling;
      const top=box.top-parseFloat(style.outlineWidth)-parseFloat(style.outlineOffset);
      return {expanded:b.getAttribute('aria-expanded'),message:message.innerText,
        focused:document.activeElement===b, same:b===window.oldButton,top:box.top,
        gap:note?.matches('p.mq-hint')&&b.matches(':focus-visible') ? top-note.getBoundingClientRect().bottom:null,
        x:box.left+box.width/2,y:box.top+box.height/2};
    });
    await button.evaluate(b=>{window.oldButton=b;});
    const initial=await snapshot();
    assert.ok(initial.focused && initial.expanded==='false');
    const shot=suffix=>first.screenshot({path:resolve(output,kind+'-'+suffix+'.png')});
    await shot('focus');
    await first.keyboard.press('Enter');
    const open=await snapshot();
    assert.ok(open.expanded==='true'&&open.message.includes('狐狸'));
    await watch(first);
    if(kind==='space') await first.keyboard.down('Space');
    else {
      await first.mouse.move(open.x,open.y);
      await first.mouse.down();
    }
    const held=await snapshot();
    assert.equal(held.expanded,'true');
    assert.equal(await raw(first),original);
    const updated=await save(writer,'wolf');
    await comparison.filter({hasText:'请重新核对'}).waitFor();
    const revoked=await snapshot();
    assert.equal(revoked.expanded,'false');
    assert.doesNotMatch(revoked.message,/狐狸|狼/);
    await shot('revoked');
    if(process.env.MQ_HOLD_MODIFIER==='1') await first.keyboard.press('Shift');
    if(kind==='space') await first.keyboard.up('Space');
    else await first.mouse.up();
    const released=await snapshot();
    await shot('released');
    const events=await trace();
    assert.ok(events.some(e=>e.type==='storage'&&e.trusted));
    assert.equal(await raw(first),updated);
    assert.equal(await raw(writer),updated);
    const disclosed=released.expanded==='true'&&released.message.includes('狼');
    await log('release',{kind,viewport,initial,open,held,revoked,released,events,disclosed,unchanged:true});
    if(mode==='verify') {
      assert.ok(initial.gap!==null && initial.gap>=0);
      assert.ok(released.same && released.expanded==='false');
      assert.match(released.message,/请重新核对/);
    }
    if(disclosed) await button.press('Enter');
    await button.press('Space');
    assert.match((await snapshot()).message,/狼/);
    await button.press('Space');
    assert.equal((await snapshot()).expanded,'false');
    assert.equal(await raw(first),updated);
    await log('fresh',{kind,opened:true,closed:true,unchanged:true});
    cases.push({kind,disclosed});
  } finally { await context.close(); }
}
try {
  browser=await engine.launch({executablePath});
  await log('setup',{mode,manifest,engine:engine.name(),version:browser.version(),inputs});
  for(const kind of process.env.MQ_HOLD_MODIFIER==='1'?['space']:['space','mouse']) await trial(kind);
  await log('summary',{cases,errors});
  assert.deepEqual(errors,[]);
  if(mode==='verify') assert.ok(cases.every(c=>!c.disclosed));
} finally {
  await browser?.close();
  await site.close();
}
