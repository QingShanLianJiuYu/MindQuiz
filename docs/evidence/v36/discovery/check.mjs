import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile,mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const [root, engine, out]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const path=resolve(root,'a');
const {startCandidateArtifact}=await import(pathToFileURL(resolve(root,'source/scripts/serve-candidate-artifact.mjs')));
const site=await startCandidateArtifact({root:path});
const runtime=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')[engine];
const browser=await runtime.launch();
const print=(event,fields)=>console.log(JSON.stringify({engine,event,...fields}));
const sha=v=>createHash('sha256').update(v).digest('hex');
const history='mindquiz.p02-r01.history';
const draft='mindquiz.p02-r01.draft.communication-style';
const ids=site.manifest.testIds;
print('start',{node:process.version,version:browser.version(),origin:site.origin,manifest:sha(await readFile(resolve(path,'artifact-manifest.json'))),ids});
const context=await browser.newContext({viewport:{width:320,height:568},reducedMotion:'reduce'});
context.setDefaultTimeout(7000);
const unexpected=[],dialogs=[];
context.on('page',p=>{
  p.on('pageerror',error=>unexpected.push(error.message));
  p.on('dialog',async d=>{dialogs.push(d.type());await d.dismiss()});
});
await context.route('**/*',route=>{
  const req=route.request();
  if(new URL(req.url()).origin===site.origin && req.method()==='GET')return route.continue();
  unexpected.push(req.method());return route.abort();
});
let page;
const action=name=>page.locator('[data-action="'+name+'"]');
const enter=name=>action(name).first().press('Enter');
const shot=name=>page.screenshot({path:resolve(out,name+'.png'),animations:'disabled'});
const read=key=>page.evaluate(k=>localStorage.getItem(k),key);
const catalog=async()=>{
  if(page) await page.close();
  page=await context.newPage();
  await page.goto(site.url);
  await action('open-intro').first().waitFor();
  await page.locator('#history-container h2').waitFor();
};
const open=id=>page.locator('[data-test-id="'+id+'"][data-action="open-intro"]').press('Enter');
async function answer(id) {
  await open(id);
  await enter('start-test');
  for(let i=0;i<16;i++){
    await page.locator('[data-option-index="0"]').press('Enter');
    await enter('next-question');
    if(await action('candidate-save').count())break;
  }
  await enter('candidate-save');
  await page.getByRole('button',{name:'已保存摘要'}).waitFor();
  await page.locator('.mq-report-tools [role=status]').filter({hasText:'已保存'}).waitFor();
  await enter('close-modal');
  await page.locator('#test-modal').waitFor({state:'hidden'});
  await page.waitForURL(site.url);
}
async function visitHistory(){
  await page.locator('a[href="#history-section"]').press('Enter');
  await page.waitForURL(site.url+'#history-section');
  await page.evaluate(()=>document.fonts.ready);
  await page.keyboard.press('Tab');
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  return page.evaluate(()=>{
    const f=document.activeElement;
    const rows=Array.from(document.querySelectorAll('[data-action=candidate-history]'));
    const shown=rows.filter(n=>{const r=n.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}).length;
    const below=rows.filter(n=>n.getBoundingClientRect().top>=innerHeight).length;
    const panel=document.getElementById('history-container');
    return {firstTab:f.dataset.action||f.tagName,focusedText:f.innerText.slice(0,25),rows:rows.length,shown,below,
      clear:panel.querySelector('[data-action=candidate-clear-history]')?.innerText??null,
      practiceHint:panel.innerText.includes('小行动'),draftHint:/续答|草稿|进度/.test(panel.innerText),
      controls:Array.from(panel.querySelectorAll('button'),n=>n.dataset.action),notice:panel.querySelector('[role=status]')?.innerText,
      privacy:document.getElementById('candidate-privacy').innerText};
  });
}
try {
  await catalog();
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  for(const id of ids)await answer(id);
  const before=await read(history);
  assert.equal(JSON.parse(before).length,5);
  await open('communication-style');
  await enter('start-test');
  await page.locator('[data-option-index="0"]').press('Enter');
  await enter('next-question');
  await action('candidate-draft').check();
  await page.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
  const original=await read(draft);
  assert.equal(Object.keys(JSON.parse(original).choices).length,1);
  print('opt-in',{draftNote:await page.locator('.mq-draft').innerText(),draftFields:Object.keys(JSON.parse(original)).sort()});
  await catalog();
  const card=await page.locator('[data-test-id=communication-style]').innerText();
  const opened=await visitHistory();
  print('return',{...opened,card,unchanged:before===await read(history),draftRetained:original===await read(draft)});
  await shot('first-tab');
  assert.equal(opened.rows,5);
  if(opened.firstTab==='candidate-clear-history') await page.keyboard.press('Enter');
  else await enter('candidate-clear-history');
  await page.locator('#history-container [role=status]').waitFor();
  const message=await page.locator('#history-container [role=status]').innerText();
  const remaining=await read(history),kept=await read(draft);
  print('after-clear',{message,dialogs,before:5,after:remaining?JSON.parse(remaining).length:0,draftIdentical:original===kept,
    recordsAfter:await page.evaluate(()=>[localStorage.length,sessionStorage.length])});
  await shot('after-clear');
  assert.equal(remaining,null);
  assert.equal(original,kept);
  await catalog();
  await open('communication-style');
  await action('resume-test').waitFor();
  print('resume',{resume:await page.locator('.mq-resume-count').innerText(),controls:await page.locator('.mq-intro-main button').allInnerTexts()});
  await shot('resume');
  await enter('resume-test');
  await enter('go-back');
  assert.equal(await page.locator('[data-option-index="0"]').getAttribute('aria-pressed'),'true');
  await action('candidate-draft').uncheck();
  await page.locator('[data-candidate-draft-status]').filter({hasText:'已清除本机草稿'}).waitFor();
  assert.equal(await read(draft),null);
  print('manual-draft-clear',{restoredFirstAnswer:true,removed:true});
  await catalog();
  // Negative fixture only. No user data or app writes involved.
  const damaged=JSON.stringify([JSON.parse(before)[0],{testId:'incomplete-legacy'}]);
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[history,damaged]);
  await catalog();
  const partial=await visitHistory();
  print('partial',{...partial,preserved:damaged===await read(history)});
  await shot('partial');
  assert.equal(partial.rows,1);
  assert.equal(partial.clear,null);
  assert.equal(damaged,await read(history));
  assert.deepEqual(unexpected,[]);
  print('done',{unexpected,dialogs});
} finally {
  await context.close();
  await browser.close();
  await site.close();
}
