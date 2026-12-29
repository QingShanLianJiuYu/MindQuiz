import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const [root] = process.argv.slice(2);
const { startCandidateArtifact } = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const { chromium, webkit } = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const site = await startCandidateArtifact({ root });
console.log(JSON.stringify({ manifest: createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex') }));
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch({ executablePath: engine === chromium ? process.env.MQ_CHROMIUM_EXECUTABLE : process.env.MQ_WEBKIT_EXECUTABLE });
    try {
      for (const mode of ['catalog-back','reloaded-back','forward-back']) {
        const page = await browser.newPage({viewport:{width:375,height:812}});
        let stage = 'start', crashed = false;
        page.on('crash', () => { crashed = true; });
        try {
          const modal = page.locator('#modal-content');
          const press = action => modal.locator('[data-action="'+action+'"]').press('Enter');
          await page.goto(site.origin + '/candidate/' + (mode === 'direct' ? 'tests/happiness-source' : ''));
          if (mode !== 'direct') await page.locator('.mq-test[data-test-id="happiness-source"]').press('Enter');
          await modal.locator('[data-action=start-test]').waitFor();
          if(mode==='reloaded-back') await page.reload();
          if(mode==='forward-back') { await page.goBack(); await page.goForward(); }
          await press('start-test');
          for (const n of '344134') {
            await modal.locator('[data-option-index="'+(n-1)+'"]').press('Enter');
            await press('next-question');
          }
          const tie = modal.locator('.mq-tie-score');
          assert.equal(await tie.innerText(),'2 个方向各得 8 分');
          if(mode !== 'catalog-control') {
            await press('candidate-share');
            await modal.locator('.mq-share-preview canvas').waitFor();
            if(mode.endsWith('-back')) await page.goBack();
            else await page.keyboard.press('Escape');
            await page.waitForFunction(()=>!!document.querySelector('.mq-tie-score') || location.pathname==='/candidate/' || !!document.querySelector('[data-action=start-test]'));
            console.log(JSON.stringify({mode,engine:engine.name(),path:new URL(page.url()).pathname,report:await tie.count()}));
            if(!await tie.count())continue;
          }
          assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
          stage = 'reload';
          await page.reload();
          stage = 'intro';
          await modal.locator('[data-action=start-test]').waitFor();
          assert.equal(await modal.locator('[data-result-key],.mq-share-preview').count(),0);
          console.log(JSON.stringify({engine:engine.name(),version:browser.version(),mode,stage,crashed}));
        } catch(error) {
          if(!crashed || stage!=='reload') throw error;
          console.log(JSON.stringify({engine:engine.name(),version:browser.version(),mode,stage,crashed,error:error.message.split('\n')[0]}));
          process.exitCode = 1;
        } finally {await page.close().catch(()=>{});}
      }
    } finally {await browser.close();}
  }
} finally {await site.close();}
