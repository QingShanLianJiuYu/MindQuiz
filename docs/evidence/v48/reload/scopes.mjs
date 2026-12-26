import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const load=path=>import(pathToFileURL(resolve(path)));
const {startCandidateArtifact}=await load('scripts/serve-candidate-artifact.mjs');
const {startContentInspector}=await load('scripts/serve-content-inspector.mjs');
const {chromium,webkit}=createRequire(join(resolve(process.env.QA_BROWSER_DIR),'package.json'))('playwright');
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium;
const executablePath=engine===webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE;
const [five,v32]=process.argv.slice(2);
const browser=await engine.launch({executablePath});
try {
  for(const scope of ['five','editor']){
    const site=scope==='five'?await startCandidateArtifact({root:five}):await startContentInspector({profile:'v32',directory:v32});
    const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
    const entries=[],errors=[];
    page.setDefaultTimeout(12000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.pathname.endsWith('/start.js'))entries.push(url.pathname);
      return url.origin===site.origin?route.continue():route.abort();
    });
    try{
      await page.goto(site.url);
      if(scope==='editor'){
        await page.locator('#open-workbench').press('Enter');
        await page.locator('#source').selectOption('meeting-role');
        await page.locator('#revise').press('Enter');
        await page.locator('#preview').press('Enter');
      }else await page.locator('.mq-test[data-test-id=meeting-role]').press('Enter');
      await page.locator('[data-action=start-test]').press('Enter');
      await page.locator('[data-quiz-current]').waitFor();
      const scrollRestoration=await page.evaluate(()=>history.scrollRestoration);
      assert.equal(scrollRestoration,'auto');
      assert.deepEqual(errors,[]);
      assert.deepEqual(entries,[]);
      console.log(JSON.stringify({engine:engine.name(),version:browser.version(),scope,scrollRestoration,entries,errors}));
    }finally{await page.close();await site.close()}
  }
}finally{await browser.close()}
