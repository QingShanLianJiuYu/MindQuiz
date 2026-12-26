// Run in the source checkout with its five-item artifact. An output directory is optional.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [root, output] = process.argv.slice(2);
assert.ok(root, 'Supply the verified five-item artifact directory.');
const {startCandidateArtifact} = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const {chromium, webkit} = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = sha(await readFile(resolve(root, 'artifact-manifest.json')));
const target = output && resolve(output, engine.name());
if (target) await mkdir(target, {recursive:true});

// Enumerated from the option weights. The greatest observed animal tie has nine winners.
const cases = [
  ['spirit-animal', '3421422313', ['fox']],
  ['spirit-animal', '1111111132', ['owl','dolphin','lion']],
  ['spirit-animal', '1111114112', ['wolf','owl','dolphin','butterfly','lion']],
  ['spirit-animal', '3443422143', ['wolf','eagle','bear','fox','owl','leopard','butterfly','turtle','snake']],
  ['meeting-role', '11111', ['framing','alternatives','verification','coordination','handoff']],
  ['meeting-role', '14253', ['framing']],
  ['happiness-source', '214323', ['relational','freedom']],
  ['happiness-source', '212323', ['freedom','serenity']],
];
const animals = {wolf:'狼', eagle:'鹰', bear:'熊', fox:'狐狸', owl:'猫头鹰', dolphin:'海豚',
  deer:'鹿', leopard:'豹', butterfly:'蝴蝶', turtle:'龟', lion:'狮子', snake:'蛇'};
const invitations = new Map();
const site = await startCandidateArtifact({root});
let browser;

async function journey(id, answers, winners) {
  const animal = id === 'spirit-animal';
  const tied = winners.length > 1;
  const large = winners.length >= 5;
  const viewport = large ? {width:320,height:568} : {width:390,height:844};
  const page = await browser.newPage({viewport, acceptDownloads:true, reducedMotion:'reduce', locale:'zh-CN'});
  page.setDefaultTimeout(15000);
  const action = name => page.locator('[data-action="' + name + '"]');
  const share = action('candidate-share');
  const toggle = action('candidate-share-toggle');
  const button = action('candidate-download');
  const back = action('candidate-share-back');
  const scope = page.locator('#mq-share-scope');
  const focused = async locator => assert.ok(await locator.evaluate(el => el === document.activeElement));
  const errors = [], downloads = [], copies = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('download', download => downloads.push(download.suggestedFilename()));
  const prefix = id + '-' + answers;
  async function capture(name) {
    if (!target || !animal || !['3421422313','1111114112'].includes(answers)) return;
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter(i => i.clientWidth).map(i => i.decode()));
    });
    await page.screenshot({path:resolve(target,prefix + '-' + name + '.png'),animations:'disabled'});
  }
  async function preview(optIn) {
    const kind = !optIn ? 'invite' : tied ? 'tie' : 'role';
    const canvas = page.locator('.mq-share-preview canvas[data-card-variant="' + kind + '"]');
    await canvas.waitFor();
    assert.equal(await page.locator('.mq-share-preview canvas').count(), 1);
    assert.equal(await toggle.count(), animal ? 1 : 0);
    if (animal) assert.equal(await toggle.isChecked(), optIn);
    assert.equal(await action('candidate-copy-link').count(), 0);
    assert.equal(await scope.count(), optIn ? 1 : 0);
    const info = await canvas.evaluate(c => ({
      label:c.getAttribute('aria-label'), drawn:window.cardTexts.get(c), png:c.toDataURL().split(',')[1],
      width:c.width, height:c.height, fallback:c.hasAttribute('data-card-art-fallback'),
      overflow:[document.documentElement,document.querySelector('#modal-content')].some(n => n.scrollWidth > n.clientWidth + 1),
    }));
    assert.equal(info.overflow, false);
    assert.equal(info.fallback, false);
    const shown = await page.locator('.mq-share-preview figcaption').innerText();
    for (const text of [info.label, shown, info.drawn.join(' ')]) {
      assert.doesNotMatch(text, /主分|辅分|本次选择|\d+\s*分|明确议题|协调需求|探索与选择|连接与陪伴|安静与舒缓/);
    }
    if (animal) {
      const names = optIn ? winners.map(k => animals[k]) : [];
      const painted = info.drawn.filter(word => Object.values(animals).includes(word));
      assert.deepEqual(painted,names);
      for (const text of [shown, info.label, optIn ? await scope.innerText() : '']) {
        for (const name of names) assert.ok(text.includes(name));
        if (!optIn) assert.doesNotMatch(text,/狐狸|海豚|猫头鹰|狮子|狼|鹰|熊|鹿|豹|蝴蝶|龟|蛇/);
      }
      assert.equal(await button.innerText(), optIn ? '下载角色卡' : '下载邀请卡');
    }
    return {kind, digest:sha(Buffer.from(info.png,'base64')), width:info.width, height:info.height};
  }
  async function download(card, name) {
    const [file] = await Promise.all([page.waitForEvent('download'), button.press('Enter')]);
    const expected = animal
      ? '心测-' + (card.kind === 'invite' ? '邀请卡' : '角色卡') + '-灵魂动物.png'
      : 'mindquiz-' + id + '.png';
    assert.equal(file.suggestedFilename(),expected);
    assert.equal(await file.failure(),null);
    const bytes = await readFile(await file.path());
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16),960);
    assert.equal(bytes.readUInt32BE(20),card.height);
    assert.equal(sha(bytes),card.digest,'PNG downloaded differs from its visible preview');
    if (target && animal && name === 'opted') await writeFile(resolve(target,prefix + '-role.png'), bytes);
    copies.push({step:name, filename:expected, sha256:card.digest, pixels:[card.width,card.height]});
  }

  try {
    // Observe text actually painted on each canvas, separately from accessible metadata.
    await page.addInitScript(() => {
      const proto = CanvasRenderingContext2D.prototype;
      const original = proto.fillText;
      window.cardTexts = new WeakMap();
      proto.fillText = function (word, ...args) {
        const texts = window.cardTexts.get(this.canvas) ?? [];
        texts.push(word);
        window.cardTexts.set(this.canvas,texts);
        return original.call(this,word,...args);
      };
    });
    await page.goto(site.url + 'tests/' + id);
    await action('start-test').press('Enter');
    for (const position of answers) {
      await page.locator('[data-option-index="' + (Number(position)-1) + '"]').press('Enter');
      await action('next-question').press('Enter');
    }
    await share.waitFor();
    assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(nodes => nodes.map(n => n.dataset.resultKey)),winners);
    if (large) await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    if (tied) {
      await action('candidate-report-actions').press('Enter');
      await focused(share);
    } else if (animal) await capture('entry');
    const entry = await share.innerText();
    await share.press('Enter');
    const invite = await preview(false);
    if (animal && !tied) await capture('default');
    assert.equal(entry,animal && !tied ? '预览邀请卡' : '预览分享');
    if (invitations.has(id)) assert.equal(invite.digest,invitations.get(id),'Different answers changed the default invitation');
    invitations.set(id,invite.digest);
    await download(invite,'default');

    if (animal) {
      await toggle.press('Space');
      await focused(toggle);
      const opted = await preview(true);
      assert.notEqual(opted.digest,invite.digest);
      if (large) await scope.evaluate(el => el.scrollIntoView({block:'center'}));
      await capture('opted');
      await download(opted,'opted');

      // Hold a second personalized export until the user has revoked consent on this same page.
      await page.evaluate(() => {
        const proto = HTMLCanvasElement.prototype;
        const encode = proto.toBlob;
        proto.toBlob = function (callback, ...args) {
          proto.toBlob = encode;
          return encode.call(this, blob => { window.releaseCard = () => callback(blob); }, ...args);
        };
      });
      await button.press('Enter');
      await page.waitForFunction(() => typeof window.releaseCard === 'function');
      await toggle.press('Space');
      await focused(toggle);
      assert.deepEqual(await preview(false),invite);
      await page.evaluate(() => window.releaseCard());
      await download(invite,'revoked');
      await toggle.press('Space');
      assert.deepEqual(await preview(true),opted);
      await back.press('Enter');
      await focused(share);
      await page.keyboard.press('Enter');
      assert.deepEqual(await preview(false),invite);
      await download(invite,'reopened');
    }
    await back.press('Enter');
    await focused(share);
    assert.deepEqual(downloads,copies.map(c => c.filename),'A stale download escaped revocation');
    assert.deepEqual(await page.evaluate(() => [localStorage.length,sessionStorage.length]),[0,0]);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({id,answers,winners,viewport,fontPercent:large?200:100,entry,copies,
      staleDownloadBlocked:animal ? true : undefined, result:'pass'}));
  } finally { await page.close(); }
}

try {
  browser = await engine.launch({executablePath});
  console.log(JSON.stringify({engine:engine.name(), version:browser.version(), manifest}));
  for (const row of cases) await journey(...row);
} finally {
  await browser?.close();
  await site.close();
}
