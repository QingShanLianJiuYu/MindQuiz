import { createRequire } from 'node:module';
import { resolve,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync,readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const [root,out,e='chromium',width='320',size='200']=process.argv.slice(2);
const view={width:+width,height:+width===320?568:768};
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const site=await startCandidateArtifact({root:resolve(root)});
const note=x=>console.log(JSON.stringify(x));
const prefix=[e,width,size].join('-');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const sha=x=>createHash('sha256').update(readFileSync(x)).digest('hex');
mkdirSync(out,{recursive:true});
let browser,p;
try{
 browser=await pw[e].launch({executablePath:process.env['MQ_'+e.toUpperCase()+'_EXECUTABLE']});
 p=await browser.newPage({viewport:view,locale:'zh-CN',reducedMotion:'reduce',acceptDownloads:true});
 p.setDefaultTimeout(9000);
 p.on('pageerror',x=>note({error:x.message}));
 await p.route('**/*',route=>new URL(route.request().url()).origin===site.origin?route.continue():route.abort());
 note({engine:e,version:browser.version(),view,size,source:git('rev-parse','HEAD'),dirty:git('status','--porcelain')!=='',manifest:sha(join(root,'artifact-manifest.json'))});
 const capture=async s=>p.screenshot({path:join(out,prefix+'-'+s+'.png'),animations:'disabled'});
 const wait=async()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
 const key=k=>p.keyboard.press(k);
 const act=name=>'[data-action="'+name+'"]';
 const m=selector=>p.locator(selector).first();
 let serial=0,stage='',test='';
 const bad=[],captured=new Set(),events=[];
 async function focus(s,force=false){
  await wait();
  const f=await p.evaluate(()=>{
   const n=document.activeElement;
   const {left,right,top,bottom,height}=n.getBoundingClientRect();
   const x=(left+right)/2;
   const full=top>=-1&&bottom<=innerHeight+1&&left>=-1&&right<=innerWidth+1;
   const hits=[top+3,(top+bottom)/2,bottom-3].map(y=>n.contains(document.elementFromPoint(x,y)));
   const parent=n.closest('label'); const box=parent?.getBoundingClientRect();
   return {a:n.dataset.action||n.id||n.tagName,key:n.dataset.testId||n.dataset.optionId||n.dataset.recordId,rect:[left,top,right,bottom].map(Math.round),full,hits,label:box?[box.top,box.bottom].map(Math.round):undefined,excerpt:n.innerText?.trim().substring(0,21)};
  });
  const failure=!f.full||!f.hits.every(Boolean)||f.label&&(f.label[0]<-1||f.label[1]>view.height+1);
  const row={stage:s,...f};
  events.push(row);
  if(failure || force){
    const name=test+'-'+s+'-'+f.a;
    if(!captured.has(name)){
      await capture(name);
      captured.add(name);
    }
    note({focus:row,test,issue:!!failure,photo:name});
    if(failure)bad.push(row);
  }
  return f;
 }
 async function to(sel,step,back=false,n=50) {
  for(let i=0;i<=n;i++){
    if(await p.evaluate(sel=>document.activeElement.matches(sel),sel))return i;
    await key(back?'Shift+Tab':'Tab');
    await focus(step);
  }
  throw Error('cannot tab to '+sel+' at '+step);
 }
 const press=async(sel,s,back=false)=>{await to(sel,s,back);await key('Enter')};
 async function inspect(s,force=false){
  stage=s;
  const data=await p.evaluate(()=>{
   const panel=document.querySelector('#test-modal:not(.hidden) #modal-content')||document.body;
   const walker=document.createTreeWalker(panel,NodeFilter.SHOW_TEXT);
   const rows=[], controls=[];
   let tn;
   while(tn=walker.nextNode()){
    const t=tn.data.trim(),n=tn.parentElement;
    if(t.length<3||!/[\u4e00-\u9fff]/.test(t)||n.closest('template,style,script,[hidden],[aria-hidden=true]'))continue;
    const r=document.createRange();r.selectNodeContents(tn);
    const rects=Array.from(r.getClientRects()).filter(x=>x.width>0&&x.height>0);
    if(!rects.length)continue;
    const font=parseFloat(getComputedStyle(n).fontSize);
    const max=Math.max(...rects.map(r=>r.width));
    const a=n.closest('a,button,summary,label');
    const name=a?.dataset.action||a?.tagName||n.className||n.tagName;
    const row={name,text:t.slice(0,22),font,maxChars:Math.round(max/font*10)/10,lines:rects.length};
    rows.push(row);if(a)controls.push(row);
   }
   const minByWidth=arr=>arr.filter(x=>x.lines>1).sort((a,b)=>a.maxChars-b.maxChars)[0];
   const vertical=rows.filter(x=>x.lines>=3&&x.maxChars<2.2);
   const over=[...panel.querySelectorAll('button,summary,label')].flatMap(n=>{
    if(n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().height<=innerHeight)return [];
    return [{id:n.dataset.action||n.tagName,text:n.innerText.slice(0,22),h:Math.ceil(n.getBoundingClientRect().height),dx:n.scrollWidth-n.clientWidth}];
   });
   return {root:getComputedStyle(document.documentElement).fontSize,dx:Math.max(panel.scrollWidth,document.documentElement.scrollWidth)-innerWidth,nt:rows.length,nc:controls.length,min:minByWidth(rows),minControl:minByWidth(controls),vertical,over};
  });
  note({test,stage:s,...data});
  if(data.dx||data.vertical.length||data.over.length||force)await capture(test+'-'+s);
 }
 await p.goto(site.url);
 await m('.mq-test').waitFor();await p.evaluate(s=>document.documentElement.style.fontSize=s+'%',size);await p.evaluate(()=>document.fonts.ready);
 await inspect('home',true);
 const routes={'meeting-role':'11111','spirit-animal':'3421422313','happiness-source':'214323','communication-style':'111111','ei-person':'1111111'};
 for(const [id,answers] of Object.entries(routes)){
  test=id;
  const card='.mq-test[data-test-id="'+id+'"]';
  if(id==='meeting-role')await press(card,'open');else await m(card).press('Enter');
  await m(act('start-test')).waitFor();await focus('intro');await inspect('intro');await press(act('start-test'),'start');
  let i=0;
  for(const digit of answers){
   const q=++i;
   await m('[data-quiz-current]').waitFor();
   assert.equal(await m('[data-quiz-current]').innerText(),String(q));
   await focus('q'+q);
   await inspect('q'+q);
   const choice='[data-option-index="'+(Number(digit)-1)+'"]';
   await to(choice,'pick'+q);
   await key('Space');
   await focus('selected'+q);
   assert.equal(await m(choice).getAttribute('aria-pressed'),'true');
   const next=act('next-question');
   await to(next,'next'+q);
   if(id==='meeting-role'&&q===1){
    await to(act('candidate-draft'),'draft');
    await key('Space');await m('[data-action=candidate-draft]:checked').waitFor();
    await focus('drafton',true);await inspect('drafton');
    await to(next,'back-from-draft',true);
   }
   await key('Enter');
  }
  await m('[data-result-key]').waitFor();await focus('report');
  await inspect('report');
  await press(act('candidate-share'),'share');await m(act('candidate-download')).waitFor();await focus('share');await inspect('share');
  if(id==='spirit-animal'){
    await to(act('candidate-share-toggle'),'share-toggle');await key('Space');
    await focus('opt-in',true);await inspect('opt-in');
    await key('Space');await focus('opt-out');
  }
  await press(act('candidate-share-back'),'share-back',true);await m(act('candidate-save')).waitFor();
  await focus('share-return');await press(act('candidate-save'),'report-save');
  await m('.mq-report-tools [role=status]').waitFor();await focus('saved');await inspect('saved');
  await key('Escape');
  await m('.mq-test').waitFor();await p.locator('#test-modal.hidden').waitFor({state:'attached'});
  await focus('returned');await inspect('history');
  const record='[data-record-id="'+id+'"]';
  await press(record,'history-link');await m('.mq-history-reader').waitFor();await focus('reader',id==='meeting-role');await inspect('reader');
  await to('[data-history-practice]','practice');await key('Space');await focus('expanded');await inspect('expanded');await key('Escape');await p.locator('#test-modal.hidden').waitFor({state:'attached'});
  await focus('back-history');
  if(id==='spirit-animal'){
    await press(act('candidate-remove-one'),'remove');
    await focus('remove-cancel',true);await inspect('remove');
    await to(act('candidate-remove-confirm'),'remove-confirm');await key('Escape');await focus('remove-return');
  }
 }
 await press(act('candidate-clear-history'),'clear');await focus('clear-cancel',true);await inspect('clear-panel');await to(act('candidate-remove-confirm'),'clear-confirm');await key('Escape');
 note({done:true,checks:events.length,issues:bad.length});
} catch(err) {
 note({failure:err.message.slice(0,320),active:await p?.evaluate(()=>document.activeElement.outerHTML.slice(0,160))});if(p)await p.screenshot({path:join(out,prefix+'-stop.png')});process.exitCode=1;
} finally {await browser?.close();await site.close()}
