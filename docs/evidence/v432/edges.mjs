import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { startCandidateArtifact } from '../../../scripts/serve-candidate-artifact.mjs';

const root = resolve(process.argv[2]);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const site = await startCandidateArtifact({root});
const { chromium } = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const browser = await chromium.launch({executablePath: process.env.MQ_CHROMIUM_EXECUTABLE});
const errors = [];
try {
  const page = await browser.newPage({viewport:{width:375,height:812}, reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => errors.push(e.name));
  await page.addInitScript(() => {
    window.writes = [];
    Object.defineProperty(navigator,'clipboard',{value:{
      async writeText(text) { window.writes.push(text); },
    }});
    window.addEventListener('copy', e => e.preventDefault(), true);
  });
  const modal = page.locator('#modal-content');
  const action = id => modal.locator('[data-action="'+id+'"]');
  const press = id => action(id).press('Enter');
  const read = () => page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.history'));
  const cards = [];
  const answer = '一件事情有了进展';
  const noAnswer = value => assert.doesNotMatch(value,/一件事情有了进展|H-06-B|data-recall-source/);
  console.log(JSON.stringify({engine:'chromium',version:browser.version(),
    manifest:sha(await readFile(resolve(root,'artifact-manifest.json')))}));
  for (const code of ['121323','121221']) {
    await page.goto(site.origin+'/candidate/tests/happiness-source');
    await press('start-test');
    for (const n of code) {
      await modal.locator('[data-option-index="'+(Number(n)-1)+'"]').press('Enter');
      await press('next-question');
    }
    const main = modal.locator('[data-result-key="achievement"]');
    await main.waitFor();
    const omitted = code === '121323';
    const cue = main.locator('[data-recall-source]');
    assert.equal(await cue.count(),omitted ? 0 : 1);
    if (!omitted) assert.ok((await cue.innerText()).includes(answer));
    const expected = [];
    for (const btn of await action('candidate-copy-action').all()) {
      const content = await btn.evaluate(el=>el.closest('[data-report-block="action"]').querySelector('p').innerText);
      noAnswer(content);
      expected.push(content);
      await btn.press('Enter');
      assert.deepEqual(await page.evaluate(()=>window.writes), expected);
    }
    assert.equal(await read(),null);
    await press('candidate-share');
    const canvas = modal.locator('.mq-share-art canvas');
    await canvas.waitFor();
    assert.equal(await canvas.getAttribute('data-card-variant'),'invite');
    assert.equal(await canvas.getAttribute('data-card-art-fallback'),null);
    noAnswer(await modal.innerHTML());
    const image = Buffer.from(await canvas.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
    const [download] = await Promise.all([page.waitForEvent('download'),press('candidate-download')]);
    const file = download.suggestedFilename();
    assert.equal(file,'mindquiz-happiness-source.png');
    const png = await readFile(await download.path());
    assert.ok(image.equals(png));
    cards.push(sha(png));
    await press('candidate-share-back');
    await main.waitFor();
    assert.equal(await cue.count(),omitted ? 0 : 1);
    console.log(JSON.stringify({code,copyCount:expected.length,invitation:cards.at(-1),file}));
  }
  assert.equal(cards[0],cards[1]);
  await press('candidate-save');
  await modal.getByRole('button',{name:'已保存摘要'}).waitFor();
  const raw = await read();
  const [record] = JSON.parse(raw);
  const winners = record.winners.map(x=>x.key);
  assert.deepEqual(winners,['achievement','freedom']);
  noAnswer(raw);
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[1,0]);
  await page.goto(site.origin+'/candidate/#history-section');
  await page.reload();
  await page.locator('[data-action="candidate-history"][data-record-id="happiness-source"]').press('Enter');
  const reader = modal.locator('.mq-history-reader');
  await reader.waitFor();
  const exercises = reader.locator('button[data-history-practice]');
  assert.equal(await exercises.count(),2);
  for (const btn of await exercises.all()) {
    await btn.press('Enter');
    assert.equal(await btn.getAttribute('aria-expanded'),'true');
    noAnswer(await reader.innerHTML());
  }
  assert.equal(await read(),raw);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({winners,historyFields:Object.keys(record),unchanged:true,errors}));
} finally {
  await browser.close();
  await site.close();
}
