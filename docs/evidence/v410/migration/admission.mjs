import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const {buildWorkbenchCandidate}=await import(pathToFileURL(resolve('scripts/build-workbench-candidate.mjs')));
const [work]=process.argv.slice(2);
for(const [filename,source,content] of [
 ['happiness-source-v1','happiness-source-p02-r02-report-v3','happiness-source-workbench-content-f9c718085bef70e779e8fe49659eb27672f6b31cfc3036e090ab8b6663311a85'],
 ['previous-team-v1','meeting-role-p03-r01-report-v2','previous-team-workbench-content-ba2aeb980394786c09c0ad5d2acb4baf38484da50b81e824bfc0d1b767e22b1e'],
]){
 const original=resolve('tests/ci/fixtures/workbench-53bcfe4',filename+'.json');
 const dst=resolve(work,filename+'-denied');
 await assert.rejects(buildWorkbenchCandidate(original,dst),/来源版本与本机题库不一致/);
 const draft=JSON.parse(await readFile(original));
 draft.source.versions.report=source;
 draft.versions.content=content;
 draft.revision++;
 const upgraded=resolve(work,filename+'-changed.json');
 const bytes=JSON.stringify(draft);
 await writeFile(upgraded,bytes);
 await assert.rejects(buildWorkbenchCandidate(upgraded,dst),/找不到对应原始文件摘要的独立准入记录/);
 await assert.rejects(stat(dst),{code:'ENOENT'});
 console.log(JSON.stringify({filename,source,sha256:createHash('sha256').update(bytes).digest('hex'),oldRejectedForSource:true,updatedRejectedForAdmission:true,outputAbsent:true}));
}
