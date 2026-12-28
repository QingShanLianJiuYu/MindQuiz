import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root, out, engine = 'chromium'] = process.argv.slice(2);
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
  for (const digits of ['2324314','1123132','4141123','2114243','4141143','1411312']) {
    await page.goto(site.url+'tests/ei-person');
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
      count:node.querySelectorAll('.mq-breakdown li').length,
      options:[...node.querySelectorAll('li[data-option-id]')].map(row=>row.dataset.optionId),
      optionsToTry:[...node.querySelectorAll('select option')].map(el=>el.value),
      heading:node.querySelector('[data-report-block=example] h4').textContent,
      example:node.querySelector('[data-report-block=example] p').textContent,
      action:node.querySelector('[data-report-block=action] p').textContent,
    })));
    const near=await modal.locator('[data-near-key]').evaluateAll(nodes=>nodes.map(node=>({
      key:node.dataset.nearKey,action:node.querySelector('p').innerText
    })));
    console.log(JSON.stringify({digits,rows,near}));
    if (digits === '1411312') {
      assert.match(near.find(item => item.key === 'open').action, /拼图.*边角/);
      await modal.locator('[data-near-key=open]').screenshot({path:resolve(out,'puzzle.png')});
    }
    reports[digits]=Object.fromEntries(rows.map(row=>[row.winner,row]));
    for(const [idx,row] of rows.entries()) {
      const card=cards.nth(idx);
      await card.screenshot({path:resolve(out,digits+'-'+row.winner+'.png')});
    }
    assert.equal(await modal.evaluate(node=>node.scrollWidth<=node.clientWidth),true);
  }
  assert.deepEqual(errors,[]);
  assert.notEqual(reports['2324314'].solo.action,reports['1123132'].solo.action);
  assert.notEqual(reports['4141123'].mixed.action,reports['2114243'].mixed.action);
  assert.ok(reports['4141143'].mixed.optionsToTry.includes('SR-06-D'));
} finally {
  await browser.close();
  await site.close();
}
