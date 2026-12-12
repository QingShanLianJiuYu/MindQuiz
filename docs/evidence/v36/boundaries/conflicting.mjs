import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [root,engine]=process.argv.slice(2);
const {startCandidateArtifact}=await import(pathToFileURL(resolve(root,'source/scripts/serve-candidate-artifact.mjs')));
const site=await startCandidateArtifact({root:resolve(root,'a')});
let browser;
try{
 const {getCandidateTest}=await import(pathToFileURL(resolve(root,'a/js/productContent.js')));
 const t=getCandidateTest('spirit-animal');
 const rows=['fox','wolf'].map(key=>({testId:t.id,testName:t.name,version:t.versions,
   winners:[{key,name:t.results[key].name}],completedAt:'2026-12-01T12:00:00.000Z'}));
 browser=await createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')[engine].launch();
 const tab=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce',serviceWorkers:'block'});
 await tab.route('**/*',route=>new URL(route.request().url()).origin===site.origin&&route.request().method()==='GET'?route.continue():route.abort());
 await tab.goto(site.origin+'/candidate/');
 const key='mindquiz.p02-r01.history';
 await tab.evaluate(({key,rows})=>localStorage.setItem(key,JSON.stringify(rows)),{key,rows});
 await tab.reload();
 const buttons=tab.locator('[data-action="candidate-history"]');
 await buttons.first().waitFor({timeout:7000});
 const labels=await buttons.allInnerTexts();
 const ids=await buttons.evaluateAll(nodes=>nodes.map(n=>n.id));
 if(labels.length===2){
    await buttons.last().click();
    const title=await tab.locator('.mq-history-reader h2').innerText({timeout:3000});
    const practices=await tab.locator('.mq-history-reader [data-history-practice]').count();
    const stable=await tab.evaluate(({key,rows})=>localStorage.getItem(key)===JSON.stringify(rows),{key,rows});
    console.log(JSON.stringify({engine,labels,ids,clicked:labels[1],title,practices,stable}));
    assert.ok(stable&&practices===0);
    if(title===rows[0].winners[0].name||ids[0]===ids[1])process.exitCode=1;
 }else console.log(JSON.stringify({engine,labels,ids}));
}finally{await browser?.close();await site.close()}
