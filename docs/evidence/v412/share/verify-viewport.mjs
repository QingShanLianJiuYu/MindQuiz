import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const paths=process.argv.slice(2);
assert.equal(paths.length,2,'Supply the Chromium and WebKit JSONL logs.');
const expected=new Set(['chromium','webkit']);
let sha;
for(const path of paths) {
  const [meta,...data]=(await readFile(path,'utf8')).trim().split('\n').map(row=>JSON.parse(row));
  assert.ok(expected.delete(meta.engine));
  assert.equal(meta.manifest,sha??=meta.manifest);
  const {issues}=data.pop();
  const steps='initial toggle included role-button role-failed role-success revoked invite-button invite-failed invite-success'.split(' ');
  assert.deepEqual(data.map(x=>x.prefix+' '+x.step),['568-fox','568-nine','320-fox','320-nine'].flatMap(p=>steps.map(s=>p+' '+s)));
  assert.deepEqual(issues,data.filter(x=>x.hidden.length).map(({prefix,step,hidden})=>({prefix,step,hidden})));
  console.log([meta.engine,meta.version,meta.manifest,issues.length+' clipped steps'].join(' '));
  if(issues.length) process.exitCode=1;
  for(const {prefix,step,hidden} of issues) console.log(prefix,step,hidden.join(' '));
}
