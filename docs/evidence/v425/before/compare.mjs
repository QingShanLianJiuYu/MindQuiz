import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const req=createRequire(process.env.QA_BROWSER_DIR?resolve(process.env.QA_BROWSER_DIR,'package.json'):import.meta.url);
const {PNG}=req(join(req.resolve('playwright-core/package.json'),'..','lib/utilsBundle.js'));
const dir=process.argv[2];
const output={};
for(const name of ['home','history']){
  const [a,b]=['empty','two'].map(type=>PNG.sync.read(readFileSync(join(dir,type+'-'+name+'.png'))));
  assert.equal(a.width,b.width);assert.equal(a.height,b.height);
  let x0=a.width,y0=a.height,x1=-1,y1=-1,different=0;
  for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){
    const i=4*(y*a.width+x);
    if(a.data.readUInt32LE(i)===b.data.readUInt32LE(i))continue;
    different++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
  }
  output[name]={width:a.width,height:a.height,differentPixels:different,inclusiveBoundsXYXY:different?[x0,y0,x1,y1]:null};
}
console.log(JSON.stringify(output,null,2));
