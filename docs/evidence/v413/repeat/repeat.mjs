import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const [directory,out,engine] = process.argv.slice(2);
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const {startContentInspector}=await import(pathToFileURL(resolve('scripts/serve-content-inspector.mjs')));
const site=await startContentInspector({profile:'v32',directory:resolve(directory)});
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const log=data=>console.log(JSON.stringify(data));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const raw=resolve('scripts/content-workbench/examples/rain-radio.json');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
log({engine,version:browser.version(),source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),manifest:hash(await readFile(resolve(directory,'internal-manifest.json'))),draft:hash(await readFile(raw))});
try{
  for(const kind of ['pause','exit']){
    const page=await browser.newPage({viewport:{width:1160,height:890},locale:'zh-CN',reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(9500);
    const field=page.locator('[data-path="name"]');
    const start=page.locator('[data-action=start-test]');
    const act=page.locator(kind==='pause'?'#pause-preview':'[data-action="close-modal"]').first();
    const state=()=>page.evaluate(()=>({session:!document.querySelector('#session').hidden,focus:document.activeElement.id||document.activeElement.tagName,question:document.querySelector('[data-quiz-current]')?.innerText,chosen:document.querySelector('[aria-pressed=true][data-option-index]')?.dataset.optionId,status:document.querySelector('#status').textContent}));
    const picture=async name=>{
      const file=engine+'-'+kind+'-'+name+'.png';
      const png=await page.screenshot({path:resolve(out,file),animations:'disabled'});
      return {file,sha:hash(png)};
    };
    try {
      await page.goto(site.origin+'/content-workbench/');
      await page.locator('#import-file').setInputFiles(raw);
      await field.waitFor();
      await field.fill('雨停前的城市声音 · 暂存稿');
      await page.locator('#preview').click();
      await start.waitFor();
      if(kind==='pause'){
        await start.click();
        await page.keyboard.press('2');
        assert.equal((await state()).chosen,'q1-o2');
      }
      await act.focus();
      await page.keyboard.down('Enter');
      await page.locator('#editor').waitFor();
      const first=await state();
      assert.equal(first.session,false);
      await page.keyboard.down('Enter');
      await page.keyboard.up('Enter');
      await page.waitForTimeout(160);
      const repeat=await state();
      const evidence=kind==='pause' ? await picture('repeat') : null;
      log({kind,first,repeat,evidence,errors});
      assert.deepEqual(errors,[]);
    }finally {await page.close();}
  }
}finally {await browser.close();await site.close();}
