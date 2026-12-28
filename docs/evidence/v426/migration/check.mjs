// Trusted local source directories. The editor UI and downloads are stubbed.
// Usage: node check.mjs <v5 source> <v4 source> [--red | v32 artifact]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [root,previous,target]=process.argv.slice(2);
assert(root&&previous);
const red=target==='--red';
const read=(path,tree=root)=>readFileSync(resolve(tree,path));
const load=(path,tree=root)=>import(pathToFileURL(resolve(tree,path)));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const work='scripts/content-workbench/',content='js/productContent.js',id='communication-style';
// Use the repository's earlier editor harness, not another copy of the UI stubs.
const {editor}=await load('docs/evidence/v424/migration/editor.mjs');
const {reserved}=await load(work+'site.mjs');
const before=await load(content,previous);
const oldCatalog=before.listCandidateTests();
const legacyCode=read(work+'editor.js',previous).toString();
const legacyContract=await load(work+'contract.js',previous);
const legacy=()=>editor(legacyCode,legacyContract,oldCatalog,reserved);
const contract=await load(work+'contract.js');
const tests=structuredClone((await load(content)).listCandidateTests());
const voice=tests.find(t=>t.id===id);
const v4=before.getCandidateTest(id);
assert.equal(v4.versions.report,'communication-style-p02-r02-report-v4');
const version='communication-style-p02-r02-report-v5';
const originalTarget=voice.versions.report;
assert.equal(originalTarget,version);
assert.deepEqual(voice,{...v4,versions:{...v4.versions,report:version}});
assert.equal(tests.length,5);
const code=red?legacyCode:read(work+'editor.js').toString();
const open=()=>editor(code,contract,tests,reserved);
const file=({name,buffer})=>new File([buffer],name,{type:'application/json'});
const test=read('tests/ci/workbench-source-browser.mjs').toString();
const cut=(a,b)=>{
  const i=test.indexOf(a),end=test.indexOf(b,i);
  assert(i>=0 && end>i,a);
  return test.slice(i,end);
};
const deps={assert,sha,...contract,getCandidateTest:id=>tests.find(t=>t.id===id),
  raw:read('docs/evidence/v33/report-trial/spirit-animal-v2.json'),
  archivedFile(commit,name,digest){
    const buffer=read('tests/ci/fixtures/workbench-'+commit+'/'+name);
    assert.equal(sha(buffer),digest);
    return {name,buffer};
  }};
// Extract only the trusted test matrix, known file hashes and assertions. Do not start Playwright.
const cases=[
  cut('const original = JSON.parse(raw)','const site = await'),
  cut('const json = draft','const history = page'),
  cut('async function previous(','// Original downloads.'),
  cut('function progress(draft)','async function migrations('),
  cut('  const communicationV2 =','  for (const invalid of [\n    json({ ...teamV2'),
  cut('  const conversationContent =','  for (const [old, version, content, downloads]'),
  'const corrupt='+cut('for (const invalid of [\n    json({ ...teamV2','  ]) {').split(' of ')[1]+'];',
  'const invalid='+cut('for (const [old, versions] of [','  ]) {').split(' of ')[1]+'];',
  'const valid='+cut('for (const [old, version, content, downloads] of [','  ]) {').split(' of ')[1]+'];',
  'return {valid,invalid,corrupt,json,progress,communicationV2,communicationV3,communicationV4,communicationFiles,conversationFiles,',
  'inputs(old,downloads){'+cut('    const unfinished = old === happinessV4','    if (old === animalV3) {')+'return inputs;},',
  'checkSaved(old,saved){'+cut('        if (old === team || old === teamV2)', '        await page.reload();')+'},',
  'checkFull(old,inputs,input,full){'+cut('      if (old === team) {','      results.push({ from:')+'}};'
];
const make=Function(...Object.keys(deps),'return (async()=>{'+cases.join('\n')+'})();');
const c=await make(...Object.values(deps));
const {valid,invalid,corrupt,json,progress}=c;
const header={editor:sha(code),oldEditor:sha(legacyCode),matrix:sha(test),contract:sha(read(work+'contract.js')),oldSource:sha(read(content,previous))};
assert.equal(header.oldEditor,'321d3493f2b5b12efc79399d081a05d62bf6d3c8d3e4b43b8e8d5fcbfaa56252');
assert.equal(header.oldSource,'70d939c4367aa09e2adf7f0cf31b69e28db8114e20d5c720881492cb2d926684');
assert.deepEqual(read(work+'contract.js'),read(work+'contract.js',previous));
if(red){
 const failures=[];
 for(const [old,,,downloads] of valid.filter(([a])=>a.source.id===id)){
   for(const input of c.inputs(old,downloads)){
     const e=open();let failure;
     try{await e.upgrade(file(input));}catch(err){failure=err.message;}
     failures.push({from:old.source.versions.report,file:input.name,hash:sha(input.buffer),error:failure,prompts:e.prompts.length});
   }
 }
 console.log(JSON.stringify({...header,originalTarget,catalogVersion:voice.versions.report,failures},null,2));
 if(failures.some(r=>r.error))process.exitCode=1;
}else await run();
async function run(){
 const html=read(work+'index.html').toString();
 assert.match(html,/沟通风格报告 v2、v3、v4/);
 assert.match(read('tests/ci/workbench-cases-browser.mjs').toString(),/communication-style-p02-r02-report-v5/);
 if(target){
   const {report,files}=await (await load('scripts/content-registry/inspect.mjs')).readVerifiedRegistry('v32',resolve(target));
   const views=new Map([['content-inspector/index.html',read('scripts/content-inspector/index.html')]]);
   await (await load(work+'site.mjs')).addWorkbench(views,report);
   const served=f=>views.get('content-workbench/'+f);
   const page=served('index.html').toString();
   const data=JSON.parse(page.match(/<div id="data" hidden>(.+)<\/div>/)[1].replaceAll('&lt;','<').replaceAll('&amp;','&'));
   assert.equal(data.digest,sha(read('internal-manifest.json',target)));
   assert.deepEqual(data.tests,tests);
   assert.deepEqual(data.reserved,reserved);
   assert.deepEqual(served('editor.js'),read(work+'editor.js'));
   assert.deepEqual(served('contract.js'),read(work+'contract.js'));
   assert.deepEqual(files.get(content),read(content,target));
   const delivered=await load(content,target);
   for(const row of tests)assert.deepEqual(row,delivered.getCandidateTest(row.id));
   header.manifest=data.digest;header.verifiedFiles=files.size;
 }
 const receipts=[],chain=[];
 async function migrate(input,expected,old,version,inputs) {
   const partial=input.name.endsWith('.progress.json');
   let e=open();
   await assert.rejects(e.read(file(input),partial),/来源/);
   assert.equal(await e.upgrade(file(input),false),undefined);
   const item=await e.upgrade(file(input));
   assert.equal(e.prompts.length,2);
   assert.equal(e.prompts[0],e.prompts[1]);
   assert(e.prompts[0].includes('报告从 '+old.source.versions.report.split('-').at(-1)+' 更新到 v'+version));
   if(partial){
     const unfinished=await contract.parseProgress(input.buffer.toString());
     const next={...unfinished,source:expected.source,revision:unfinished.revision+1};
     assert.deepEqual(item,next);
     assert(contract.validateDraft(item).errors.length);
     const saved=await e.export(true);
     assert.deepEqual(saved.buffer,progress(next).buffer);
     if(inputs)c.checkSaved(old,saved);
     e=open();e.open(await e.read(file(saved),true),true);
     e.edit(d=>{d.name=old.name;});
     expected={...expected,revision:next.revision};
   }else assert.deepEqual(item,expected);
   const full=await e.export();
   const completed=await open().read(file(full));
   assert.deepEqual(completed,expected);
   if(inputs)c.checkFull(old,inputs,input,full);
   await assert.rejects(open().upgrade(file(full)),/当前版本请使用普通导入/);
   assert.deepEqual(completed.questions,old.questions);
   assert.deepEqual(completed.results,old.results);
   for(const axis of ['scoring','report'])assert.equal(completed.versions[axis],old.versions[axis]);
   return completed;
 }
 for(const [old,version,content,downloads] of valid){
   const expected=structuredClone(old);
   expected.revision++;
   expected.source.versions.report=old.source.versions.report.replace(/v\d+$/u,'v'+version);
   expected.versions.content=content;
   const inputs=c.inputs(old,downloads);
   for(const input of inputs){
     const direct=await migrate(input,expected,old,version,inputs);
     receipts.push([old.source.versions.report,input.name,sha(JSON.stringify(direct))]);
     if(![c.communicationV2,c.communicationV3].includes(old))continue;
     const mid=legacy(),partial=input.name.endsWith('.progress.json');
     await mid.upgrade(file(input));
     const stage=await mid.export(partial);
     const known=read('docs/evidence/v419/migration-copied.jsonl').toString().trim().split('\n').map(JSON.parse).find(r=>r.name===stage.name);
     assert.deepEqual({name:stage.name,bytes:stage.buffer.length,sha:sha(stage.buffer)},known);
     if(old===c.communicationV3)assert.deepEqual(stage.buffer,c.conversationFiles[Number(partial)].buffer);
     const prior=partial?await contract.parseProgress(stage.buffer.toString()):JSON.parse(stage.buffer);
     if(partial)assert.deepEqual(prior.versions,old.versions);
     const later=await migrate(stage,{...direct,revision:direct.revision+1},{...prior,name:old.name},5);
     assert.deepEqual(later,{...direct,revision:direct.revision+1});
     chain.push({from:old.source.versions.report,partial,intermediate:sha(stage.buffer),direct:direct.revision,chained:later.revision});
   }
 }
 let rejected=0;
 for(const [old,versions] of invalid){
   const wrong=structuredClone(old);
   Object.assign(wrong.source.versions,versions);
   for(const bad of [json(await contract.versionDraft(wrong)),progress({...wrong,name:''})]){
     const e=open();
     await assert.rejects(e.upgrade(file(bad)),/仅支持/);
     assert.deepEqual(e.prompts,[]);
     rejected++;
   }
 }
 for(const bad of corrupt){
   const e=open();
   await assert.rejects(e.upgrade(file(bad)),/摘要不一致/);
   assert.deepEqual(e.prompts,[]);
 }
 assert.deepEqual([receipts.length,rejected,corrupt.length,chain.length],[26,58,4,4]);
 console.log(JSON.stringify({mode:'Node, editor functions and file stubs',...header,
   report:voice.versions.report,passed:receipts.length,outputs:sha(JSON.stringify(receipts)),
   rejectedSources:rejected,rejectedDamagedFiles:corrupt.length,
   communication:receipts.filter(([report])=>report.startsWith(id)),chain
 },null,2));
}
