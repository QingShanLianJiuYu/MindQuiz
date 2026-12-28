import assert from 'node:assert/strict';
import {readFile,mkdir,appendFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const [artifact,src,folder,expected,mode='protect']=process.argv.slice(2);
assert(artifact&&src&&folder&&expected);
const root=resolve(artifact),out=resolve(folder);
await mkdir(out);
const sha=b=>createHash('sha256').update(b).digest('hex');
const manifest=sha(await readFile(join(root,'artifact-manifest.json')));
assert.equal(manifest,expected);
const {startCandidateArtifact}=await import(pathToFileURL(resolve(src,'scripts/serve-candidate-artifact.mjs')));
const req=createRequire(process.env.QA_BROWSER_DIR?resolve(process.env.QA_BROWSER_DIR,'package.json'):import.meta.url);
const {chromium}=req('playwright');
const server=await startCandidateArtifact({root});
const viewport={width:390,height:844};
const result={manifest,viewport,sourceTest:'meeting-role',sourceVector:'14253',targetTest:'spirit-animal',scope:'Single Chromium process and page. Product UI writes only, fictional choices. The recommendation card is scrolled to overlap a button measured in a prior introduction.',shots:{},runs:[],errors:[]};
const status=async()=>writeFile(join(out,'results.json'),JSON.stringify(result,null,2)+'\n');
const log=async(stage,info)=>appendFile(join(out,'events.jsonl'),JSON.stringify({stage,...info})+'\n');
let browser,step='launch';
try{
  browser=await chromium.launch({headless:true,args:['--single-process','--no-zygote'],timeout:45000,executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
  result.engine=browser.version();
  const page=await browser.newPage({viewport,hasTouch:true,locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(18000);
  page.setDefaultNavigationTimeout(30000);
  page.on('pageerror',e=>result.errors.push(e.name));
  const m=page.locator('#modal-content');
  const action=a=>m.locator('[data-action="'+a+'"]');
  const press=a=>action(a).press('Enter');
  const card=id=>page.locator('#test-cards-grid .mq-test[data-test-id="'+id+'"]');
  const report=m.locator('.mq-report-grid');
  const rec=m.locator('[data-action="open-recommend"][data-test-id="'+result.targetTest+'"]');
  const back=m.locator('[data-report-return]');
  const key='mindquiz.p02-r01.draft.'+result.targetTest;
  const raw=async()=>page.evaluate(k=>localStorage.getItem(k),key);
  const checkNoHistory=async()=>assert(await page.evaluate(()=>localStorage.getItem('mindquiz.p02-r01.history')===null));
  const shot=async id=>{
    const bytes=await page.screenshot({animations:'disabled',timeout:22000});
    result.shots[id]=sha(bytes);await writeFile(join(out,id+'.png'),bytes);
  };
  const load=async()=>{
    await page.goto(server.url);
    await card(result.sourceTest).waitFor();
    await page.evaluate(()=>document.fonts.ready);
  };
  const seed=async()=>{
    await card(result.targetTest).press('Enter');
    if(await raw()){
      await press('resume-test');await action('candidate-draft').waitFor();
      assert(await action('candidate-draft').isChecked());
    }else{
      await press('start-test');
      await action('select-option').nth(2).press('Enter');
      await press('next-question');
      await m.locator('[data-quiz-current]').filter({hasText:'2'}).waitFor();
      await action('candidate-draft').press('Space');
      await m.locator('[data-candidate-draft-status]').filter({hasText:'已保存'}).waitFor();
    }
    const saved=await raw();assert(saved);
    assert.equal(Object.keys(JSON.parse(saved).choices).length,1);
    assert(JSON.parse(saved).expiresAt>await page.evaluate(()=>Date.now()));
    await press('close-modal');
    await page.locator('#quiz-exit-message').filter({hasText:'已保存'}).waitFor();
    await page.locator('[data-confirm="exit"]').press('Enter');
    await page.waitForURL(server.url);
    await m.locator('[data-quiz-current]').waitFor({state:'hidden'});
    assert.equal(await raw(),saved);
    return saved;
  };
  const makeReport=async()=>{
    await card(result.sourceTest).press('Enter');await press('start-test');
    for(const n of result.sourceVector){
      await action('select-option').nth(+n-1).press('Enter');
      await press('next-question');
    }
    await report.waitFor();await rec.waitFor();
    await checkNoHistory();
    return sha(await report.textContent());
  };
  const infer=async()=>page.evaluate(()=>{
    const m=document.querySelector('#modal-content');
    const text=s=>m.querySelector(s)?.innerText??null;
    return {title:text('#test-modal-title'),returnOffered:!!m.querySelector('[data-report-return]'),current:text('[data-quiz-current]'),answered:text('[data-quiz-answered]'),resume:!!m.querySelector('[data-action="resume-test"]'),intro:!!m.querySelector('.mq-intro-main'),report:!!m.querySelector('.mq-report-grid'),focus:document.activeElement?.dataset.action??document.activeElement?.id??''};
  });
  const pos=async button=>{
    const box=await button.boundingBox();assert(box);
    const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
    assert(x>0&&x<viewport.width&&y>0&&y<viewport.height,JSON.stringify(box));
    assert(await button.evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),{x,y}));
    return {x,y,box};
  };
  const align=async({x,y})=>rec.evaluate((el,{x,y})=>{
    const modal=document.querySelector('#modal-content');
    const rect=el.getBoundingClientRect();
    modal.scrollTo({top:modal.scrollTop+rect.top+rect.height/2-y,behavior:'instant'});
    const after=el.getBoundingClientRect();
    return {hit:el.contains(document.elementFromPoint(x,y)),bounds:[after.left,after.top,after.right,after.bottom],scrollTop:modal.scrollTop};
  },{x,y});
  const trace=async()=>page.evaluate(()=>{
    const out=[];
    for(const type of ['pointerdown','click'])document.addEventListener(type,e=>{
      const node=e.target.closest('[data-action]');const item={type,kind:e.pointerType??null,action:node?.dataset.action,detail:e.detail,point:[e.clientX,e.clientY],time:e.timeStamp,trusted:e.isTrusted};out.push(item);
      if(type==='click')setTimeout(()=>item.prevented=e.defaultPrevented,0);
    },true);
    window.readReviewEvents=()=>out;
  });
  for(const saved of [true,false])for(const kind of ['mouse','touch']){
    const tag=(saved?'saved':'empty')+'-'+kind;
    step=tag+'-load';await load();
    if(!saved&&await raw()){
      // For a protected version, explicitly clear this synthetic control draft before the no-draft case.
      await card(result.targetTest).press('Enter');
      await press('restart-test');await m.locator('[data-quiz-current]').waitFor();
      assert.equal(await raw(),null);await load();
    }
    const before=saved?await seed():null;
    assert.equal(await raw(),before);
    await log('before',{tag,answers:saved?1:0,digest:before&&sha(before)});
    step=tag+'-report';
    const fingerprint=await makeReport();
    const target=saved?'restart-test':'start-test';
    step=tag+'-calibrate';
    await rec.press('Enter');await back.waitFor();
    await action(target).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const p=await pos(action(target));
    const preview=await infer();
    assert.equal(preview.resume,saved);
    if(kind==='mouse')await shot(tag+'-preview');
    assert.equal(await raw(),before);
    await page.keyboard.press('Escape');await report.waitFor();
    assert.equal(sha(await report.textContent()),fingerprint);
    assert(await rec.evaluate(el=>el===document.activeElement));
    assert.equal(await raw(),before);
    const aligned=await align(p);
    await log('calibrate',{tag,p,preview,aligned});assert(aligned.hit,JSON.stringify(aligned));
    if(kind==='mouse')await shot(tag+'-card');
    step=tag+'-repeat';
    await trace();
    if(kind==='mouse')await page.mouse.dblclick(p.x,p.y,{delay:40});
    else{
      await page.touchscreen.tap(p.x,p.y);
      await page.waitForTimeout(40);
      await page.touchscreen.tap(p.x,p.y);
    }
    await page.waitForTimeout(350);
    const events=await page.evaluate(()=>window.readReviewEvents());
    const touches=events.filter(e=>e.type==='pointerdown');
    const clicks=events.filter(e=>e.type==='click');
    const after=await raw(),screen=await infer();
    const hit=clicks.length===2&&clicks[0].action==='open-recommend'&&clicks[1].action===target;
    const gap=clicks.length>=2?clicks[1].time-clicks[0].time:null;
    const row={tag,kind,saved,preview,p,aligned,events,gap,hit,before:before&&sha(before),after:after&&sha(after),sameRaw:after===before,screen,sourceReport:fingerprint,calibrationReturned:true};
    result.runs.push(row);await log('repeated',row);await status();
    console.log(JSON.stringify({tag,hit,gap,sameRaw:row.sameRaw,screen}));
    await shot(tag+'-after');
    assert(hit&&screen.intro&&screen.returnOffered&&(screen.resume===saved)&&row.sameRaw);
    assert(clicks[1].prevented===true);
    step=tag+'-enter';
    // Deliberately press the key on the existing focus, without a locator, click or focus call.
    await page.evaluate(()=>{
      window.reviewKey=[];
      for(const type of ['keydown','keyup'])document.addEventListener(type,e=>window.reviewKey.push({type,key:e.key,trusted:e.isTrusted,repeat:e.repeat,focus:document.activeElement?.dataset.action??document.activeElement?.id??''}),true);
    });
    const active=await infer();
    assert.equal(active.focus,screen.focus);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    const finalRaw=await raw(),postKey=await infer();
    const keyEvents=await page.evaluate(()=>window.readReviewEvents());
    row.enter={keys:await page.evaluate(()=>window.reviewKey),focusBefore:active.focus,screen:postKey,raw:finalRaw&&sha(finalRaw),unchanged:finalRaw===before,events:keyEvents.slice(events.length)};
    await shot(tag+'-enter');
    await log('enter',{tag,...row.enter});await status();
    console.log(JSON.stringify({tag,enter:row.enter}));

    assert(events.every(e=>e.trusted));
    assert.equal(touches.length,2);assert(touches.every(t=>t.kind===kind));
    assert.deepEqual(touches[0].point,touches[1].point);
    assert.equal(active.focus,'test-modal-title');
    assert.equal(postKey.focus,'test-modal-title');
    assert.equal(finalRaw,before);
    assert(postKey.intro&&postKey.returnOffered&&postKey.resume===saved);
    assert.equal(row.enter.events.length,0);
    assert.deepEqual(row.enter.keys.map(k=>k.type),['keydown','keyup']);
    assert(row.enter.keys.every(k=>k.trusted&&!k.repeat&&k.key==='Enter'&&k.focus==='test-modal-title'));
    step=tag+'-back';
    row.returnMethod=postKey.intro&&postKey.returnOffered?'Escape':'browser-back';
    if(row.returnMethod==='Escape')await page.keyboard.press('Escape');
    else await page.goBack({waitUntil:'commit'});
    await page.waitForURL(server.url+'tests/'+result.sourceTest);
    await m.locator('.mq-intro-main,.mq-report-grid').first().waitFor();
    row.back=await infer();
    row.originalReturned=row.back.report&&sha(await report.textContent())===fingerprint;
    row.focusRestored=row.originalReturned&&await rec.evaluate(el=>el===document.activeElement);
    row.limit=saved?500:350;
    row.inWindow=gap!==null&&gap<=row.limit;
    row.nativeRepeat=clicks[1]?.detail>1;
    await checkNoHistory();row.noSummary=true;
    assert.equal(await raw(),finalRaw);
    if(kind==='mouse')await shot(tag+'-back');
    await log('back',{tag,back:row.back,originalReturned:row.originalReturned});
    console.log(JSON.stringify({tag,back:row.back,originalReturned:row.originalReturned}));
    await status();
  }
  assert.equal(page.context().pages().length,1);assert.deepEqual(result.errors,[]);
  result.complete=true;await status();
  if(mode==='protect')assert(result.runs.every(r=>r.hit&&(r.inWindow||r.nativeRepeat)&&r.sameRaw&&r.screen.intro&&r.screen.returnOffered&&r.originalReturned&&r.focusRestored&&r.returnMethod==='Escape'&&r.enter.unchanged&&r.enter.screen.intro&&r.enter.focusBefore==='test-modal-title'&&r.enter.events.length===0&&r.events.filter(e=>e.type==='click')[1]?.prevented));
}catch(e){
  result.incomplete={step,type:e.name};await status();console.error(step,e.name,String(e.message).replace(/https?:\/\/[^\s]+/g,'[local]').slice(0,500));process.exitCode=1;
}finally{await browser?.close();await server.close()}
