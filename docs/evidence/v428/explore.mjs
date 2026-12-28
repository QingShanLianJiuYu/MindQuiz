// Real controls, real image decoding and PNG downloads on a verified loopback artifact.
// Only fox.webp decoding is held at a documented boundary. No network interception.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [artifact, source, evidence, expect = 'observe', ...rest] = process.argv.slice(2);
assert.ok(artifact && source && evidence && !rest.length && ['observe', 'before', 'after'].includes(expect),
  'node explore.mjs <artifact> <source> <new-evidence-folder> [observe|before|after]');
const root = resolve(artifact), out = resolve(evidence);
await mkdir(out);
const log = async row => {
  console.log(JSON.stringify(row));
  await appendFile(resolve(out, 'events.jsonl'), JSON.stringify(row) + '\n');
};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const digest = hash(await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json')));
const scripts = pathToFileURL(resolve(source, 'scripts') + '/');
const { chromium, webkit } = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url)('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = internal
  ? await (await import(new URL('serve-internal-candidate.mjs', scripts))).startInternalCandidate(root, {profile:'v32'})
  : await (await import(new URL('serve-candidate-artifact.mjs', scripts))).startCandidateArtifact({ root });
const sequence = '1231422122';
const label = '心测-角色卡-灵魂动物.png';
const invitation = '心测-邀请卡-灵魂动物.png';

function controlFoxDecode() {
  const decode = HTMLImageElement.prototype.decode;
  const probe = window.foxProbe = { pendingPng:0, exports:[] };
  // Observe pending native encodes without changing callbacks or data. A stale
  // download may otherwise finish *after* the last navigation assertion.
  const toBlob = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
    probe.pendingPng++;
    try {
      return toBlob.call(this, blob => {
        try { callback(blob); } finally { probe.pendingPng--; }
      }, ...args);
    } catch (error) {
      probe.pendingPng--;
      throw error;
    }
  };
  probe.arm = holdAll => {
    const gate = probe.active = { holdAll, calls:0, decoded:0, complete:0, failures:0, released:false };
    gate.wait = new Promise(resolve => { gate.release = () => { gate.released=true; resolve(); }; });
  };
  HTMLImageElement.prototype.decode = async function () {
    const gate = probe.active;
    if (!gate || !this.src.endsWith('/assets/p02-r02/fox.webp')) return decode.call(this);
    const n=++gate.calls;
    try {
      await decode.call(this);
      gate.decoded++;
      if (n===1 || gate.holdAll) await gate.wait;
      if (n===1) {
        gate.failures++;
        throw new DOMException('Controlled rejection after native fox.webp decode', 'EncodingError');
      }
    } finally {
      gate.complete++;
    }
  };
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[download]');
    if (a) probe.exports.push({filename:a.download, pending:!!probe.active && !probe.active.released});
  }, true);
}

let browser, page;
const errors = [], files = [];
try {
  browser=await engine.launch({ executablePath });
  await log({engine:engine.name(), version:browser.version(), profile:internal?'v32':'five', digest, sequence, expect});
  page=await browser.newPage({viewport:{width:1280,height:840}, acceptDownloads:true, reducedMotion:'reduce'});
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('download', file => files.push(file));
  await page.addInitScript(controlFoxDecode);
  const action = name => page.locator('[data-action="' + name + '"]');
  const share=action('candidate-share'), toggle=action('candidate-share-toggle');
  const button=action('candidate-download'), back=action('candidate-share-back');
  const status=page.locator('[data-candidate-download-feedback]');
  const canvas=variant => page.locator('.mq-share-preview canvas[data-card-variant="'+variant+'"]');
  const screenshot = name => page.screenshot({ path:resolve(out,name+'.png') });
  const snapshot = () => page.evaluate(() => {
    const {calls, decoded, complete, failures, released} = window.foxProbe.active;
    return {calls, decoded, complete, failures, released, exports:window.foxProbe.exports.length};
  });
  const frame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  async function png(name, bytes) {
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    if (name) await writeFile(resolve(out, name+'.png'), bytes, {flag:'wx'});
    return {sha256:hash(bytes), bytes:bytes.length, width:bytes.readUInt32BE(16), height:bytes.readUInt32BE(20)};
  }
  async function preview(variant, name) {
    const card=canvas(variant);
    await card.waitFor();
    const title=await card.getAttribute('aria-label');
    if (variant==='invite') assert.doesNotMatch(title,/狐狸/);
    else assert.match(title,/狐狸/);
    const base64=await card.evaluate(node => new Promise((resolve,reject) => {
      node.toBlob(blob => {
        if (!blob) return reject(new Error('Empty preview PNG'));
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      },'image/png');
    }));
    return png(name, Buffer.from(base64,'base64'));
  }
  async function downloaded(n, name, filename=label) {
    const item=files[n] ?? await page.waitForEvent('download');
    assert.equal(item.suggestedFilename(),filename);
    assert.equal(await item.failure(),null);
    const bytes=await readFile(await item.path());
    assert.equal(files.length,n+1);
    return png(name, bytes);
  }
  async function enter() {
    await share.press('Enter');
    await canvas('invite').waitFor();
    assert.ok(!await toggle.isChecked());
    assert.equal(await status.textContent(),'');
  }
  async function prepare(holdAll) {
    await enter();
    await page.evaluate(flag=>window.foxProbe.arm(flag),holdAll);
    await toggle.press('Space');
    await page.waitForFunction(()=>window.foxProbe.active.decoded===1);
    assert.ok(await toggle.isChecked());
    assert.equal(await canvas('role').count(),0);
    assert.match(await page.locator('.mq-share-art').innerText(), /正在生成/);
    assert.equal(await page.locator('#mq-share-scope').innerText(),'将加入「狐狸」。');
  }
  async function release() {
    await page.evaluate(()=>window.foxProbe.active.release());
    await page.waitForFunction(()=>window.foxProbe.active.calls===window.foxProbe.active.complete);
    await frame();
    await page.waitForFunction(()=>window.foxProbe.pendingPng===0);
    const probe=await snapshot();
    assert.equal(probe.failures,1);
    assert.equal(probe.decoded,probe.calls);
    return probe;
  }
  async function tryDownload() {
    if (!await button.isEnabled()) return false;
    await button.click();
    return true;
  }
  await page.goto(site.origin+'/candidate/');
  await page.locator('[data-action="open-intro"][data-test-id="spirit-animal"]').click();
  await action('start-test').press('Enter');
  for (const digit of sequence) {
    await page.keyboard.press(digit);
    await action('next-question').press('Enter');
  }
  await share.waitFor();
  assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)), ['fox']);
  assert.equal(await page.locator('.mq-report-heading h2').innerText(), '狐狸');
  const storage=()=>page.evaluate(()=>[localStorage.length, sessionStorage.length]);
  assert.deepEqual(await storage(),[0,0]);

  // Download during the first pending decode. The old implementation completes a second render.
  await prepare(false);
  const enabled=await tryDownload();
  await frame();
  const pending=await snapshot();
  if (pending.calls>1 || expect==='before') await downloaded(0);
  const early=files.length;
  await screenshot('01-pending');
  const finished=await release();
  const rendered=await preview('role','02-preview');
  assert.ok(await canvas('role').evaluate(node=>node.hasAttribute('data-card-art-fallback')));
  assert.match(await page.locator('.mq-share-art').innerText(),/图符/);
  if (!enabled) await button.click();
  const actual=await downloaded(0,'03-downloaded');
  await status.getByText('图片已交给浏览器下载。').waitFor();
  const mismatch=rendered.sha256!==actual.sha256;
  await log({case:'download-pending',enabled,pending,early,finished,rendered,actual,mismatch});
  await screenshot('04-complete');

  // A second independent download from that completed preview must always use its bitmap.
  await button.click();
  const retry=await downloaded(1);
  assert.deepEqual(retry,rendered);
  await log({case:'download-ready',matches:true,retry});
  await back.click();

  // Hold every decode during navigation so even the old second render cannot win the race.
  for (const route of ['withdraw','reopen','close']) {
    await prepare(true);
    const start=files.length;
    const pendingClick=await tryDownload();
    const held=await snapshot();
    assert.equal(held.complete,0);
    if (route==='withdraw') {
      await toggle.press('Space');
    } else {
      await page.keyboard.press('Escape');
      await share.waitFor();
      if (route==='reopen') await enter();
      else {
        await page.keyboard.press('Escape');
        await page.locator('#test-modal').waitFor({state:'hidden'});
      }
    }
    if (route!=='close') await canvas('invite').waitFor();
    const released=await release();
    assert.equal(files.length,start);
    assert.equal(released.exports,start);
    assert.deepEqual(await storage(), [0,0]);
    if (route==='close') {
      assert.ok(await page.locator('#test-modal').isHidden());
      assert.equal(await share.count(),0);
    } else {
      assert.equal(await toggle.isChecked(),false);
      assert.equal(await status.textContent(),'');
      assert.equal(await canvas('role').count(),0);
      assert.equal(await button.isEnabled(),true);
      if (route==='withdraw') {
        const invite=await preview('invite');
        await button.click();
        const exported=await downloaded(start,null,invitation);
        assert.deepEqual(exported,invite);
        await log({case:'new-invitation',matches:true,exported});
      }
      await back.click();
    }
    await log({case:route,pendingClick,held,released,staleDownloads:0});
  }
  const exports=await page.evaluate(()=>window.foxProbe.exports);
  assert.deepEqual(exports.map(row=>row.filename),[label,label,invitation]);
  assert.deepEqual(files.map(file=>file.suggestedFilename()), [label,label,invitation]);
  assert.deepEqual(errors,[]);
  await log({exports,errors,storage:await storage(),mismatch});
  if (expect==='before') {
    assert.equal(pending.calls,2);
    assert.equal(early,1);
    assert.equal(mismatch,true);
  }
  if (expect==='after') {
    assert.equal(finished.calls,1);
    assert.equal(early,0);
    assert.equal(mismatch,false);
  }
} catch(error) {
  if(page&&!page.isClosed()) await page.screenshot({path:resolve(out,'exception.png'),timeout:3000}).catch(()=>{});
  throw error;
} finally {
  await browser?.close();
  await site.close();
}
