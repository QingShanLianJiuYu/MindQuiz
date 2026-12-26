import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {join,relative,sep} from 'node:path';
const [before,after]=process.argv.slice(2);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const snapshot=(root,id)=>{
 const folder=join(root,id);
 const files=readdirSync(folder,{recursive:true,withFileTypes:true}).filter(f=>f.isFile());
 return Object.fromEntries(files.map(f=>[relative(folder,join(f.parentPath,f.name)).split(sep).join('/'),digest(readFileSync(join(f.parentPath,f.name)))]));
};
for (const id of ['rain-radio','resume-task','night-shop']){
 const a=snapshot(before,id),b=snapshot(after,id);
 const keys=Object.keys(a).sort();
 assert.deepEqual(keys,Object.keys(b).sort());
 const changed=keys.filter(name=>a[name]!==b[name]);
 assert.deepEqual(changed,['internal-manifest.json','internal/start.js']);
 const manifest=root=>{
  const data=JSON.parse(readFileSync(join(root,id,'internal-manifest.json')));
  data.files=data.files.filter(entry=>entry.path!=='internal/start.js');
  return data;
 };
 assert.deepEqual(manifest(before),manifest(after));
 console.log(JSON.stringify({id,files:keys.length,changed,
  before:a['internal-manifest.json'],after:b['internal-manifest.json'],
  entryBefore:a['internal/start.js'],entryAfter:b['internal/start.js']}));
}
