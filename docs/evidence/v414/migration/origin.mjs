import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const [directory,out]=process.argv.slice(2);
const load=file=>import(pathToFileURL(resolve(file)));
const {startContentInspector}=await load('scripts/serve-content-inspector.mjs');
const {fromTest,versionDraft,parseProgress}=await load('scripts/content-workbench/contract.js');
const {getCandidateTest}=await load('js/productContent.js');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const log=data=>console.log(JSON.stringify(data));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const source=git('rev-parse','HEAD');
const expected='1b5d9dbea3aa0e647ae59b408c7429f134831fd4';
assert.equal(source,expected);
assert.equal(git('status','--porcelain'),'');
const draft=await versionDraft(fromTest(getCandidateTest('happiness-source')));
assert.equal(draft.source.versions.report,'happiness-source-p02-r02-report-v3');
const site=await startContentInspector({profile:'v32',directory:resolve(directory)});
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw.chromium.launch({executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
const page=await browser.newPage({viewport:{width:1200,height:820},locale:'zh-CN',reducedMotion:'reduce'});
const errors=[];
const l=sel=>page.locator(sel);
async function save(button){
  const [item]=await Promise.all([page.waitForEvent('download'),l(button).click()]);
  const name=item.suggestedFilename(), data=await readFile(await item.path());
  if(button==='#export'){
    assert.equal(name,'happiness-source-v1.json');
    assert.deepEqual(JSON.parse(data),draft);
  }else{
    assert.match(name,/^happiness-source-v2-[a-f0-9]{10}\.progress\.json$/u);
    assert.deepEqual(await parseProgress(data.toString()),{...draft,name:'',revision:2});
  }
  await writeFile(resolve(out,name),data,{flag:'wx'});
  await l('#confirm-download').click();
  log({name,bytes:data.length,sha256:sha(data),status:await l('#status').innerText()});
}
try{
  page.setDefaultTimeout(16000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(new URL(r.url()).origin!==site.origin||r.method()!=='GET')errors.push('unexpected request');});
  log({source,version:browser.version(),v32:sha(await readFile(resolve(directory,'internal-manifest.json'))),upstream:draft.source.versions,local:draft.versions});
  await page.goto(site.url);
  await l('#open-workbench').click();
  await l('#source').selectOption('happiness-source');
  await l('#revise').click();
  await l('[data-path=name]').waitFor();
  await l('#validate').click();
  await l('#editor:not([inert])').waitFor();
  await save('#export');
  await l('[data-path=name]').fill('');
  await save('#save-progress');
  assert.deepEqual(errors,[]);
  assert.equal(git('status','--porcelain'),'');
  log({errors,clean:true});
}finally{await browser.close();await site.close();}
