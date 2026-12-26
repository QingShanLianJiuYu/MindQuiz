import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [source,root,engine,stamp]=process.argv.slice(2);
const expected=JSON.parse(readFileSync(resolve(stamp),'utf8'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const load=(dir,file)=>import(pathToFileURL(resolve(dir,file)));
const {startCandidateArtifact}=await load(source,'scripts/serve-candidate-artifact.mjs');
const {getCandidateTest}=await load(root,'js/productContent.js');
const h=getCandidateTest('happiness-source');
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const server=await startCandidateArtifact({root:resolve(root)});
const v=h.versions.report.split('-').at(-1);
try{
  const manifest=digest(readFileSync(resolve(root,'artifact-manifest.json')));
  assert.equal(expected.manifest,manifest);
  for(const file of ['productContent.js','productView.js','productStorage.js'])assert.equal(expected.five[file],digest(readFileSync(resolve(root,'js',file))));
  const log={engine,version:browser.version(),manifest,v,screen:'344134',letters:'DCAABD',frames:[],errors:[]};
  const page=await browser.newPage({locale:'zh-CN',reducedMotion:'reduce',viewport:{width:320,height:568}});
  page.setDefaultTimeout(45000);
  page.on('pageerror',e=>log.errors.push(e.message));
  const press=l=>l.press('Enter');
  const action=id=>page.locator('[data-action="'+id+'"]');
  await page.goto(server.origin+'/candidate/tests/happiness-source');
  await press(action('start-test'));
  for(const [i,n] of [...log.screen].entries()){
    const button=action('select-option').nth(Number(n)-1);
    assert.equal(await button.getAttribute('data-option-id'),h.questions[i].id+'-'+log.letters[i]);
    await press(button);
    await press(action('next-question'));
  }
  const cards=page.locator('[data-result-key]');
  await cards.first().waitFor();
  assert.deepEqual(await cards.evaluateAll(els=>els.map(el=>el.dataset.resultKey)),['relational','serenity']);
  for(const [width,height,percent] of [[320,568,100],[320,568,200],[390,844,100]]){
    await page.setViewportSize({width,height});
    await page.evaluate(p=>document.documentElement.style.fontSize=p+'%',percent);
    const key='relational';
    await press(page.locator('[data-winner-key="'+key+'"]'));
    const stats=await page.locator('[data-result-key="'+key+'"]').evaluate(async card=>{
      await document.fonts.ready;
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const rect=selector=>{
        const node=card.querySelector(selector);
        if(!node)return null;
        const {top,bottom,height}=node.getBoundingClientRect();
        return {top,bottom,height};
      };
      return {headingFocused:card.querySelector('[data-result-heading]')===document.activeElement,heading:rect('[data-result-heading]'),note:rect('.mq-preference-note'),evidence:rect('[data-report-block="evidence"] h4'),action:rect('[data-report-block="action"] h4')};
    });
    assert.ok(stats.headingFocused&&stats.heading.top>=-1&&stats.heading.bottom<=height+1);
    const file=[v,engine,width,percent].join('-')+'.png';
    await page.screenshot({path:file,animations:'disabled'});
    log.frames.push({width,height,percent,file,...stats});
  }
  assert.deepEqual(log.errors,[]);
  console.log(JSON.stringify(log,null,2));
}finally{await browser.close();await server.close();}
