import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root,engine,scope='a',...extra]=process.argv.slice(2);
assert.ok(root && ['a','c'].includes(scope) && ['chromium','webkit'].includes(engine) && !extra.length,
  'Usage: node check.mjs <root containing source/ and artifact> <chromium|webkit> [a|c]');
const req=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const load=file=>import(pathToFileURL(resolve(root,'source/scripts',file+'.mjs')));
const folder=resolve(root,scope);
const site=scope==='a'?await (await load('serve-candidate-artifact')).startCandidateArtifact({root:folder})
  :await (await load('serve-internal-candidate')).startInternalCandidate(folder,{profile:'v32'});
const sha=bytes=>bytes===null?null:createHash('sha256').update(bytes).digest('hex');
const log=row=>console.log(JSON.stringify(row));
const key='mindquiz.p02-r01.history', draftKey='mindquiz.p02-r01.draft.spirit-animal';
const view='[data-action="candidate-history"]';
const clear='[data-action="candidate-clear-history"]';
const one='[data-action="candidate-remove-one"]';
const confirm='[data-action="candidate-remove-confirm"]';
const paint=page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
let browser;
try{
  assert.equal(new URL(site.origin).hostname,'127.0.0.1');
  const {getCandidateTest}=await import(pathToFileURL(resolve(folder,'js/productContent.js')));
  const animal=getCandidateTest('spirit-animal');
  const make=(test,k,sec)=>({testId:test.id,testName:test.name,version:test.versions,
    winners:[{key:k,name:test.results[k].name}],completedAt:'2026-12-01T12:00:0'+sec+'.000Z'});
  const fox=make(animal,'fox',0),wolf=make(animal,'wolf',1),dolphin=make(animal,'dolphin',2);
  const direct=make(getCandidateTest('communication-style'),'direct',3);
  const extraRow=make(getCandidateTest('happiness-source'),'freedom',4);
  const mixed={testId:'unknown-version',unreadable:true};
  const draft=JSON.stringify({questionId:animal.questions[1].id,
    contentVersion:animal.versions.content,scoringVersion:animal.versions.scoring,
    expiresAt:Date.now()+60*60*1000,
    choices:{[animal.questions[0].id]:animal.questions[0].options[1].id}});
  const distinct=[direct,wolf], conflict=[fox,wolf];
  const cases=[
    ['all-matching',distinct,null],
    ['all-single',[fox],null],
    ['one-first',distinct,0],
    ['one-second',distinct,1],
    ['conflict-first',conflict,0],
    ['conflict-second',conflict,1],
    ['one-swapped-conflicts',conflict,1,[wolf,fox]],
    ['one-replaced-conflict',conflict,1,[fox,dolphin]],
    ['one-removed-sibling',conflict,1,[wolf]],
    ['one-changed-sibling',conflict,1,[dolphin,wolf]],
  ];
  for(const [mode,index] of [['all',null],['one',1]]){
    cases.push(
      [mode+'-append',distinct,index,[...distinct,extraRow]],
      [mode+'-replace',distinct,index,[direct,dolphin]],
      [mode+'-reorder',distinct,index,[wolf,direct]],
      [mode+'-invalid-json',distinct,index,'[{"testId":"spirit-animal"'],
      [mode+'-partial',distinct,index,[...distinct,mixed]],
      [mode+'-read-once',distinct,index,undefined,'once'],
      [mode+'-read-refused',distinct,index,undefined,'deny'],
      [mode+'-write-refused',distinct,index,undefined,'reject'],
    );
  }
  browser=await req('playwright')[engine].launch();
  log({scope,engine,version:browser.version(),node:process.version,playwright:req('playwright/package.json').version,
    digest:sha(await readFile(resolve(folder,scope==='a'?'artifact-manifest.json':'internal-manifest.json')))});
  let failed=0;
  for(const [name,initial,index,changed,fault] of cases){
    const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(6500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.name));
    page.on('download',()=>errors.push('download'));
    page.on('dialog',async d=>{errors.push(d.type());await d.dismiss()});
    try{
      await page.route('**/*',route=>{
        const req=route.request();
        if(req.method()==='GET' && new URL(req.url()).origin===site.origin)return route.continue();
        errors.push('unexpected-request');
        return route.abort();
      });
      const before=JSON.stringify(initial);
      await page.addInitScript(({origin,key,draftKey,draft,before})=>{
        if(location.origin!==origin || window!==top)return;
        const set=Storage.prototype.setItem,get=Storage.prototype.getItem;
        const legacy='quiz_site_history:guest';
        set.call(localStorage,key,before);
        set.call(localStorage,draftKey,draft);
        set.call(localStorage,legacy,'[]');
        set.call(sessionStorage,'qa-other','synthetic');
        const stats={events:0,calls:[],writes:[]};
        let fault=null;
        addEventListener('storage',()=>stats.events++);
        Storage.prototype.getItem=function(k){
          if(this===localStorage && k===key){
            if(fault==='once'||fault==='deny'){
              if(fault==='once')fault=null;
              stats.calls.push('deny');
              throw new DOMException('Synthetic read denied','SecurityError');
            }
            stats.calls.push('read');
          }
          return get.call(this,k);
        };
        for(const m of ['setItem','removeItem','clear']){
          const original=Storage.prototype[m];
          Storage.prototype[m]=function(...args){
            const history=this===localStorage && args[0]===key;
            if(history && fault==='reject'){
              stats.calls.push('reject');
              throw new DOMException('Synthetic write denied','SecurityError');
            }
            const result=original.apply(this,args);
            const code=history?m:'other:'+m;
            stats.calls.push(code);
            stats.writes.push(code);
            return result;
          };
        }
        window.qaInspect=()=>({...stats,raw:get.call(localStorage,key),
          untouched:get.call(localStorage,draftKey)===draft&&get.call(localStorage,legacy)==='[]'&&
            get.call(sessionStorage,'qa-other')==='synthetic'&&sessionStorage.length===1&&
            localStorage.length===(get.call(localStorage,key)===null?2:3)});
        window.qaArm=(raw,behavior)=>{
          if(stats.writes.length || get.call(localStorage,key)!==before)throw new Error('Mutation before confirmation');
          stats.calls.length=0;
          // Same-document changes do not emit a storage event in this tab.
          if(raw!==before)set.call(localStorage,key,raw);
          fault=behavior;
          return get.call(localStorage,key);
        };
      },{origin:site.origin,key,draftKey,draft,before});
      await page.goto(site.origin+'/candidate/');
      const list=page.locator('#history-container');
      const rows=list.locator(view);
      await rows.first().waitFor();
      const labels=await rows.allInnerTexts();
      assert.equal(labels.length,initial.length);
      for(const [i,item] of initial.entries())assert.ok(labels[i].includes(item.winners[0].name),'Unexpected visible row');
      assert.equal(await page.locator(confirm+':visible').count(),0);
      if(index===null){
        await list.locator(clear).click();
      }else{
        assert.equal(await list.locator(one).count(),initial.length);
        await list.locator('li').filter({has:page.locator(view)}).nth(index).locator(one).click();
      }
      const approve=page.locator(confirm+':visible');
      await approve.waitFor();
      assert.equal(await approve.count(),1);
      assert.ok(await approve.isEnabled());
      const atPrompt=await page.evaluate(()=>window.qaInspect());
      assert.equal(atPrompt.raw,before);
      assert.deepEqual(atPrompt.writes,[]);
      const raw=changed===undefined?before:typeof changed==='string'?changed:JSON.stringify(changed);
      assert.equal(await page.evaluate(([bytes,f])=>window.qaArm(bytes,f),[raw,fault]),raw);
      await approve.click();
      await page.waitForFunction(sel=>{
        const button=document.querySelector(sel);
        return !button || (!button.disabled && !!document.querySelector('#history-container [role=status]')?.innerText?.trim());
      },confirm,{timeout:2200}).catch(()=>{});
      await paint(page);
      const {raw:after,...stats}=await page.evaluate(()=>window.qaInspect());
      const allowed=changed===undefined && !fault;
      const kept=initial.filter((item,i)=>i!==index);
      const expected=!allowed?raw:index===null?null:JSON.stringify(kept);
      const write=allowed?(index===null?'removeItem':'setItem'):'';
      const labelsAfter=await rows.allInnerTexts();
      const visible=(!allowed || (index===null?labelsAfter.length===0:
        labelsAfter.length===1&&labelsAfter[0].includes(kept[0].winners[0].name)));
      const injected=!fault || stats.calls.includes(fault==='reject'?'reject':'deny');
      const status=(await list.locator('[role="status"]').allInnerTexts()).join(' ');
      const receipt=allowed
        ? !/取消|未能|失败/u.test(status) && (index===null
          ? /已清除/u.test(status) && status.includes(String(initial.length)) : /已移除/u.test(status))
        : !!status.trim() && !/已清除|已移除/u.test(status);
      const passed=receipt && after===expected && stats.writes.join(',')===write && visible && injected &&
        stats.untouched && stats.events===0 && !errors.length;
      log({name,selected:index===null?'all':initial[index].winners[0].key,confirmed:true,
        rawPreserved:raw===after,expectedBytes:expected===after,visible,receipt,status,...stats,errors,passed});
      if(!passed)failed++;
    }catch(error){
      failed++;
      log({name,passed:false,error:error.message.slice(0,260),line:error.stack.match(/check\.mjs:(\d+)/)?.[1]});
    }finally{await page.close();}
  }
  log({cases:cases.length,failed});
  if(failed)process.exitCode=1;
}finally{
  await browser?.close();
  await site.close();
}
