import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const [dir,engine='chromium']=process.argv.slice(2);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const source=git('rev-parse','HEAD');
assert.equal(git('status','--porcelain'),'');
const load=file=>import(pathToFileURL(resolve(file)));
const {startContentInspector}=await load('scripts/serve-content-inspector.mjs');
const {verifyVersions}=await load('scripts/content-workbench/contract.js');
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const site=await startContentInspector({profile:'v32',directory:resolve(dir)});
let browser;
try{
  browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
  const context=await browser.newContext({viewport:{width:320,height:568},reducedMotion:'reduce',locale:'zh-CN',acceptDownloads:true});
  const errors=[],pending=[],served={},downloads=[];
  await context.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort());
  context.on('response',response=>{
    const url=new URL(response.url()),file=url.pathname.split('/').at(-1);
    if(!['editor.js','editor.css'].includes(file))return;
    pending.push(response.body().then(bytes=>{
      assert.equal(response.status(),200);
      assert.deepEqual(bytes,readFileSync(join('scripts/content-workbench',file)));
      served[file]=sha(bytes);
    }).catch(()=>errors.push(file)));
  });
  async function fresh(){
    const page=await context.newPage();
    page.setDefaultTimeout(16000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(site.origin+'/content-workbench/');
    await page.locator('#revise').waitFor();
    await page.evaluate(()=>document.documentElement.style.fontSize='200%');
    return page;
  }
  const press=(page,selector)=>page.locator(selector).press('Enter');
  async function download(page,revision){
    const [file]=await Promise.all([page.waitForEvent('download'),press(page,'#export')]);
    const name=file.suggestedFilename(), buffer=readFileSync(await file.path()), item=JSON.parse(buffer);
    assert.equal(name,'spirit-animal-v'+revision+'.json');
    assert.equal(item.revision,revision);
    assert.ok(await verifyVersions(item));
    assert.equal(item.scope,'draft-only');
    assert.equal(item.publication,'pending');
    downloads.push({name,bytes:buffer.length,sha256:sha(buffer)});
    await press(page,'#confirm-download');
    return {item,name,buffer,mimeType:'application/json'};
  }
  const page=await fresh();
  await page.locator('#source').selectOption('spirit-animal');
  await press(page,'#revise');
  const first=await download(page,1);
  await press(page,'#questions');
  await press(page,'[data-q="6"]');
  for(const [from,to] of [['#question-up','#question-up'],['[data-option-up="2"]','[data-option-up="1"]']]){
    await page.locator(from).focus();
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.ok(await page.locator(to).evaluate(el=>el===document.activeElement));
  }
  const second=await download(page,2);
  const expected=structuredClone(first.item);
  const rows=expected.questions;
  [rows[5],rows[6]]=[rows[6],rows[5]];
  const options=rows[5].options;
  [options[1],options[2]]=[options[2],options[1]];
  assert.equal(rows[5].id,'A-07');
  assert.equal(options[1].id,'A-07-C');
  for(const axis of ['content','scoring'])assert.notEqual(first.item.versions[axis],second.item.versions[axis]);
  assert.equal(first.item.versions.report,second.item.versions.report);
  assert.deepEqual(second.item,{...expected,revision:2,versions:second.item.versions});
  await page.close();
  const reader=await fresh();
  await reader.locator('#import-file').setInputFiles([second,first].map(({name,buffer,mimeType})=>({name,buffer,mimeType})));
  await reader.waitForFunction(()=>document.querySelectorAll('#history option').length===2&&!document.querySelector('#editor').inert);
  assert.deepEqual((await download(reader,2)).buffer,second.buffer);
  assert.deepEqual(await reader.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(await context.cookies(),[]);
  await Promise.all(pending);
  assert.deepEqual(Object.keys(served).sort(),['editor.css','editor.js']);
  assert.deepEqual(errors,[]);
  assert.equal(git('status','--porcelain'),'');
  console.log(JSON.stringify({source,manifest:sha(readFileSync(join(dir,'internal-manifest.json'))),engine,
    version:browser.version(),viewport:[320,568],rootScale:2,served,downloads,question:rows[5].id,option:options[1].id,
    heldEnter:'one move',importOrder:[2,1],weightsAndIdsPreserved:true,reportVersionUnchanged:true,errors}));
}finally{await browser?.close();await site.close()}
