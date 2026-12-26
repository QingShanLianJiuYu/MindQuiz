import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const [source,root]=process.argv.slice(2);
const git=(...args)=>execFileSync('git',['-C',source,...args],{encoding:'utf8'}).trim();
const sha=b=>createHash('sha256').update(b).digest('hex');
const paths=['js/productContent.js','js/productStorage.js','js/productView.js','js/tests.js','css/product-candidate.css'];
const tested={base:git('rev-parse','HEAD'),dirtyTestedFiles:git('diff','--name-only','HEAD','--',...paths).split('\n').filter(Boolean),source:{},five:{},manifest:sha(readFileSync(resolve(root,'artifact-manifest.json')))};
for (const path of paths){
  const key=path.split('/').at(-1);
  tested.source[key]=sha(readFileSync(resolve(source,path)));
  tested.five[key]=sha(readFileSync(resolve(root,path)));
}
tested.source['serve-candidate-artifact.mjs']=sha(readFileSync(resolve(source,'scripts/serve-candidate-artifact.mjs')));
tested.five['candidate-entry.js']=sha(readFileSync(resolve(root,'js/candidate-entry.js')));
console.log(JSON.stringify(tested,null,2));
