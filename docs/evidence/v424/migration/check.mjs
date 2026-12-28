// Trusted local checkouts only. No browser or server. Run from the v3 source root.
// node check.mjs V32 OLD_6bdeba8 [CURRENT]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { editor } from './editor.mjs';

const [artifact, previous, root='.']=process.argv.slice(2);
assert(artifact && previous);
const read=(path,tree=root)=>readFileSync(resolve(tree,path));
const load=(path,tree=root)=>import(pathToFileURL(resolve(tree,path)));
const sha=data=>createHash('sha256').update(data).digest('hex');
const work='scripts/content-workbench/', modules=['productContent','productTeamContent','productSocialContent'].map(x=>'js/'+x+'.js');
const oldBundle=[work+'editor.js',work+'contract.js',...modules];
assert.equal(sha(Buffer.concat(oldBundle.map(f=>read(f,previous)))),'bf22de8657dd86daa65667af61b1175859bfd8b26832f77960748ab2d6aab6ef');
const inspect=await load('scripts/content-registry/inspect.mjs');
const {report,files}=await inspect.readVerifiedRegistry('v32',resolve(artifact));
const views=new Map([['content-inspector/index.html',read('scripts/content-inspector/index.html')]]);
await (await load(work+'site.mjs')).addWorkbench(views,report);
const widget=name=>views.get('content-workbench/'+name);
const html=widget('index.html').toString();
const data=JSON.parse(html.match(/<div id="data" hidden>(.+)<\/div>/)[1].replaceAll('&lt;','<').replaceAll('&amp;','&'));
assert.equal(data.digest,sha(read('internal-manifest.json',artifact)));
// v32 projects two internal entries into productContent. Compare all five
// actual editor source objects to the verified artifact, not its projected JS.
for(const f of modules.slice(1))assert.deepEqual(files.get(f),read(f),f);
assert.deepEqual(files.get(modules[0]),read(modules[0],artifact));
const delivered=await load(modules[0],artifact);
assert.equal(data.tests.length,5);
for(const item of data.tests)assert.deepEqual(item,delivered.getCandidateTest(item.id),item.id);
for(const f of ['editor.js','contract.js'])assert.deepEqual(widget(f),read(work+f),f);
const teamSource=data.tests.find(t=>t.id==='meeting-role');
assert.deepEqual(teamSource.versions,{content:'meeting-role-p03-r01-content-v1',
  scoring:'meeting-role-p03-r01-scoring-v1',report:'meeting-role-p03-r01-report-v3'});
const contract=await load(work+'contract.js');
const code=widget('editor.js').toString();
const open=()=>editor(code,contract,data.tests,data.reserved);
const legacyCatalog=(await load(modules[0],previous)).listCandidateTests();
const legacyContract=await load(work+'contract.js',previous);
const legacyCode=read(work+'editor.js',previous).toString();
const legacy=()=>editor(legacyCode,legacyContract,legacyCatalog,legacyCatalog.map(t=>t.id));
const file=({name,buffer})=>new File([buffer],name,{type:'application/json'});

// Reuse the CI case matrix and frozen hashes, without running its UI code.
// A changed marker fails the check rather than silently dropping a case.
const test=read('tests/ci/workbench-source-browser.mjs').toString();
function cut(a,b){
  const i=test.indexOf(a),end=test.indexOf(b,i);
  assert(i>=0 && end>i,a);
  return test.slice(i,end);
}
const deps={assert,sha,...contract,getCandidateTest:id=>data.tests.find(t=>t.id===id),
  raw:read('docs/evidence/v33/report-trial/spirit-animal-v2.json'),
  archivedFile(commit,name,digest){
    const buffer=read('tests/ci/fixtures/workbench-'+commit+'/'+name);
    assert.equal(sha(buffer),digest);
    return {name,buffer};
  }};
const cases=[
  cut('const original = JSON.parse(raw)','const site = await'),
  cut('const json = draft','const history = page'),
  cut('async function previous(','// Original downloads.'),
  cut('function progress(draft)','async function migrations('),
  cut('  const communicationV2 =','  for (const invalid of [\n    json({ ...teamV2'),
  cut('  const happyContent =','  for (const [old, version, content, downloads]'),
  'const corrupt='+cut('for (const invalid of [\n    json({ ...teamV2','  ]) {').split(' of ')[1]+'];',
  'const invalid='+cut('for (const [old, versions] of [','  ]) {').split(' of ')[1]+'];',
  'const valid='+cut('for (const [old, version, content, downloads] of [','  ]) {').split(' of ')[1]+'];',
  'return {valid,invalid,corrupt,json,progress,team,teamV2,teamFiles,previousCopy,v4Partial,happinessV4,',
  'checkSaved(old,saved){'+cut('        if (old === team || old === teamV2)', '        await page.reload();')+'},',
  'checkFull(old,inputs,input,full){'+cut('      if (old === team) {','      results.push({ from:')+'}};'
];
const make=Function(...Object.keys(deps),'return (async()=>{'+cases.join('\n')+'})();');
const c=await make(...Object.values(deps));
const {valid,invalid,corrupt,json,progress,team,teamV2,teamFiles}=c;

// Regenerate both v2 fixture byte streams through the actual old editor.
const author=legacy();
await author.create();
author.edit(d=>{
  assert.equal(d.questions[1].options[0].id,'T-02-C');
  d.questions[1].options[0].scores.verification=2;
  d.results.verification.action='把工具分成已清点和还没数的两堆，给每堆留张小纸条。';
});
const fullV2=await author.export();
author.edit(d=>{d.name='';});
const partialV2=await author.export(true);
for(const [i,out] of [fullV2,partialV2].entries()){
  assert.equal(out.name,teamFiles[i].name);
  assert.deepEqual(out.buffer,teamFiles[i].buffer);
}
const receipts=[];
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
    const target={...unfinished,source:expected.source,revision:unfinished.revision+1};
    assert.deepEqual(item,target);
    assert(contract.validateDraft(item).errors.length);
    const saved=await e.export(true);
    assert.deepEqual(saved.buffer,progress(target).buffer);
    if(inputs)c.checkSaved(old,saved);
    e=open();
    e.open(await e.read(file(saved),true),true);
    e.edit(d=>{d.name=old.name;});
    expected={...expected,revision:target.revision};
  }else assert.deepEqual(item,expected);
  const full=await e.export();
  const completed=await open().read(file(full));
  assert.deepEqual(completed,expected);
  if(inputs)c.checkFull(old,inputs,input,full);
  await assert.rejects(open().upgrade(file(full)),/当前版本请使用普通导入/);
  if(old===team)assert.notEqual(completed.results.verification.limitation,teamSource.results.verification.limitation);
  if(old===teamV2){
    assert.notEqual(completed.results.verification.action,teamSource.results.verification.action);
    assert.equal(completed.questions[1].options[0].scores.verification,2);
  }
  return completed;
}
const chain=[];
for(const [old,version,content,downloads] of valid){
  const expected=structuredClone(old);
  expected.revision++;
  expected.source.versions.report=old.source.versions.report.replace(/v\d+$/u,'v'+version);
  expected.versions.content=content;
  const unfinished=old===c.happinessV4?c.v4Partial:{...old,name:'',revision:old.revision+1};
  const inputs=downloads??[json(old),progress(unfinished)];
  for(const input of inputs){
    const direct=await migrate(input,expected,old,version,inputs);
    receipts.push([old.source.versions.report,input.name,sha(JSON.stringify(direct))]);
    if(old!==team)continue;
    // Additional path: v1 → v2 → v3. The v2 progress still references the
    // last complete v1 snapshot. Its own envelope must survive the extra hop.
    const mid=legacy(),partial=input.name.endsWith('.progress.json');
    await mid.upgrade(file(input));
    const stage=await mid.export(partial);
    if(partial)assert.deepEqual((await contract.parseProgress(stage.buffer.toString())).versions,team.versions);
    else assert.deepEqual(JSON.parse(stage.buffer),c.previousCopy);
    const later=await migrate(stage,{...direct,revision:direct.revision+1},c.previousCopy,3);
    assert.deepEqual(later,{...direct,revision:direct.revision+1});
    chain.push({partial,intermediate:sha(stage.buffer),direct:direct.revision,chained:later.revision});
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
assert.deepEqual([receipts.length,rejected,corrupt.length,chain.length],[24,50,2,2]);
console.log(JSON.stringify({
  mode:'Node, editor functions and file stubs',manifest:data.digest,verifiedFiles:files.size,
  editor:sha(code),contract:sha(widget('contract.js')),matrix:sha(test),catalog:data.tests.length,
  report:teamSource.versions.report,passed:receipts.length,outputs:sha(JSON.stringify(receipts)),
  rejectedSources:rejected,rejectedDamagedFiles:corrupt.length,
  replayedV2:[fullV2,partialV2].map(x=>({name:x.name,sha256:sha(x.buffer)})),chain
},null,2));
