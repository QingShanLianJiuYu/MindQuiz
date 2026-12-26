import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const [directory,out,engine,run]=process.argv.slice(2);
const load=file=>import(pathToFileURL(resolve(file)));
const {startContentInspector}=await load('scripts/serve-content-inspector.mjs');
const {buildWorkbenchCandidate}=await load('scripts/build-workbench-candidate.mjs');
const sha=data=>createHash('sha256').update(data).digest('hex');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const log=data=>console.log(JSON.stringify(data));
const root='tests/ci/fixtures/workbench-1b5d9db/';
const files=['happiness-source-v1.json','happiness-source-v2-6ec0ae05f0.progress.json'];
const site=await startContentInspector({profile:'v32',directory});
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const records=[];
try{
  log({engine,version:browser.version(),head:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),v32:sha(await readFile(resolve(directory,'internal-manifest.json'))),editor:sha(await readFile('scripts/content-workbench/editor.js')),index:sha(await readFile('scripts/content-workbench/index.html'))});
  for(const filename of files){
    const viewport={width:1248,height:860};
    const page=await browser.newPage({locale:'zh-CN',reducedMotion:'reduce',viewport});
    const prompts=[],errors=[];
    const input=resolve(root,filename);
    const progress=filename.includes('.progress.');
    page.setDefaultTimeout(14000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('dialog',async d=>{prompts.push(d.message());await d.accept()});
    page.on('request',r=>{if(new URL(r.url()).origin!==site.origin||r.method()!=='GET')errors.push('unexpected request')});
    const l=sel=>page.locator(sel);
    const choose=async id=>{await l(id).setInputFiles(input);await l('#editor:not([inert])').waitFor()};
    const row={filename,sha:sha(await readFile(input)),prompts};
    await page.goto(site.origin+'/content-workbench/');
    await l('main.desk').waitFor();
    await choose('#import-file');
    row.ordinary=await l('#feedback').innerText();
    assert.match(row.ordinary,/来源版本/);
    await l('summary').filter({hasText:'迁移旧版'}).click();
    await choose('#upgrade-file');
    row.feedback=await l('#feedback').innerText();
    await l('#feedback').evaluate(n=>n.scrollIntoView({block:'center'}));
    const shot=run+'-'+engine+'-'+(progress?'progress':'complete')+'.png';
    row.screen={file:shot,sha256:sha(await page.screenshot({path:resolve(out,shot),animations:'disabled'}))};
    if(prompts.length){
      assert.match(prompts[0],/报告从 v3 更新到 v4/);
      const [item]=await Promise.all([page.waitForEvent('download'),l(progress?'#save-progress':'#export').click()]);
      const data=await readFile(await item.path());
      row.output={name:item.suggestedFilename(),sha256:sha(data)};
      const downloaded=resolve(out,engine+'-'+row.output.name);
      await writeFile(downloaded,data);
      const gate=async file=>{try{await buildWorkbenchCandidate(file,resolve(out,'unexpected-admission'));return 'built'}catch(err){return err.message.split('\n')[0]}};
      row.refusal={old:await gate(input),migrated:await gate(downloaded)};
      if(!progress){assert.match(row.refusal.old,/来源版本/);assert.match(row.refusal.migrated,/独立准入记录/);}
      else assert.ok([row.refusal.old,row.refusal.migrated].every(str=>str!=='built'));
      await l('#confirm-download').click();
    }
    assert.deepEqual(errors,[]);
    records.push(row);
    log(row);
    await page.close();
  }
  assert.ok(records.every(row=>row.prompts.length===1),'Both v3 downloads must trigger one explicit migration confirmation each');
} finally{await browser.close();await site.close()}
