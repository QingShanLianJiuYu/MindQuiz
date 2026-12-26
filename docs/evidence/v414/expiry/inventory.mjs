import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
const [beforeSource,beforeArtifact,afterSource,afterArtifact]=process.argv.slice(2);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const file=async name=>sha(await readFile(name));
async function inventory(source,root) {
  const main='js/main.js', storage='js/productStorage.js', entry='js/candidate-entry.js';
  const git=(...args)=>execFileSync('git',['-C',source,...args]).toString().trim();
  const parsed=JSON.parse(await readFile(resolve(root,'artifact-manifest.json'),'utf8'));
  const untracked=await readdir(root,{recursive:true,withFileTypes:true});
  const files=untracked.filter(it=>it.isFile()).map(it=>relative(resolve(root),resolve(it.parentPath,it.name))).sort();
  assert.deepEqual(files,['artifact-manifest.json',...parsed.files.map(x=>x.path)].sort());
  const hashes={};
  for(const path of files) hashes[path]=await file(resolve(root,path));
  for(const f of parsed.files) {
    assert.equal(f.sha256,hashes[f.path]);
    assert.equal(f.bytes,(await readFile(resolve(root,f.path))).length);
  }
  const sourceHashes=Object.fromEntries(await Promise.all([main,storage].map(async key=>[key,await file(resolve(source,key))])));
  assert.equal(sourceHashes[main],parsed.source.mainSha256);
  assert.equal(sourceHashes[storage],hashes[storage]);
  return {
    head:git('rev-parse','HEAD'), uncommitted:git('diff','--name-only','HEAD','--',main,storage).split('\n').filter(Boolean),
    source:sourceHashes,
    artifact:Object.fromEntries(['artifact-manifest.json',entry,storage].map(key=>[key,hashes[key]])),
    verifiedManifestEntries:parsed.files.length, sortedPathAndHashList:sha(files.map(path=>hashes[path]+'  '+path+'\n').join('')), hashes
  };
}
const {hashes:h1,...before}=await inventory(beforeSource,beforeArtifact);
const {hashes:h2,...after}=await inventory(afterSource,afterArtifact);
assert.deepEqual(Object.keys(h1),Object.keys(h2));
const changed=Object.keys(h1).filter(key=>h1[key]!==h2[key]);
console.log(JSON.stringify({algorithm:'sha256',before,after,sameArtifactPaths:true,changed},null,2));
