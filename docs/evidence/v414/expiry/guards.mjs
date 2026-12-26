import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [source, artifact, engine='chromium', output='supplement', ...subset] = process.argv.slice(2);
const root=resolve(artifact), scripts=pathToFileURL(resolve(source,'scripts')+'/');
const manifest=await readFile(resolve(root,'artifact-manifest.json'));
const site=await(await import(new URL('serve-candidate-artifact.mjs',scripts))).startCandidateArtifact({root});
const req=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const browser=await req('playwright')[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const viewport={width:390,height:844};
const day=86400000, base=Date.UTC(2030,1,3,9);
const key='mindquiz.p02-r01.draft.spirit-animal';
const url=site.origin+'/candidate/tests/spirit-animal';
const log=(event,detail)=>console.log(JSON.stringify({event,...detail}));
const act=(p,name)=>p.locator('#modal-content [data-action="'+name+'"]');
const tap=(p,name)=>act(p,name).tap();
const option=(p,id)=>p.locator('[data-option-id="'+id+'"]').tap();
const read=p=>p.evaluate(k=>localStorage.getItem(k),key);
const draft=p=>act(p,'candidate-draft');
const status=p=>p.locator('[data-candidate-draft-status]');
const dialog=p=>p.locator('.confirm-dialog');
const stay=p=>p.locator('[data-confirm="cancel"]');
const leave=p=>p.locator('[data-confirm="exit"]');
const idle=p=>p.locator('.mq-draft:not([aria-busy="true"])').waitFor();
const answers={'A-01':'A-01-C','A-02':'A-02-B'};
const now=p=>p.evaluate(()=>Date.now());
const receipt=p=>status(p).filter({hasText:'本机已保存进度'}).waitFor();
const selected=async(p,id='A-02-B')=>{
  assert.equal(await p.locator('[data-quiz-current]').innerText(),'2');
  assert.equal(await p.locator('[data-quiz-answered]').innerText(),'2');
  assert.equal(await p.locator('[aria-pressed=true][data-option-id]').getAttribute('data-option-id'),id);
};
async function shot(p,name){
  await status(p).evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
  await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:resolve(output,engine+'-'+name+'.png'),animations:'disabled'});
}
async function prepare(p){
  await p.goto(url);
  await tap(p,'start-test');
  await option(p,'A-01-C');
  await tap(p,'next-question');
  await option(p,'A-02-B');
  await selected(p);
  assert.equal(await read(p),null);
  await draft(p).tap();
  await receipt(p);
  await idle(p);
  const raw=await read(p),record=JSON.parse(raw);
  assert.equal(record.questionId,'A-02');
  assert.deepEqual(record.choices,answers);
  assert.equal(record.expiresAt,base+day);
  return raw;
}
async function fixed(context,at) {
  await context.clock.setFixedTime(new Date(at));
  for(const p of context.pages()) assert.equal(await now(p),at);
}
async function exercise(context,p,mode) {
  await fixed(context,base);
  const raw=await prepare(p);
  const expires=JSON.parse(raw).expiresAt;
  const advance=offset=>fixed(context,expires+offset);
  const checkBlocked=async(other,expected)=>{
    await p.bringToFront();
    assert.equal(await read(p),expected);
    assert.equal(await draft(p).isChecked(),false);
    await draft(p).tap();
    await idle(p);
    const message=await status(p).innerText();
    assert.equal(await draft(p).isChecked(),false);
    assert.match(message,/停止保存/);
    await selected(p);
    assert.equal(await read(p),expected);
    assert.equal(await read(other),expected);
    return {explicitRetryBlocked:true,otherPageBytesPreserved:true,message};
  };
  if(['other-delete','other-expired','other-edit'].includes(mode)){
    await advance(mode==='other-expired'?1:-1000);
    const other=await context.newPage();
    await other.goto(url);
    assert.equal(await now(other),expires+(mode==='other-expired'?1:-1000));
    if(mode==='other-delete'){
      await tap(other,'restart-test');
      await draft(other).waitFor();
    }else if(mode==='other-edit'){
      await tap(other,'resume-test');
      await selected(other);
      await option(other,'A-02-D');
      await idle(other);
      await selected(other,'A-02-D');
    }else{
      await act(other,'start-test').waitFor();
      await other.locator('#modal-content [role="status"]').filter({hasText:'过期'}).waitFor();
    }
    const latest=await read(other);
    if(mode==='other-edit')assert.equal(JSON.parse(latest).choices['A-02'],'A-02-D');
    else assert.equal(latest,null);
    await status(p).filter({hasText:'停止保存'}).waitFor();
    await advance(60000);
    return checkBlocked(other,latest);
  }
  const during=mode==='prompt-expiry';
  await advance(during?-1000:60000);
  assert.equal(await read(p),raw);
  await tap(p,'close-modal');
  if(during){
    assert.match(await dialog(p).innerText(),/退出前会再次核对/);
    await advance(60000);
    await leave(p).tap();
    assert.ok(await stay(p).evaluate(node=>node===document.activeElement));
  }
  await dialog(p).waitFor();
  assert.equal(await read(p),null);
  assert.equal(await leave(p).innerText(),'放弃并退出');
  const warning=await dialog(p).innerText();
  if(mode==='discard'){
    await leave(p).tap();
    await p.locator('#test-modal').waitFor({state:'hidden'});
    assert.equal(await read(p),null);
    await p.goto(url);
    await act(p,'start-test').waitFor();
    assert.equal(await act(p,'resume-test').count(),0);
    assert.equal(await read(p),null);
    return {warning,discarded:true,noResume:true};
  }
  await stay(p).tap();
  await selected(p);
  assert.equal(await draft(p).isChecked(),false);
  assert.equal(await read(p),null);
  if(mode==='new-writer'){
    const other=await context.newPage();
    await other.goto(url);
    await tap(other,'start-test');
    await option(other,'A-01-B');
    await draft(other).tap();
    await idle(other);
    await receipt(other);
    const latest=await read(other);
    assert.deepEqual(JSON.parse(latest).choices,{'A-01':'A-01-B'});
    return checkBlocked(other,latest);
  }
  assert.ok(['prompt-expiry','edit-opt-in'].includes(mode));
  await option(p,'A-02-D');
  await selected(p,'A-02-D');
  await idle(p);
  assert.equal(await draft(p).isChecked(),false);
  assert.equal(await read(p),null);
  await draft(p).tap();
  await idle(p);
  const latest=await read(p), message=await status(p).innerText();
  await shot(p,mode);
  log('tap',{mode,warning,automaticWrite:false,message,enabled:await draft(p).isChecked(),stored:latest!==null});
  assert.equal(await draft(p).isChecked(),true,'Explicit tap after own expiry must enable saving');
  assert.match(message,/本机已保存进度/);
  assert.deepEqual(JSON.parse(latest).choices,{...answers,'A-02':'A-02-D'});
  assert.equal(JSON.parse(latest).expiresAt,await now(p)+day);
  await tap(p,'close-modal');
  assert.match(await dialog(p).innerText(),/退出前会再次核对/);
  await leave(p).tap();
  await p.locator('#test-modal').waitFor({state:'hidden'});
  assert.equal(await read(p),latest);
  await advance(day+59999);
  await p.goto(url);
  await tap(p,'resume-test');
  await selected(p,'A-02-D');
  assert.equal(await read(p),latest);
  return {userEditedWhileSavingOff:true,automaticWrite:false,newTtlMs:day,latestAnswersRestoredOneMillisecondBeforeNextExpiry:true};
}
await mkdir(output,{recursive:true});
log('metadata',{manifest:createHash('sha256').update(manifest).digest('hex'),viewport,engine,version:browser.version(),playwright:req('playwright/package.json').version,clock:'fixedDate+nativeTimers',input:'touch'});
const modes=subset.length?subset:['discard','other-delete','other-expired','other-edit','new-writer','edit-opt-in','prompt-expiry'];
try{
  for(const mode of modes){
    const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    context.setDefaultTimeout(10000);
    const errors=[];
    context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    try{
      const p=await context.newPage();
      const result=await exercise(context,p,mode);
      assert.deepEqual(errors,[]);
      log('pass',{mode,...result});
    }catch(error){
      log('fail',{mode,reason:error.message,errors});
      process.exitCode=1;
    }finally{await context.close();}
  }
}finally{await browser.close();await site.close();}
