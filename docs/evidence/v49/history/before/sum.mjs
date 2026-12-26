import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const [out='.']=process.argv.slice(2);
for(const file of readdirSync(out).filter(f=>/^(webkit|chromium)-(320|1366)\.jsonl$/.test(f))){
 const rows=readFileSync(join(out,file),'utf8').trim().split('\n').map(JSON.parse);
 const screens=rows.filter(x=>x.stage);
 const failures=rows.filter(x=>x.issue);
 const questions=screens.filter(x=>/^q\d+$/.test(x.stage));
 const mins=screens.map(x=>x.min?.maxChars).filter(x=>x!==undefined);
 const action=screens.filter(x=>x.minControl && x.minControl.name!=='LABEL').map(x=>x.minControl.maxChars);
 if(!rows.at(-1).done){console.log({file,partial:screens.length});continue;}
 assert.equal(questions.length,34);
 assert.ok(!rows.some(row=>row.error||row.failure));
 const summary={file,root:screens[0].root,questions:questions.length,checks:rows.at(-1).checks,screens:screens.length,
  dx:Math.max(...screens.map(x=>x.dx)),minEm:Math.min(...mins),minActionEm:Math.min(...action),
  buttonsClipped:screens.filter(x=>x.over.length).length,narrow:screens.filter(x=>x.vertical.length).length,
  issues:failures.map(x=>[x.test,x.focus.stage,x.focus.a,x.focus.rect])};
 console.log(JSON.stringify(summary));
}
