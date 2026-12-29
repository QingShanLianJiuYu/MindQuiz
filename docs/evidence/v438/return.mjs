import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const [root] = process.argv.slice(2);
const { startCandidateArtifact } = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const { chromium, webkit } = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const site = await startCandidateArtifact({ root });
console.log(JSON.stringify({manifest:createHash('sha256').update(await readFile(resolve(root,'artifact-manifest.json'))).digest('hex')}));
const out=process.argv[3];
try{
 for(const engine of [chromium,webkit]){
 const b=await engine.launch({executablePath:engine===chromium?process.env.MQ_CHROMIUM_EXECUTABLE:process.env.MQ_WEBKIT_EXECUTABLE});
 try{
 for(const touch of [false,true]){
 const p=await b.newPage({viewport:touch?{width:375,height:812}:{width:1280,height:800},hasTouch:touch,reducedMotion:'reduce'});
 try{
 const m=p.locator('#modal-content'),act=k=>m.locator('[data-action="'+k+'"]');
 await p.goto(site.origin+'/candidate/');
 await p.locator('.mq-test[data-test-id="spirit-animal"]').press('Enter');
 await act('start-test').press('Enter');
 for(const n of '3421422313'){await m.locator('[data-option-index="'+(n-1)+'"]').press('Enter');await act('next-question').press('Enter')}
 await act('candidate-share').press('Enter');await m.locator('.mq-share-preview canvas').waitFor();
 const box=await act('candidate-share-back').boundingBox(),x=Math.floor(box.x+box.width/2),y=Math.floor(box.y+box.height/2);
 await p.evaluate(()=>{window.hits=[];document.addEventListener('click',e=>hits.push([e.target.closest('[data-action]')?.dataset.action,e.isTrusted,e.clientX,e.clientY,e.timeStamp,e.detail]),true)});
 const shot=label=>p.screenshot({path:resolve(out,engine.name()+'-'+touch+'-'+label+'.png')});
 await shot('start');
 const press=()=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y);
 await press();await press();
 await p.waitForTimeout(500);
 const report=await m.locator('[data-result-key="fox"]').isVisible();
 console.log(JSON.stringify({engine:b.version(),touch,report,...await p.evaluate(()=>({hits,path:location.pathname,focus:document.activeElement.dataset.action,storage:[localStorage.length,sessionStorage.length]}))}));
 await shot('end');
 if(!report)process.exitCode=1;
 }finally{await p.close()}
 }
 }finally{await b.close()}
 }
}finally{await site.close()}
