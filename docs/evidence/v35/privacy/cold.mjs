import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [dir, name, profile, pairs] = process.argv.slice(2);
const require = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'));
const root = resolve(dir, profile);
const manifest = profile === 'a' ? 'artifact-manifest.json' : 'internal-manifest.json';
const load = (file) => import(pathToFileURL(resolve(dir,'source/scripts/'+file+'.mjs')));
const site = profile === 'a' ? await (await load('serve-candidate-artifact')).startCandidateArtifact({root})
  : await (await load('serve-internal-candidate')).startInternalCandidate(root,{profile:'v32'});
const emit = row => console.log(JSON.stringify(row));
const browser = await require('playwright')[name].launch();
emit({ name, profile, version:browser.version(), manifest:createHash('sha256').update(await readFile(resolve(root,manifest))).digest('hex') });
let bad=0;
try {
  for(let i=0;i<Number(pairs);i++){
    const ctx=await browser.newContext({viewport:{width:375,height:812},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(6500);
    try {
      const tabs=await Promise.all([ctx.newPage(),ctx.newPage()]);
      const results=await Promise.all(tabs.map(async p=>{
        const errors=[],failed=[],pending=new Set();
        p.on('pageerror',e=>errors.push(e.message));
        p.on('request',req=>pending.add(new URL(req.url()).pathname));
        p.on('requestfinished',req=>pending.delete(new URL(req.url()).pathname));
        p.on('requestfailed',req=>failed.push([new URL(req.url()).pathname,req.failure()?.errorText]));
        const start=performance.now();
        let issue='';
        let sinceLoad;
        try {
          await p.goto(site.origin+'/candidate/');
          sinceLoad=performance.now();
          await p.locator('.mq-test[data-test-id="spirit-animal"]').waitFor();
        } catch(e){issue=e.message.split('\n')[0];}
        const ready=performance.now();
        const ui=await p.evaluate(()=>({
          state:document.readyState, visible:document.visibilityState,
          cards:document.querySelectorAll('.mq-test').length, heading:document.querySelector('#mq-boot-heading')?.innerText,
          styles:[...document.querySelectorAll('link[rel="stylesheet"]')].map(el=>[el.media,!!el.sheet]),
          writes:localStorage.length+sessionStorage.length,
        }));
        if(issue||errors.length||failed.length||ui.cards!==(profile==='a'?5:12)||ui.writes)bad++;
        return {loadMs:Math.round(sinceLoad-start),afterLoadMs:Math.round(ready-sinceLoad),ui,errors,failed,issue,pending:issue?[...pending]:[]};
      }));
      emit({pair:i+1,results});
    }finally{await ctx.close();}
  }
  emit({bad});
  assert.equal(bad,0);
}finally{await browser.close();await site.close();}
