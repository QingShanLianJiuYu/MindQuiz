import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const [root, out, engine, phase] = process.argv.slice(2);
const pw = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const {startContentInspector} = await import(pathToFileURL(resolve('scripts/serve-content-inspector.mjs')));
const site = await startContentInspector({profile:'v32', directory:root});
const browser = await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
try {
  await mkdir(out,{recursive:true});
  const page = await browser.newPage({locale:'zh-CN',reducedMotion:'reduce'});
  const source = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
  await page.goto(site.origin+'/content-workbench/');
  await page.locator('#revise').press('Enter');
  await page.locator('#save-progress').waitFor();
  for (const [width,height,scale] of [[320,568,2],[320,568,1],[390,844,2],[1366,768,1],[780,840,1]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(n=>document.documentElement.style.fontSize=100*n+'%',scale);
    await page.locator('#save-progress').focus();
    await page.locator('.tools .row').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    const measure = await page.evaluate(async()=>{
      await document.fonts.ready;
      const lines={};
      let clipped=false;
      for(const el of document.querySelectorAll('.tools button,.shelf .row button')) {
        const range=document.createRange();
        range.selectNodeContents(el);
        const box=el.getBoundingClientRect();
        const rects=Array.from(range.getClientRects());
        lines[el.id]=new Set(rects.map(r=>Math.round(r.top))).size;
        if(rects.some(r=>r.left<box.left-1||r.right>box.right+1||r.top<box.top-1||r.bottom>box.bottom+1))clipped=true;
      }
      return {lines,clipped,overflow:document.documentElement.scrollWidth>innerWidth,font:getComputedStyle(document.querySelector('#save-progress')).fontSize};
    });
    console.log(JSON.stringify({source,engine,version:browser.version(),width,height,scale,...measure}));
    if (width===320 || width===1366) await page.screenshot({path:join(out,engine+'-'+width+'-'+scale+'.png')});
    if (phase==='after') {
      assert.equal(Object.keys(measure.lines).length,7);
      assert.ok(!measure.overflow&&!measure.clipped);
      assert.ok(Object.values(measure.lines).every(n=>n===1));
      assert.ok(parseFloat(measure.font)>=14*scale);
    }
  }
} finally {await browser.close();await site.close();}
