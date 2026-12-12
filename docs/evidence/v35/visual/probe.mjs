/* Usage: node probe.mjs SOURCE A C OUTPUT [--baseline|--long|--compare] [--chromium|--webkit] */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [source, a, c, out, ...args] = process.argv.slice(2);
const baseline = args.includes('--baseline');
const compare = args.includes('--compare');
const long = args.includes('--long') || compare;
const require = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'));
const playwright = require('playwright');
const load = file => import(pathToFileURL(resolve(source, 'scripts', file)));
const { startCandidateArtifact } = await load('serve-candidate-artifact.mjs');
const { startInternalCandidate } = await load('serve-internal-candidate.mjs');
const digest = async file => createHash('sha256').update(await readFile(file)).digest('hex');
const five = ['spirit-animal','communication-style','happiness-source','ei-person','meeting-role'];
const related = {
  'spirit-animal':['happiness-source','twilight-station-story'],
  'twilight-station-story':['relationship-plans','spirit-animal'],
  'ei-person':['happiness-source','communication-style'],
  'meeting-role':['communication-style','relationship-plans'],
};
const matrix = [
  ['A','spirit-animal',375,667,100,0], ['C','spirit-animal',320,568,100,1],
  ['A','meeting-role',320,568,100,0], ['C','twilight-station-story',375,667,100,0],
  ['A','happiness-source',1280,800,100,3], ['C','meeting-role',1280,800,100,1],
  ['A','communication-style',320,568,200,2], ['C','ei-person',375,667,200,0],
];

async function measureFocus(page) {
  return page.evaluate(longCase => {
    const focus = document.activeElement;
    const rect = focus.getBoundingClientRect();
    const panel = document.querySelector('#modal-content');
    const width = document.documentElement.clientWidth;
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    return {
      ...(longCase ? {top:Math.round(rect.top),bottom:Math.round(rect.bottom),height:Math.round(rect.height)} : {}),
      anchor: focus.dataset.testId || focus.id || focus.dataset.action || focus.tagName,
      visible: rect.top >= -1 && rect.bottom <= innerHeight + 1 && rect.left >= -1 && rect.right <= width + 1 &&
        rect.height > 0 && focus.contains(document.elementFromPoint(x, y)),
      overflow: Math.max(document.documentElement.scrollWidth - width, panel.scrollWidth - panel.clientWidth),
    };
  }, long);
}
const paint = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function tabTo(page, css) {
  for (let i = 0; i < 28; i++) {
    if (await page.evaluate(css => document.activeElement.matches(css), css)) return i;
    await page.keyboard.press('Tab');
  }
  throw Error('Unreachable by Tab: ' + css);
}
async function inspect(page) {
  return page.locator('#modal-content [data-action=open-recommend]').evaluateAll(async buttons => {
    function bounds(el) {
      const box = el.getBoundingClientRect();
      const range = document.createRange();
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        if (!walk.currentNode.data.trim()) continue;
        range.selectNodeContents(walk.currentNode);
        for (const r of range.getClientRects()) {
          if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) return false;
        }
      }
      return el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1 &&
        box.left >= -1 && box.right <= document.documentElement.clientWidth + 1 && box.height >= 44;
    }
    return Promise.all(buttons.map(async button => {
      const id = button.dataset.testId;
      const tile = document.querySelector('#test-cards-grid [data-test-id="' + id + '"]');
      const title = tile.querySelector('strong').textContent;
      const facts = tile.querySelector('.mq-metadata').textContent;
      const minutes = facts.match(/(\d+)\s*分钟/)?.[1];
      const source = tile.querySelector('img');
      const img = button.querySelector('img');
      if (img) await img.decode().catch(() => {});
      const text = button.innerText;
      const image = !!(img && img.naturalWidth && img.getBoundingClientRect().width &&
        new URL(img.src).pathname === new URL(source.dataset.catalogSrc || source.src, document.baseURI).pathname);
      const scenario = text.replace(title,'').replace(/(?:约|分钟|题|幕|次|选择|查看介绍|\d|\s|[·→])/g,'').trim();
      return { id, title, image, text, minutes: !!minutes && text.replace(/\s/g,'').includes(minutes+'分钟'),
        context: scenario.length >= 6, fit: bounds(button), height: Math.round(button.getBoundingClientRect().height) };
    }));
  });
}

async function test(browser, engine, site, [profile, sourceId, width, height, scale, pick]) {
  const touch = width < 800;
  const page = await browser.newPage({ viewport:{width,height}, hasTouch:touch, isMobile:touch, locale:'zh-CN', reducedMotion:'reduce', serviceWorkers:'block' });
  page.setDefaultTimeout(5000);
  const row = { engine, profile, width, height, rootPercent:scale, from:sourceId };
  const name = [engine, profile, width, scale].join('-');
  const snap = async suffix => {
    const file = name+'-'+suffix+'.png';
    await page.screenshot({path:resolve(out,file)});
    (row.screens ??= []).push(file);
  };
  const errors = [];
  const action = id => page.locator('#modal-content [data-action="'+id+'"]');
  await page.route('**/*', route => {
    const req = route.request();
    if (new URL(req.url()).origin === site.origin && req.method() === 'GET') return route.continue();
    errors.push('external request');
    return route.abort();
  });
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(site.origin+'/candidate/');
    const tile = page.locator('#test-cards-grid [data-test-id="'+sourceId+'"]');
    await tile.waitFor();
    if (scale !== 100) await page.evaluate(n => document.documentElement.style.fontSize=n+'%', scale);
    row.rem = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
    assert.equal(await page.locator('#test-cards-grid .mq-test').count(), profile === 'A' ? 5 : 12);
    const n = Number((await tile.locator('.mq-metadata').textContent()).match(/\d+/)[0]);
    await tile.press('Enter');
    await action('start-test').press('Enter');
    for (let i=0; i<n; i++) {
      await action('select-option').first().press('Enter');
      await action('next-question').press('Enter');
    }
    const links = action('open-recommend');
    await links.first().waitFor();
    const ids = profile === 'A' ? five.filter(id => id !== sourceId) : related[sourceId];
    row.ids = await links.evaluateAll(nodes => nodes.map(node => node.dataset.testId));
    assert.deepEqual(row.ids, ids);
    const target = row.target = ids[pick];
    if (compare) {
      assert.ok(long);
      row.previewStyle = '.mq-product .mq-next-art{max-width:clamp(44px,100% - 6.75rem,134px)}';
      await page.addStyleTag({content:row.previewStyle});
    }
    row.tabs = await tabTo(page, '[data-action=open-recommend][data-test-id="'+target+'"]');
    await paint(page);
    const cards = await inspect(page);
    const selected = cards[pick];
    for (const field of ['image','context','minutes','fit']) row[field] = cards.filter(card => card[field]).length;
    row.sample = selected.text.replace(/\s+/g, ' ');
    row.ax = await links.nth(pick).ariaSnapshot();
    row.focus = await measureFocus(page);
    if (long) {
      row.art = await links.nth(pick).locator('img').evaluate(img=>img.getBoundingClientRect().width);
      row.heights = cards.map(c=>c.height);
      row.desc = await links.nth(pick).evaluate(b=>b.getAttribute('aria-describedby').split(' ').map(id=>document.getElementById(id).innerText));
      await snap('focus');
    }
    const sample = !long && engine === 'chromium' && ((width === 375 && profile === 'A') || (width === 320 && profile === 'C')) ||
      !baseline && engine === 'webkit' && ((width === 1280 && profile === 'C') || (scale === 200 && profile === 'A'));
    if (sample) await snap('cards');
    if (touch && width === 320) await links.nth(pick).tap();
    else await page.keyboard.press('Enter');
    await action('start-test').waitFor();
    await paint(page);
    assert.equal(new URL(page.url()).pathname, '/candidate/tests/'+target);
    assert.equal(await page.locator('.mq-intro-main h2').textContent(), selected.title);
    row.intro = await measureFocus(page);
    const back = page.locator('#modal-content [data-report-return]');
    row.back = await back.count();
    if (sample && profile === 'A' && width === 375) await snap('intro');
    if (row.back) {
      row.returnText = (await back.first().innerText()).replace(/\s+/g,' ');
      row.returnAX = await back.first().ariaSnapshot();
      row.hint = await back.first().evaluate(el => {
        const hint = document.getElementById(el.getAttribute('aria-describedby'));
        if (!hint) return null;
        const box = hint.getBoundingClientRect();
        return {text:hint.innerText, within:box.left>=-1 && box.right<=innerWidth+1 &&
          box.width>0 && box.height>0 && getComputedStyle(hint).visibility==='visible'};
      });
      row.returnTabs = await tabTo(page, '[data-report-return], [data-report-return] button, [data-report-return] a');
      await paint(page);
      row.control = await measureFocus(page);
      if (sample && scale === 200) await snap('return');
      await page.keyboard.press('Enter');
      await links.first().waitFor();
      await paint(page);
      row.restored = await measureFocus(page);
      if (long) await snap('restored');
    }
    row.storage = await page.evaluate(() => [localStorage.length, sessionStorage.length]);
    assert.deepEqual(row.storage, [0,0]);
    assert.deepEqual(errors, []);
    if (!baseline) {
      for (const field of ['image','context','minutes','fit']) assert.equal(row[field], ids.length, field);
      assert.ok(row.ax.includes('button') && row.ax.includes(selected.title));
      assert.equal(row.back, 1);
      assert.equal(row.restored.anchor, target);
      assert.equal(row.returnText, '返回上一份报告');
      assert.ok(row.hint?.within && /开始|下一项/.test(row.hint.text) && /返回目录/.test(row.hint.text), 'missing cue');
      assert.equal(new URL(page.url()).pathname, '/candidate/tests/'+sourceId);
      for (const key of ['focus','intro','control','restored']) {
        assert.ok(row[key].visible && row[key].overflow <= 1, key);
      }
    }
    row.result = baseline ? 'observed' : 'pass';
  } catch (error) {
    row.result = 'check';
    row.error = error.message.split('\n').slice(0,4).join(' ');
    if (errors.length) row.errors = errors;
    await snap('check');
    process.exitCode = 1;
  } finally { await page.close(); }
  return row;
}

await mkdir(out, {recursive:true});
const sites = {};
try {
  sites.A = await startCandidateArtifact({root:resolve(a)});
  sites.C = await startInternalCandidate(resolve(c), {profile:'v32'});
  const sha256 = { A:await digest(resolve(a,'artifact-manifest.json')), C:await digest(resolve(c,'internal-manifest.json')) };
  for (const engine of ['chromium','webkit']) {
    if (args.includes(engine === 'chromium' ? '--webkit' : '--chromium')) continue;
    const browser = await playwright[engine].launch();
    const file = resolve(out,engine+'.jsonl');
    const emit = async row => {
      const line = JSON.stringify(row);
      console.log(line);
      await writeFile(file,line+'\n',{flag:'a'});
    };
    try {
      await writeFile(file,'');
      await emit({ engine, browser:browser.version(), playwright:require('playwright/package.json').version, baseline, sha256 });
      for (const item of long ? [['C','spirit-animal',320,568,200,1]] : baseline ? matrix.slice(0,2) : matrix) await emit(await test(browser,engine,sites[item[0]],item));
    } finally { await browser.close(); }
  }
} finally { for (const site of Object.values(sites)) await site.close(); }
