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
  const page = await browser.newPage({viewport:{width:1280,height:800},locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const modal = page.locator('#modal-content');
  const press = action => modal.locator('[data-action="' + action + '"]').press('Enter');
  await page.goto(site.url+'tests/communication-style');
  await press('start-test');
  for (const digit of '123414') {
    await modal.locator('[data-option-index="' + (Number(digit) - 1) + '"]').press('Enter');
    await press('next-question');
  }
  const menu = modal.locator('.mq-conversation');
  const button = modal.locator('[data-action=candidate-copy-action]');
  await menu.waitFor();
  const values = ['C-01-A','C-02-B','C-03-C','C-04-D','C-05-A','C-06-D'];
  assert.deepEqual(await menu.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value)),values);
  const seen = [];
  for (const id of values) {
    await menu.selectOption(id);
    const line = await modal.locator('.mq-action-note p').innerText();
    const cue = modal.locator('[data-practice-choice]');
    const index = values.indexOf(id);
    assert.equal(await cue.isVisible(), index >= 2);
    if (index >= 2) {
      const selected = await modal.locator('.mq-breakdown li span').nth(index).textContent();
      assert.equal(await cue.textContent(), '第 '+(index+1)+' 题你选了「'+selected+'」。');
    }
    seen.push(line);
  }
  assert.equal(new Set(seen).size,6);
  async function capture(name, element) {
    await element.evaluate(n => n.scrollIntoView({block:'center',behavior:'instant'}));
    await element.focus();
    await page.screenshot({path:resolve(out,name+'.png')});
    assert.ok(await modal.evaluate(n=>n.scrollWidth<=n.clientWidth));
  }
  await capture('desktop',menu);
  await page.setViewportSize({width:320,height:568});
  await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});
  await menu.selectOption('C-02-B');
  await capture('large',menu);
  const size = await menu.evaluate(n=>{
    const clone = n.cloneNode(true);
    clone.style.cssText='width:max-content;max-width:none;position:fixed;visibility:hidden';
    n.after(clone);
    const width=n.getBoundingClientRect().width, uncut=clone.getBoundingClientRect().width;
    clone.remove();
    return {width,uncut};
  });
  await capture('line',button);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({values,seen,size}));
  assert.ok(size.width >= size.uncut, 'the entire selected topic must fit at 320px, 200% type');
} finally {
  await browser.close();
  await site.close();
}
