import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root, out, engine = 'chromium', revision = 'v4'] = process.argv.slice(2);
const {startCandidateArtifact} = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const site = await startCandidateArtifact({root});
const PW = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser = await PW[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const digest = createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex');
await mkdir(out);
try {
  console.log(JSON.stringify({engine, version:browser.version(), digest}));
  const page = await browser.newPage({viewport:{width:375,height:812},locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', x=>errors.push(x.message));
  const modal = page.locator('#modal-content');
  const press = x=>modal.locator('[data-action="'+x+'"]').press('Enter');
  const reports = {};
  assert.ok(['v4','v5'].includes(revision));
  for (const digits of ['134333','412111','144332','111121','333333','444314','121141','111112']) {
    await page.goto(site.url+'tests/communication-style');
    await press('start-test');
    for (const d of digits) {
      await modal.locator('[data-option-index="'+(+d-1)+'"]').press('Enter');
      await press('next-question');
    }
    const cards=modal.locator('[data-result-key]');
    await cards.first().waitFor();
    const rows = await cards.evaluateAll(nodes=>nodes.map(node=>({
      winner:node.dataset.resultKey,
      score:node.querySelector('.mq-score-note')?.textContent,
      context:node.querySelector('.mq-preference-note')?.textContent,
      options:[...node.querySelectorAll('li[data-option-id]')].map(row=>row.dataset.optionId),
      decision:node.querySelector('[data-decision-source]')?.textContent,
      heading:node.querySelector('[data-report-block=example] h4').textContent,
      example:node.querySelector('[data-report-block=example] p').textContent,
      action:node.querySelector('[data-report-block=action] p').textContent,
    })));
    const heading = await modal.locator('.mq-report-heading h2').innerText();
    const lead = await modal.locator('.mq-report-heading .mq-lead').innerText();
    const captions=await modal.locator('.mq-result-entry-head .mq-result-headline').allTextContents();
    const near=await modal.locator('[data-near-key]').evaluateAll(items=>items.map(n=>({id:n.dataset.nearKey,first:n.querySelector('p')?.textContent})));
    console.log(JSON.stringify({digits,heading,lead,rows,captions,near}));
    if(revision==='v5'){
      const expected={
        '134333':[/私下/,/第 2、5、6 题.*私下.*数字.*礼物.*讲者/],
        '333333':[/私下/,/第 2、5、6 题.*私下/],
        '412111':[/对方/,/第 1、3、4 题.*先问.*支持.*担心/],
        '144332':[/例子/,/第 2、6 题.*例子.*数字.*讲者/],
        '111121':[/想法/,/第 3、5 题.*倾诉时.*收到心意/],
        '121141':[/要点/,/第 1、2 题.*时间.*数字/],
        '444314':[/立场/,/第 5、6 题.*礼物.*分歧/],
        '111112':[/并列/,/点选/],
      }[digits];
      assert.match(heading,expected[0]);assert.match(lead,expected[1]);
      if(digits==='111112'){
        assert.equal(captions.length,3);
        const one=captions.find(x=>x.includes('担心'));
        assert.match(one,/第 4 题/);assert.doesNotMatch(one,/第 1 题|朋友|支持/);
      }
      for(const {first} of near)assert.match(first,/第 .* 题/);
      for(const row of rows)assert.match(row.score,/计入「/);
    }
    if (digits !== '111112') await page.screenshot({path:resolve(out,digits+'-lead.png')});
    if(revision==='v4' && ['134333','412111','333333'].includes(digits)){
      assert.equal(heading,'先听清彼此需求');
      assert.equal(lead,'先确认对方需要什么');
    }
    if(revision==='v4' && ['144332','111121'].includes(digits)){
      assert.equal(heading,'先说感受与意图');
      assert.equal(lead,'说清感受，也说明缘由');
    }
    reports[digits]=Object.fromEntries(rows.map(row=>[row.winner,row]));
    for(const [idx,row] of rows.entries()) {
      if (digits !== '111112') continue;
      const card=cards.nth(idx);
      await modal.locator('[data-winner-key="'+row.winner+'"]').press('Enter');
      await card.locator('[data-result-heading]').waitFor();
      assert.equal(await card.locator('[data-result-heading]:focus').count(),1);
      await page.screenshot({path:resolve(out,digits+'-'+row.winner+'.png')});
    }
    assert.equal(await modal.evaluate(node=>node.scrollWidth<=node.clientWidth),true);
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await site.close();
}
