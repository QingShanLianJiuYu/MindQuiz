import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const [source,root,out,engine='chromium',filter='']=process.argv.slice(2);
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const internal=root.endsWith('v32');

const scripts=pathToFileURL(resolve(source,'scripts')+'/');
const site=internal?await(await import(new URL('serve-internal-candidate.mjs',scripts))).startInternalCandidate(resolve(root),{profile:'v32'}):await(await import(new URL('serve-candidate-artifact.mjs',scripts))).startCandidateArtifact({root:resolve(root)});
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const note=x=>console.log(JSON.stringify(x));
const git=(...args)=>execFileSync('git',['-C',source,...args],{encoding:'utf8'}).trim();
mkdirSync(out,{recursive:true});
note({engine,version:browser.version(),internal,source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),
 manifest:createHash('sha256').update(readFileSync(join(root,internal?'internal-manifest.json':'artifact-manifest.json'))).digest('hex')});
const port={width:320,height:568},land={width:568,height:320};
const action=(p,n)=>p.locator('#modal-content [data-action="'+n+'"]').first();
const current=p=>p.locator('[data-quiz-current]').innerText();
const step=(p,k='Enter')=>p.keyboard.press(k);
const wait=p=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))});
const status=p=>p.locator('[data-candidate-draft-status]');
const tab=async(p,n)=>{const target=action(p,n);await target.waitFor();for(let i=0;i<14;i++){if(await target.evaluate(n=>n===document.activeElement))return;await step(p,'Tab')}throw new Error('Tab failed '+n)};
const key='mindquiz.p02-r01.draft.spirit-animal';
const card='.mq-test[data-test-id="spirit-animal"]';
const read=p=>p.evaluate(k=>localStorage.getItem(k),key);
async function probe(touch){
 const mode=touch?'tap':'keys',viewport=touch?port:land;
 const c=await browser.newContext({viewport,locale:'zh-CN',reducedMotion:'reduce',hasTouch:touch,isMobile:touch});
 c.setDefaultTimeout(18000);const errors=[];
 await c.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort());
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 const go=k=>step(p,k),box=action(p,'candidate-draft');
 const settled=()=>p.locator('.mq-draft:not([aria-busy=true])').waitFor();
 async function observe(stage,ss=false){
  await wait(p);
  const props=await p.evaluate(()=>{
   const el=s=>document.querySelector(s),input=el('[data-action=candidate-draft]'),msg=el('[data-candidate-draft-status]'),panel=el('#modal-content'),active=document.activeElement;
   const geom=e=>{
    if(!e)return null;
    const r=e.getBoundingClientRect();
    return {y:[Math.round(r.top),Math.round(r.bottom)],visible:r.left>=0&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2))};
   };
   return {size:[innerWidth,innerHeight],font:getComputedStyle(document.documentElement).fontSize,focus:active.dataset?.optionId||active.dataset?.action||active.id||active.tagName,
    input:geom(input),receipt:geom(msg),text:msg?.innerText,checked:input.checked,scroll:panel.scrollTop,x:panel.scrollWidth-panel.clientWidth,
    q:el('[data-quiz-current]')?.innerText,selected:el('[data-option-id][aria-pressed=true]')?.dataset.optionId,counts:{...window.counts}};
  });
  note({mode,stage,...props});if(ss)await p.screenshot({path:join(out,engine+'-'+mode+'-'+stage+'.png'),animations:'disabled'});
  assert.equal(props.font,'32px');assert.equal(props.x,0);return props;
 }
 async function resumed(raw,expected){
  await p.goBack();await p.locator('#test-modal.hidden').waitFor({state:'attached'});await p.goForward();
  const btn=raw?'resume-test':'start-test';await action(p,btn).press('Enter');await box.waitFor();
  assert.equal(await read(p),raw);const r=await observe('return-'+expected);
  assert.equal(r.q,raw?'2':'1');assert.equal(r.checked,!!raw);assert.equal(r.selected,raw?expected:undefined);
 }
 try{
  await p.goto(site.origin+'/candidate/');await p.locator(card).waitFor();
  await p.evaluate(k=>{
   document.documentElement.style.fontSize='200%';
   window.counts={writes:0,clears:0,failures:0,changes:0,down:0};
   const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
   Storage.prototype.setItem=function(key,value){
    if(this===localStorage&&key===k){
     if(window.reject){window.reject=false;counts.failures++;throw new DOMException('Mock QA','QuotaExceededError')}
     counts.writes++;
    }
    return set.call(this,key,value);
   };
   Storage.prototype.removeItem=function(key){if(this===localStorage&&key===k)counts.clears++;return remove.call(this,key)};
   document.addEventListener('change',e=>{if(e.isTrusted&&e.target.matches('[data-action=candidate-draft]'))counts.changes++},true);
   document.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.pointerType==='touch')counts.down++},true);
  },key);
  await p.locator(card).press('Enter');await action(p,'start-test').press('Enter');await box.waitFor();await go('3');
  await action(p,'next-question').press('Enter');await p.locator('[data-quiz-current]').filter({hasText:'2'}).waitFor();await go('2');
  const change=async(stage,ok,tapLabel=false)=>{
   if(touch){
    const pos=await box.evaluate((n,label)=>{
      const target=n.closest('label');target.scrollIntoView({block:'end',behavior:'instant'});
      const b=(label?target:n).getBoundingClientRect();
      return [Math.round(b.x+b.width/2),Math.round(b.y+b.height/2)];
    },tapLabel);await wait(p);await p.touchscreen.tap(...pos);
   }else await go('Space');
   await status(p).filter({hasText:ok?'本机已保存进度':'已清除本机草稿'}).waitFor();await settled();await p.waitForTimeout(100);
   const r=await observe(stage,true);assert.equal(r.checked,ok);assert.equal(!!(await read(p)),ok);
   assert.equal(r.q,'2');assert.equal(r.selected,'A-02-B');assert.equal(r.counts.changes,r.counts.writes+r.counts.clears);
   if(touch)assert.equal(r.counts.down,r.counts.changes);else assert.equal(r.focus,'candidate-draft');
   return r;
  };
  if(!touch)await tab(p,'candidate-draft');
  await change('first',true);
  const raw=await read(p);
  if(touch)await resumed(raw,'A-02-B');
  await change('clear',false,true);
  if(touch){
   await resumed(null,'fresh');
   await go('3');await action(p,'next-question').press('Enter');await box.waitFor();await go('2');
   await change('label-save',true,true);
   await p.setViewportSize(land);await p.waitForFunction(()=>innerHeight===320);await change('land-clear',false);
   await change('land-save',true);
  }else await change('again',true);
  const saved=await read(p);
  await p.evaluate(()=>window.reject=true);await go('1');await status(p).filter({hasText:'不能保存'}).waitFor();
  const failure=await observe('failed',true);assert.equal(failure.checked,false);assert.equal(failure.selected,'A-02-A');assert.equal(await read(p),saved);
  await resumed(saved,'A-02-B');
  if(!touch){
   await tab(p,'select-option');const base=await observe('option-before');
   await p.evaluate(()=>window.reject=true);await go('Space');await status(p).filter({hasText:'不能保存'}).waitFor();
   const changed=await observe('option-after',true);assert.equal(changed.focus,base.focus);assert.equal(changed.scroll,base.scroll);assert.equal(await read(p),saved);
   await tab(p,'candidate-draft');await go('Space');await status(p).filter({hasText:'本机已保存进度'}).waitFor();await settled();
   await p.evaluate(k=>{
     const take=navigator.locks.request.bind(navigator.locks);
     navigator.locks.request=(key,...args)=>key===k?new Promise(done=>{window.release=()=>done(take(key,...args))}):take(key,...args);
     window.reject=true;
   },key);
   await action(p,'next-question').press('Enter');await p.locator('[data-quiz-current]').filter({hasText:'3'}).waitFor();
   const initial=await observe('advanced');await p.evaluate(()=>window.release());await status(p).filter({hasText:'不能保存'}).waitFor();
   const late=await observe('late',true);assert.equal(late.q,'3');assert.equal(late.focus,'test-modal-title');assert.equal(late.scroll,initial.scroll);
  }
  assert.deepEqual(errors,[]);note({mode,verified:true,errors});
 }finally{await c.close()}
}
try{for(const touch of [false,true])if(!filter||filter===(touch?'tap':'keys'))await probe(touch)}
finally{await browser.close();await site.close()}
