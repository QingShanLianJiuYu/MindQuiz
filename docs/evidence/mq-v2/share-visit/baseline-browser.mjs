import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { startProductCandidate } from './source/scripts/serve-product-candidate.mjs';

const { chromium, webkit } = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const exact = '1b55a5dbbd2480826417d80f39887b079dbd6c01';
const scenarios = [];
const site = await startProductCandidate();
await mkdir('screens',{recursive:true});
const win = '#modal-content';
const id = 'spirit-animal';
const sha = input => createHash('sha256').update(input).digest('hex');

function install() {
  const pending = { clipboard: [], png: [], anchor: [] };
  const clipboard = navigator.clipboard;
  if (clipboard) {
    const nativeWrite = clipboard.writeText.bind(clipboard);
    Object.defineProperty(clipboard,'writeText',{ configurable:true, value(text) {
      const entry = { text, nativeStatus:'waiting',released:false };
      pending.clipboard.push(entry);
      let native;
      try { native = nativeWrite(text); } catch (error) { native = Promise.reject(error); }
      return new Promise((resolve,reject) => {
        native.then(() => {
          entry.nativeStatus = 'fulfilled';
          entry.release = () => { entry.released = true; resolve(); };
        },error => {
          entry.nativeStatus = error.name;
          entry.release = () => { entry.released = true; reject(error); };
        });
      });
    } });
  }
  const nativeEncode = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function(callback,...args) {
    const entry = { variant:this.dataset.cardVariant, nativeStatus:'waiting', released:false, width:this.width,height:this.height };
    pending.png.push(entry);
    return nativeEncode.call(this,blob => {
      entry.nativeStatus = blob ? 'fulfilled' : 'null blob';
      entry.bytes = blob?.size ?? 0;
      entry.release = () => { entry.released = true; callback(blob); };
    },...args);
  };
  const nativeClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.download) pending.anchor.push({ name:this.download, isBlob:this.href.startsWith('blob:') });
    return nativeClick.call(this);
  };
  window.reviewShare = {
    copySupported:Boolean(clipboard),pending,
    inspect(kind) { return pending[kind].map(({release,...rest})=>rest); },
    release(kind,index) { pending[kind][index].release(); },
  };
}

async function scenario(browser, mode, name, use) {
  const phone = mode === 'webkit';
  const context = await browser.newContext({
    viewport:phone ? {width:390,height:844} : {width:1280,height:800},
    hasTouch:phone, isMobile:phone, reducedMotion:'reduce', acceptDownloads:true,
  });
  try {
    if (mode === 'chromium') await context.grantPermissions(['clipboard-read','clipboard-write'],{origin:site.origin});
    const page = await context.newPage();
    const downloads = [];
    const pageErrors = [];
    const nonlocal = [];
    page.on('download', download => downloads.push(download));
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === site.origin && !url.pathname.startsWith('/api/')) return route.continue();
      nonlocal.push(url.origin + url.pathname);
      return route.abort();
    });
    await page.addInitScript(install);
    const perform = element => phone ? element.tap() : element.click();
    const action = action => page.locator(win + ' [data-action="' + action + '"]');
    const heading = page.locator(win + ' [data-quiz-heading]');
    const status = page.locator(win + ' .mq-notice[role="status"]');
    const inspect = kind => page.evaluate(kind => window.reviewShare.inspect(kind), kind);
    const ready = (kind,index) => page.waitForFunction(({kind,index}) => window.reviewShare.pending[kind][index]?.release,{kind,index});
    const release = (kind,index) => page.evaluate(({kind,index}) => window.reviewShare.release(kind,index),{kind,index});
    const focus = () => page.evaluate(() => ({ id:document.activeElement?.id, action:document.activeElement?.dataset.action,
      manual:document.activeElement?.hasAttribute('data-candidate-copy-value'), text:document.activeElement?.textContent.trim().slice(0,90) }));
    const share = async () => {
      await perform(action('candidate-share'));
      await page.locator(win + ' canvas[data-card-variant="invite"]').waitFor();
      assert.equal(await action('candidate-share-toggle').isChecked(),false);
      assert.equal(await heading.innerText(),'预览分享');
    };
    const returnReport = async () => {
      await perform(action('candidate-share-back'));
      await page.locator(win + ' [data-result-key="lion"]').waitFor();
    };
    const chooseRole = async () => {
      await perform(action('candidate-share-toggle'));
      assert.equal(await action('candidate-share-toggle').isChecked(),true);
      await page.locator(win + ' canvas[data-card-variant="role"]').waitFor();
    };
    await page.goto(site.url + 'tests/' + id);
    await perform(action('start-test'));
    for (const [index,letter] of [...'BAAAAAAAAA'].entries()) {
      const label = 'A-' + String(index+1).padStart(2,'0') + '-' + letter;
      await perform(page.locator(win + ' [data-option-id="' + label + '"]'));
      await perform(action('next-question'));
    }
    await page.locator(win + ' [data-result-key="lion"]').waitFor();
    await share();
    const observations = await use({page,downloads,perform,action,heading,status,inspect,ready,release,focus,share,returnReport,chooseRole});
    assert.deepEqual(pageErrors,[]);
    assert.deepEqual(nonlocal,[]);
    const record={engine:mode,version:browser.version(),name, ...observations};
    scenarios.push(record);
    console.log(JSON.stringify(record));
  } finally {
    await context.close();
  }
}
const testCases = {
  'stale clipboard status after return and reenter': async ({page,perform,action,status,inspect,ready,release,focus,share,returnReport,chooseRole}) => {
    await chooseRole();
    assert.equal(await page.evaluate(()=>window.reviewShare.copySupported),true);
    await perform(action('candidate-copy-link'));
    await ready('clipboard',0);
    const native = (await inspect('clipboard'))[0];
    assert.equal(new URL(native.text).pathname,'/candidate/tests/' + id);
    assert.equal(new URL(native.text).search,'');
    await returnReport();
    await share();
    const before = await focus();
    assert.equal(before.id,'test-modal-title');
    assert.equal(await status.count(),0);
    await release('clipboard',0);
    await status.waitFor();
    const after = await focus();
    assert.equal(await action('candidate-share-toggle').isChecked(),false);
    const notice = await status.innerText();
    if (native.nativeStatus === 'fulfilled') {
      assert.match(notice,/已复制测试介绍链接/);
      assert.equal(after.action,'candidate-copy-link');
    } else {
      assert.match(notice,/浏览器无法复制/);
      assert.equal(after.manual,true);
    }
    await page.screenshot({path:'screens/' + (page.viewportSize().width === 390 ? 'webkit' : 'chromium') + '-stale-copy.png'});
    return { nativeClipboard: native.nativeStatus, publicLinkOnly:true, before,after, notice,freshInvitationRemainsPrivate:true };
  },
  'old private PNG blocked; fresh button silently ignored until old result settles': async ({page,downloads,perform,action,status,inspect,ready,release,share,returnReport,chooseRole}) => {
    await chooseRole();
    await perform(action('candidate-download'));
    await ready('png',0);
    const first = (await inspect('png'))[0];
    assert.equal(first.variant,'role');
    assert.ok(first.bytes>0);
    await returnReport();
    await share();
    assert.ok(await action('candidate-download').isEnabled());
    await perform(action('candidate-download'));
    assert.ok(await action('candidate-download').isEnabled());
    assert.equal((await inspect('png')).length,1);
    assert.equal(await status.count(),0);
    await release('png',0);
    await page.waitForTimeout(150);
    assert.deepEqual(await inspect('anchor'),[]);
    assert.equal(downloads.length,0);
    assert.equal(await status.count(),0);
    await perform(action('candidate-download'));
    await ready('png',1);
    const second = (await inspect('png'))[1];
    assert.equal(second.variant,'invite');
    assert.ok(second.bytes>0);
    const waiting = page.waitForEvent('download');
    await release('png',1);
    const downloaded = await waiting;
    assert.equal(await downloaded.failure(),null);
    const bytes=await readFile(await downloaded.path());
    assert.equal(bytes.subarray(1,4).toString(),'PNG');
    assert.equal(bytes.readUInt32BE(16),960);
    assert.match(await status.innerText(),/图片已交给浏览器下载/);
    return { oldNativePngBytes:first.bytes,staleRoleDownloadSuppressed:true,
      freshEnabledFirstTapIgnored:true, retryNativePngBytes:second.bytes,actualDownloadedBytes:bytes.length,actualDownloadMode:second.variant };
  },
  'old copy cancels a current invitation PNG': async ({page,downloads,perform,action,status,inspect,ready,release,share,returnReport}) => {
    await perform(action('candidate-copy-link'));
    await ready('clipboard',0);
    await returnReport();
    await share();
    await perform(action('candidate-download'));
    await ready('png',0);
    const png = (await inspect('png'))[0];
    assert.equal(png.variant,'invite');
    assert.ok(png.bytes>0);
    assert.equal(await action('candidate-download').isEnabled(),false);
    await release('clipboard',0);
    await status.waitFor();
    const notice = await status.innerText();
    assert.match(notice,/已复制测试介绍链接|浏览器无法复制/);
    assert.equal(await action('candidate-download').isEnabled(),true);
    await release('png',0);
    await page.waitForTimeout(150);
    assert.deepEqual(await inspect('anchor'),[]);
    assert.equal(downloads.length,0);
    return { genuineNewInviteBlob:png.bytes, staleClipboardNotice:notice, freshExportCanceledByStaleRedraw:true };
  },
};
let failure;
try {
  for (const [mode,engine,path] of [['chromium',chromium,process.env.MQ_CHROMIUM_EXECUTABLE || chromium.executablePath()],['webkit',webkit,webkit.executablePath()]]) {
    let browser;
    try {
      browser = await engine.launch({headless:true,executablePath:path});
      for (const [name,use] of Object.entries(testCases)) await scenario(browser,mode,name,use);
    } finally {
      await browser?.close();
    }
  }
} catch (error) { failure={ name:error.name, message:error.message, stack:error.stack }; throw error; }
finally {
  const sourceHashes = {};
  for (const file of ['main.js','productShare.js','productView.js']) sourceHashes[file]=sha(await readFile('source/js/'+file));
  await writeFile('share-race-evidence.json',JSON.stringify({exact,sourceHashes,scenarios,failure,
    scope:'Local test; genuine native clipboard/toBlob work, deterministic hold on their app-level promise/callback delivery. Trusted Chromium mouse/WebKit touch. No staged or production site or real account.'},null,2)+'\n');
  await site.close();
}
