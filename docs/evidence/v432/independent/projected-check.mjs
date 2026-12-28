// node projected-check.mjs ORIGINAL_SOURCE NEW_SOURCE [--initial]
// --initial combines the original projector with the proposed product view.
// No browser, test hooks, files in the repository, or local storage are needed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [base,next,stage] = process.argv.slice(2);
assert(base && next && (!stage || stage === '--initial'));
const dir = 'scripts/content-workbench/';
const load = (root,name) => import(pathToFileURL(resolve(root,name)));
const read = (root,name) => readFile(resolve(root,name),'utf8');
const sha = value => createHash('sha256').update(value).digest('hex');
const log = row => console.log(JSON.stringify(row));
async function api(root,projector=root) {
  const {projectContent,projectView} = await load(projector,dir+'project-view.mjs');
  const {parseDraft,toTest} = await load(root,dir+'contract.js');
  const {TestEngine} = await load(root,'js/tests.js');
  const product=await read(root,'js/productView.js');
  const view=projectView(product);
  const content=projectContent(await read(root,'js/productContent.js'));
  // Only adjust relative imports so that Node can load the generated source in memory.
  const inline = code => import('data:text/javascript;base64,'+Buffer.from(code.replace(
    /from '(\.\/[^']+)'/gu,(_,path)=>"from '"+pathToFileURL(resolve(root,'js',path)).href+"'"
  )).toString('base64'));
  const {renderCandidateResult}=await inline(view);
  const {buildCandidateReport}=await inline(content);
  function run(draft,vector,scores) {
    const test=toTest(parseDraft(draft));
    const engine=new TestEngine(); engine.startTest(test);
    for(const [i,opt] of vector.entries()) assert(engine.selectAnswer(i,opt));
    const result=engine.calculateResult();
    assert.deepEqual(Object.keys(test.results).map(k=>result.allScores.find(row=>row.key===k).score),scores);
    const report=buildCandidateReport(test,result,engine.answers);
    assert(report && report.winners.length);
    const slot={dataset:{},querySelectorAll:()=>[]};
    try { renderCandidateResult(test,report,slot); }
    catch(error) { return {error:error.name+': '+error.message}; }
    assert.equal((slot.innerHTML.match(/data-result-key=/g)||[]).length,report.winners.length);
    assert.doesNotMatch(slot.innerHTML,/data-recall-source|data-decision-source/);
    const site=pathToFileURL(resolve(root)).href;
    const html=slot.innerHTML.replaceAll(site + "/assets/","/assets/");
    assert(!html.includes(site));
    return {html};
  }
  return {run, digest:{product:sha(product),view:sha(view),content:sha(content)}};
}
const a=await api(base), b=await api(next,stage ? base:next);
log({mode:stage?'initial':'verify',original:a.digest,candidate:b.digest});
const admissions=JSON.parse(await read(base,dir+'admissions.json'));
let total=0,failed=0;
for(const {id,file,sha256,vectors} of admissions){
  const bytes=await read(base,dir+'examples/'+file);
  assert.equal(sha(bytes),sha256);
  assert.equal(await read(next,dir+'examples/'+file),bytes);
  const errors={}; let passed=0;
  for(const [vector,scores] of vectors){
    const original=a.run(bytes,vector,scores);
    assert(original.html);
    const current=b.run(bytes,vector,scores);
    total++;
    if (current.error){
      errors[current.error]=(errors[current.error]??0)+1;
      failed++;
    } else {
      assert.equal(sha(current.html),sha(original.html),id);
      passed++;
    }
  }
  log({id,originalRendered:vectors.length,candidateIdentical:passed,errors});
}
log({total,failed});
if(stage) assert.equal(failed,total);
else {
  assert.equal(failed,0);
  assert.equal(a.digest.view,b.digest.view);
  assert.equal(a.digest.content,b.digest.content);
}
