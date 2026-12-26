import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root,out,engine='chromium',mode='green']=process.argv.slice(2);
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const site=await startCandidateArtifact({root:resolve(root)});
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const log=row=>console.log(JSON.stringify(row));
const key='mindquiz.p02-r01.draft.meeting-role';
const viewport={width:320,height:568};
const sha=data=>createHash('sha256').update(data).digest('hex');
mkdirSync(out,{recursive:true});
let browser;
try{
  browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
  log({engine,version:browser.version(),source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),viewport,mode,
    manifest:sha(readFileSync(join(root,'artifact-manifest.json')))});
  const p=await browser.newPage({viewport,locale:'zh-CN',reducedMotion:'reduce'});
  p.setDefaultTimeout(18000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort());
  const action=name=>p.locator('[data-action="'+name+'"]').first();
  const draft=action('candidate-draft');
  const pressed=p.locator('[data-option-index][aria-pressed=true]');
  const select=async n=>{
    const btn=p.locator('[data-option-index="'+n+'"]');
    await btn.press('Space');
    return pressed.getAttribute('data-option-id');
  };
  const read=()=>p.evaluate(k=>localStorage.getItem(k),key);
  const shot=s=>p.screenshot({path:join(out,engine+'-'+s+'.png'),animations:'disabled'});
  const idle=async()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const draftMessage=msg=>p.locator('[data-candidate-draft-status]').filter({hasText:msg}).waitFor();
  const footer=async()=>{
    const container=p.locator('#modal-content');
    await container.evaluate(el=>el.scrollTo({top:el.scrollHeight,behavior:'instant'}));
    await idle();
  };
  async function record(stage,capture=false){
    await idle();
    const row=await p.evaluate(k=>{
      const doc=document.querySelector('#modal-content');
      const get=s=>doc.querySelector(s);
      const n=get('[data-action=candidate-draft]');
      const raw=JSON.parse(localStorage.getItem(k));
      const box=node=>{
        const {left,top,right,bottom}=node.getBoundingClientRect();
        return {y:[top,bottom].map(Math.round),visible:left>=0&&right<=innerWidth+1&&top>=-1&&bottom<=innerHeight+1&&
          [top+2,(top+bottom)/2,bottom-2].every(y=>node.contains(document.elementFromPoint((left+right)/2,y)))};
      };
      return {q:get('[data-quiz-current]').textContent,answered:get('[data-quiz-answered]').textContent,
        chosen:!!get('[aria-pressed=true][data-option-index]'),checked:n.checked,focused:document.activeElement===n,
        checkbox:box(n),overflow:doc.scrollWidth-doc.clientWidth,scroll:doc.scrollTop,
        messages:Array.from(doc.querySelectorAll('[role=status]'),el=>({text:el.innerText,tagged:el.hasAttribute('data-candidate-draft-status'),...box(el)})),
        stored:!!raw,recordedCount:raw?Object.keys(raw.choices).length:0,storedQuestion:raw?.questionId};
    },key);
    log({stage,...row});
    if(capture)await shot(stage);
    assert.equal(row.overflow,0);
    return row;
  }
  async function tabToDraft(){
    for(let i=0;i<10;i++){
      if(await draft.evaluate(n=>document.activeElement===n))return;
      await p.keyboard.press('Tab');
    }
    assert.fail('No keyboard path to draft checkbox');
  }
  await p.goto(site.url+'tests/meeting-role');
  await action('start-test').press('Enter');
  const first=await select(0);
  await tabToDraft();
  await p.keyboard.press('Space');
  await draftMessage('本机已保存进度');
  const start=await record('initial');
  assert.ok(start.checked&&start.stored&&start.recordedCount===1);
  await p.keyboard.press('Space');
  await draftMessage('已清除本机草稿');
  const cleared=await record('cleared');
  assert.equal(await read(),null);
  assert.ok(!cleared.checked&&!cleared.stored);
  await p.keyboard.press('Shift+Tab');
  assert.ok(await action('next-question').evaluate(n=>document.activeElement===n));
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('[data-quiz-current]').innerText(),'2');
  const second=await select(1);
  await tabToDraft();
  const off=await record('next-off');
  assert.ok(!off.checked&&!off.stored&&off.answered==='2');
  await p.keyboard.press('Space');await draftMessage('本机已保存进度');
  const actual=await record('reenabled',true);
  const stored=await read();
  assert.ok(stored&&actual.checked&&actual.focused&&actual.recordedCount===2);
  const data=JSON.parse(stored);
  assert.equal(data.questionId,'T-02');
  assert.deepEqual(data.choices,{'T-01':first,'T-02':second});
  await footer();
  const row=await record('receipt',true);
  assert.ok(row.messages.every(m=>m.visible));
  assert.ok(row.checkbox.visible&&row.focused);
  assert.equal(row.messages.length,mode==='red'?2:1);
  assert.equal(row.messages.filter(m=>/本机已保存进度/.test(m.text)).length,1);
  assert.equal(row.messages.filter(m=>/已清除/.test(m.text)).length,mode==='red'?1:0);
  await p.keyboard.press('Escape');
  const msg=await p.locator('#quiz-exit-message').innerText();
  assert.match(msg,/可以在测试介绍页继续/);
  await p.keyboard.press('Tab');await p.keyboard.press('Enter');
  await p.locator('#test-modal.hidden').waitFor({state:'attached'});
  assert.ok((await read())===stored);
  await p.locator('.mq-test[data-test-id=meeting-role]').press('Enter');
  await action('resume-test').waitFor();
  const shown=await p.locator('.mq-resume-count').innerText();
  assert.match(shown,/已答\s*2\s*\/\s*5\s*题/);
  assert.match(shown,/回到第\s*2\s*题/);
  await p.reload();
  await action('resume-test').waitFor();
  assert.equal(await p.locator('.mq-resume-count').innerText(),shown);
  assert.ok((await read())===stored);
  await shot('refreshed');
  log({stage:'after-reload',intro:shown,receipt:msg,bytesUnchanged:true});
  await action('resume-test').press('Enter');await draft.waitFor();
  const resumed=await record('resumed',true);
  assert.ok(resumed.checked&&resumed.q==='2'&&resumed.answered==='2'&&!resumed.messages.length);
  assert.equal(await pressed.getAttribute('data-option-id'),second);
  assert.ok((await read())===stored);
  await action('go-back').press('Enter');
  await p.locator('.mq-draft:not([aria-busy=true])').waitFor();
  assert.equal(await p.locator('[data-quiz-current]').innerText(),'1');
  assert.equal(await pressed.getAttribute('data-option-id'),first);
  assert.deepEqual(errors,[]);
  log({stage:'complete',bothChoicesVerified:true,preservedUntilNavigation:true,errors});
}finally{await browser?.close();await site.close()}
