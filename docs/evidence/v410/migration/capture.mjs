import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [dir,out]=process.argv.slice(2);
const load=file=>import(pathToFileURL(resolve(file)));
const {startContentInspector}=await load('scripts/serve-content-inspector.mjs');
const {parseDraft,verifyVersions}=await load('scripts/content-workbench/contract.js');
const {chromium}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const site=await startContentInspector({profile:'v32',directory:resolve(dir)});
const browser=await chromium.launch({executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
await mkdir(out,{recursive:true});
try{
 for(const [id,target] of [['happiness-source','happiness-source'],['meeting-role','previous-team']]){
  const page=await browser.newPage({locale:'zh-CN',reducedMotion:'reduce',acceptDownloads:true});
  await page.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort());
  await page.goto(site.origin+'/content-workbench/');
  await page.locator('#source').selectOption(id);
  if(target!==id)await page.locator('#new-id').fill(target);
  await page.locator(target===id?'#revise':'#copy').press('Enter');
  await page.locator('[data-path=name]').waitFor();
  await page.locator('#validate').press('Enter');
  await page.locator('#feedback').filter({hasText:'结构校验通过'}).waitFor();
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#export').press('Enter')]);
  const bytes=await readFile(await file.path());
  const draft=parseDraft(bytes.toString('utf8'));
  assert.ok(await verifyVersions(draft));
  assert.equal(draft.source.id,id);
  assert.equal(draft.id,target);
  await writeFile(resolve(out,file.suggestedFilename()),bytes);
  console.log(JSON.stringify({engine:browser.version(),filename:file.suggestedFilename(),source:draft.source,versions:draft.versions,revision:draft.revision,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}));
  await page.locator('#confirm-download').press('Enter');
  await page.close();
 }
}finally{await browser.close();await site.close()}
