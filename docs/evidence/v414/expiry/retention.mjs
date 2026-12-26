import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [source, artifact, engine='chromium', output='results', ...subset] = process.argv.slice(2);
const root=resolve(artifact), internal=existsSync(resolve(root,'internal-manifest.json'));
const scripts=pathToFileURL(resolve(source,'scripts')+'/');
const manifest=await readFile(resolve(root,internal?'internal-manifest.json':'artifact-manifest.json'));
const site=internal?await(await import(new URL('serve-internal-candidate.mjs',scripts))).startInternalCandidate(root,{profile:'v32'}):
  await(await import(new URL('serve-candidate-artifact.mjs',scripts))).startCandidateArtifact({root});
const req=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const browser=await req('playwright')[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const viewport={width:390,height:844};
const day=86400000, base=Date.UTC(2030,1,3,9);
const key='mindquiz.p02-r01.draft.spirit-animal';
const url=site.origin+'/candidate/tests/spirit-animal';
const log=(event,detail)=>console.log(JSON.stringify({event,...detail}));
const act=(p,name)=>p.locator('#modal-content [data-action="'+name+'"]');
const enter=(p,name)=>act(p,name).press('Enter');
const option=(p,id)=>p.locator('[data-option-id="'+id+'"]').press('Enter');
const read=p=>p.evaluate(k=>localStorage.getItem(k),key);
const draft=p=>act(p,'candidate-draft');
const status=p=>p.locator('[data-candidate-draft-status]');
const dialog=p=>p.locator('.confirm-dialog');
const stay=p=>p.locator('[data-confirm="cancel"]');
const leave=p=>p.locator('[data-confirm="exit"]');
const idle=p=>p.locator('.mq-draft:not([aria-busy="true"])').waitFor();
const notice=p=>p.locator('#modal-content [role="status"]').allInnerTexts();
const answers={'A-01':'A-01-C','A-02':'A-02-B'};
const now=p=>p.evaluate(()=>Date.now());
const receipt=p=>status(p).filter({hasText:'本机已保存进度'}).waitFor();
const selected=async(p,id='A-02-B')=>{
  assert.equal(await p.locator('[data-quiz-current]').innerText(),'2');
  assert.equal(await p.locator('[data-quiz-answered]').innerText(),'2');
  assert.equal(await p.locator('[aria-pressed=true][data-option-id]').getAttribute('data-option-id'),id);
};
async function shot(p,name,target){
  if(target) await target.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(im=>im.complete&&im.getClientRects().length).map(im=>im.decode()))});
  await p.screenshot({path:resolve(output,engine+'-'+name+'.png'),animations:'disabled'});
}
async function prepare(p,live){
  await p.goto(url);
  await enter(p,'start-test');
  await option(p,'A-01-C');
  await enter(p,'next-question');
  await option(p,'A-02-B');
  await selected(p);
  assert.equal(await read(p),null);
  const t=await now(p);
  await draft(p).press('Space');
  await receipt(p);
  await idle(p);
  const raw=await read(p),record=JSON.parse(raw);
  assert.equal(record.questionId,'A-02');
  assert.deepEqual(record.choices,answers);
  if(live) assert.ok(record.expiresAt>=t+day&&record.expiresAt<=await now(p)+day);
  else assert.equal(record.expiresAt,base+day);
  return raw;
}
async function fixed(context,at) {
  await context.clock.setFixedTime(new Date(at));
  for(const p of context.pages()) assert.equal(await now(p),at);
}
async function explicitRetry(p){
  assert.equal(await draft(p).isChecked(),false);
  await draft(p).press('Space');
  await idle(p);
  const message=await status(p).innerText();
  const enabled=await draft(p).isChecked();
  const raw=await read(p);
  if(enabled){
    assert.match(message,/本机已保存进度/);
    assert.deepEqual(JSON.parse(raw).choices,answers);
  }
  return {enabled,message,stored:raw!==null};
}
async function exercise(context,p,mode) {
  const live=mode==='sleep-exit';
  if(live) await context.clock.install({time:new Date(base)});
  else await fixed(context,base);
  const raw=await prepare(p,live);
  const expires=JSON.parse(raw).expiresAt;
  const advance=async offset=>{
    if(live) {
      await context.clock.fastForward(expires+offset-await now(p));
      const drift=await now(p)-expires;
      assert.ok(drift>=offset && drift<offset+30000);
    } else await fixed(context,expires+offset);
  };
  if(mode==='reopen'){
    await advance(-1);
    await p.reload();
    await act(p,'resume-test').waitFor();
    assert.equal(await now(p),expires-1);
    assert.equal(await read(p),raw);
    await advance(0);
    assert.equal(await read(p),raw,'Inactive draft should be checked on read, not written by the driver');
    await p.reload();
    await act(p,'start-test').waitFor();
    assert.equal(await now(p),expires);
    assert.equal(await read(p),null);
    assert.equal(await act(p,'resume-test').count(),0);
    assert.match((await notice(p)).join(''),/过期/);
    return {resumeOneMillisecondBefore:true,clearedAtExpiry:true,notice:await notice(p)};
  }
  if(mode==='old-intro' || mode==='renewed'){
    await advance(-60000);
    const other=await context.newPage();
    await other.goto(url);
    await act(other,'resume-test').waitFor();
    assert.equal(await now(other),expires-60000);
    assert.equal(await read(other),raw);
    let latest=raw;
    if(mode==='renewed'){
      await p.bringToFront();
      await option(p,'A-02-D');
      await idle(p);
      await receipt(p);
      latest=await read(p);
      assert.equal(JSON.parse(latest).expiresAt,expires+day-60000);
      assert.equal(JSON.parse(latest).choices['A-02'],'A-02-D');
      await other.bringToFront();
    }
    await advance(5000);
    assert.equal(await read(other),latest);
    await enter(other,'resume-test');
    if(mode==='renewed'){
      await act(other,'resume-test').waitFor();
      assert.match((await notice(other)).join(''),/进度已改变/);
      await enter(other,'resume-test');
      await selected(other,'A-02-D');
      assert.equal(await read(other),latest);
      return {staleControlRechecked:true,renewedRecordPreserved:true};
    }
    await act(other,'start-test').waitFor();
    assert.equal(await read(other),null);
    const info=await notice(other);
    assert.match(info.join(''),/过期/);
    await shot(other,'expired-intro');
    await p.bringToFront();
    await status(p).filter({hasText:'停止保存'}).waitFor();
    await selected(p);
    assert.equal(await draft(p).isChecked(),false);
    await shot(p,'other-cleanup',status(p));
    const stopped=await status(p).innerText();
    await option(p,'A-02-D');
    await idle(p);
    await selected(p,'A-02-D');
    assert.equal(await read(p),null);
    return {staleControlCleared:true,notice:info,stopped,answersStillEditable:true,automaticRewrite:false};
  }
  if(mode==='exit-open'){
    await advance(-1000);
    await enter(p,'close-modal');
    assert.match(await dialog(p).innerText(),/退出前会再次核对/);
    await advance(5000);
    assert.equal(await read(p),raw);
    await leave(p).press('Enter');
    await dialog(p).waitFor();
    assert.equal(await read(p),null);
    assert.ok(await stay(p).evaluate(el=>document.activeElement===el));
    await selected(p);
    const warning=await dialog(p).innerText();
    await leave(p).press('Enter');
    await p.locator('#test-modal').waitFor({state:'hidden'});
    assert.equal(await read(p),null);
    return {blockedFirstConfirmation:true,warning,secondExitWorked:true};
  }
  if(mode==='normal'){
    await advance(-1000);
    await enter(p,'close-modal');
    const prompt=await dialog(p).innerText();
    assert.match(prompt,/退出前会再次核对/);
    await stay(p).press('Enter');
    await selected(p);
    assert.equal(await read(p),raw);
    assert.equal(await draft(p).isChecked(),true);
    return {beforeExpiry:true,cancelPreserved:true};
  }
  await advance(60000);
  const idleReceipt=await status(p).innerText();
  const last=await read(p);
  assert.equal(last,raw);
  assert.ok(await now(p)>expires);
  if(mode==='edit'){
    await option(p,'A-02-D');
    await idle(p);
    await receipt(p);
    const latest=await read(p);
    assert.equal(JSON.parse(latest).choices['A-02'],'A-02-D');
    assert.equal(JSON.parse(latest).expiresAt,expires+day+60000);
    await p.reload();
    await enter(p,'resume-test');
    await selected(p,'A-02-D');
    return {newEditExtendedAfterIdle:true,oldConsentStillActive:true,ttlAfterChangeMs:day};
  }
  if(mode==='local-exit') await shot(p,'idle',status(p));
  await enter(p,'close-modal');
  await dialog(p).waitFor();
  assert.equal(await read(p),null);
  assert.equal(await leave(p).innerText(),'放弃并退出');
  const prompt=await dialog(p).innerText();
  if(mode==='local-exit') await shot(p,'expired-exit');
  await stay(p).press('Enter');
  await selected(p);
  const stopped=await status(p).innerText();
  const retry1=await explicitRetry(p);
  const retry2=!retry1.enabled?await explicitRetry(p):null;
  await selected(p);
  await shot(p,mode+'-retry',status(p));
  const result={clock:live?'running+fastForward':'fixedDate+nativeTimers',idleReceipt,prompt,stopped,retry1,retry2,answersKept:true};
  log(mode,result);
  assert.ok(retry1.enabled&&retry1.stored,'Rechecking local retention after this same page removed its own expired draft must work');
  return result;
}
await mkdir(output,{recursive:true});
log('metadata',{manifest:createHash('sha256').update(manifest).digest('hex'),viewport,engine,version:browser.version(),playwright:req('playwright/package.json').version});
const modes=subset.length?subset:['local-exit','sleep-exit','normal','reopen','old-intro','renewed','exit-open','edit'];
try{
  for(const mode of modes){
    const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    context.setDefaultTimeout(15000);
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
