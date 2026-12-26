import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const {startContentInspector}=await import(pathToFileURL(resolve('scripts/serve-content-inspector.mjs')));
const site=await startContentInspector({profile:'v32',directory:process.argv[2]});
try{
 const data={};
 for(const p of ['content-workbench/','content-inspector/snapshot.js','content-workbench/editor.js','content-workbench/contract.js']){
  const response=await fetch(site.origin+'/'+p);
  if(!response.ok) throw Error(response.status);
  const body=Buffer.from(await response.arrayBuffer());
  data[p]={bytes:body.length,sha256:createHash('sha256').update(body).digest('hex')};
 }
 console.log(JSON.stringify(data,null,2));
}finally{await site.close()}
