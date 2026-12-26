import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
const [root, out]=process.argv.slice(2);
const { startCandidateArtifact }=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const {chromium,webkit}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const server=await startCandidateArtifact({root});
await mkdir(out,{recursive:true});
const issues=[];
for(const engine of [chromium,webkit]) {
 const browser=await engine.launch({executablePath:engine===webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE});
 try {
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',locale:'zh-CN'});
  p.setDefaultTimeout(10000);
  const act=n=>p.locator('[data-action="'+n+'"]');
  await p.goto(server.url+'tests/meeting-role');
  await act('start-test').press('Enter');
  assert.equal(await act('select-option').count(),5);
  let selected=[];
  for(const key of ['4','5']) {
    await p.keyboard.press(key);
    selected.push(await p.locator('[data-option-index][aria-pressed=true]').getAttribute('data-option-index'));
    await p.screenshot({path:resolve(out,engine.name()+'-key-'+key+'.png'),animations:'disabled'});
  }
  await act('next-question').press('Enter');
  await p.keyboard.press('5');
  const second=await p.locator('[data-option-index][aria-pressed=true]').count();
  const test={browser:engine.name(),version:browser.version(),selected,second};
  if (selected.join()!=='3,4'||second!==1) issues.push(test);
  console.log(JSON.stringify(test));
 } finally {await browser.close();}
}
await server.close();
assert.deepEqual(issues,[]);
