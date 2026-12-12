import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const [root, engine, folder] = process.argv.slice(2);
assert.ok(root && folder && ['chromium','webkit'].includes(engine));
const out = resolve(folder);
await mkdir(out, { recursive: true });
const artifact = resolve(root, 'a');
const { startCandidateArtifact } = await import(pathToFileURL(resolve(root, 'source/scripts/serve-candidate-artifact.mjs')));
const sha = value => createHash('sha256').update(value).digest('hex');
const site = await startCandidateArtifact({ root: artifact });
const req = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'));
const browser = await req('playwright')[engine].launch();
const print = row => console.log(JSON.stringify({ engine, ...row }));
const historyKey = 'mindquiz.p02-r01.history';
const draftKey = 'mindquiz.p02-r01.draft.communication-style';
const ids = ['spirit-animal','communication-style','happiness-source','ei-person','meeting-role'];
const action = (page,name) => page.locator('[data-action="'+name+'"]');
const key = (page,name) => action(page,name).first().press('Enter');
const read = (page,id) => page.evaluate(id => localStorage.getItem(id),id);
const wait = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
const focus = locator => locator.evaluate(n => n===document.activeElement);
const panel = page => page.locator('#history-container');
const receipt = page => panel(page).locator('[role=status]');
const open = (page,id) => page.locator('[data-action=open-intro][data-test-id="'+id+'"]').press('Enter');
const control = page => action(page,'candidate-clear-history');
const cancel = page => action(page,'candidate-remove-cancel');
const confirm = page => action(page,'candidate-remove-confirm');
async function box(locator) {
  return locator.evaluate(n=>{
    const {top,bottom,left,right}=n.getBoundingClientRect();
    const visible=top>=0&&bottom<=innerHeight&&left>=0&&right<=innerWidth&&
      [top+2,(top+bottom)/2,bottom-2].every(y=>n.contains(document.elementFromPoint((left+right)/2,y)));
    return {text:n.innerText,focused:n===document.activeElement,visible,top,bottom,
      overflow:document.documentElement.scrollWidth-innerWidth,outline:getComputedStyle(n).outlineStyle};
  });
}
async function saveViaUI(page,id) {
  await open(page,id);
  await key(page,'start-test');
  for(let i=0; i<16; i++) {
    await page.locator('[data-option-index="0"]').press('Enter');
    await key(page,'next-question');
    if(await action(page,'candidate-save').count()) break;
  }
  await key(page,'candidate-save');
  await page.getByRole('button',{name:'已保存摘要'}).waitFor();
  await page.locator('.mq-report-tools [role=status]').filter({hasText:'已保存'}).waitFor();
  await key(page,'close-modal');
  await page.locator('#test-modal').waitFor({state:'hidden'});
  await page.waitForURL(site.url);
}

async function check(scale) {
  const ctx = await browser.newContext({viewport:{width:320,height:568},reducedMotion:'reduce'});
  ctx.setDefaultTimeout(7000);
  const errors=[],failures=[];
  const log = (event,data={}) => print({scale,event,...data});
  const verify = (condition,issue) => { if(!condition) failures.push(issue); };
  const shot = (page,name) => page.screenshot({path:resolve(out,scale+'-'+name+'.png'),animations:'disabled'});
  ctx.on('page',page=>{
    page.on('pageerror',error=>errors.push(error.message));
    page.on('dialog',async dialog=>{errors.push(dialog.type());await dialog.dismiss();});
    page.on('download',()=>errors.push('unexpected download'));
  });
  await ctx.route('**/*',route=>{
    const r=route.request();
    if(new URL(r.url()).origin===site.origin&&r.method()==='GET') return route.continue();
    errors.push('external or non-GET'); return route.abort();
  });
  async function catalog() {
    const page=await ctx.newPage();
    await page.goto(site.url);
    await action(page,'open-intro').first().waitFor();
    await panel(page).locator('h2').waitFor();
    if(scale===200) await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).fontSize),scale===200?'32px':'16px');
    return page;
  }
  async function visit(page) {
    await page.locator('a[href="#history-section"]').press('Enter');
    await page.waitForURL(site.url+'#history-section');
    await page.keyboard.press('Tab');
    await wait(page);
    const rows=await panel(page).locator('li').evaluateAll(nodes=>nodes.map(li=>({
      id:li.querySelector('[data-action=candidate-history]')?.dataset.recordId,
      hint:li.innerText.includes('小行动'),
    })));
    return {rows,focus:await page.evaluate(()=>document.activeElement.dataset.action),
      first:await box(action(page,'candidate-history').first()),clear:await control(page).allInnerTexts(),
      notice:await receipt(page).allInnerTexts(),privacy:await page.locator('#candidate-privacy').innerText()};
  }
  async function tabTo(page,target) {
    const trail=[];
    for(let i=0;i<18;i++){
      if(await focus(target)) return trail;
      await page.keyboard.press('Tab');
      trail.push(await page.evaluate(()=>document.activeElement.dataset.action||document.activeElement.tagName));
    }
    throw Error('Tab did not reach '+target);
  }
  let page;
  try {
    const start=await catalog();
    assert.deepEqual(await start.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    for(const id of ids) await saveViaUI(start,id);
    const before=await read(start,historyKey);
    const records=JSON.parse(before);
    assert.deepEqual(records.map(r=>r.testId),[...ids].reverse());
    await open(start,'communication-style');
    await key(start,'start-test');
    await start.locator('[data-option-index="0"]').press('Enter');
    await key(start,'next-question');
    await action(start,'candidate-draft').check();
    await start.locator('[data-candidate-draft-status]').filter({hasText:'本机已保存进度'}).waitFor();
    const original=await read(start,draftKey);
    assert.equal(Object.keys(JSON.parse(original).choices).length,1);
    log('setup',{saved:records.length,draftFields:Object.keys(JSON.parse(original)).sort(),
      draftNote:await start.locator('.mq-draft').innerText()});
    await start.close();
    const observer=await catalog();
    await action(observer,'candidate-history').first().press('Enter');
    const reader=observer.locator('.mq-history-reader');
    await reader.locator('[data-history-practice]').first().press('Enter');
    assert.equal(await reader.locator('[data-history-practice][aria-expanded=true]').count(),1);
    page=await catalog();
    const initial=await visit(page);
    log('return',initial);
    await shot(page,'first-tab');
    assert.ok(before===await read(page,historyKey)&&original===await read(page,draftKey));
    verify(initial.first.focused&&initial.first.visible,'first Tab must expose the first history item');
    verify(initial.first.overflow===0,'horizontal overflow');
    verify(initial.rows.length===5&&initial.rows.every(row=>row.hint),'each matching record must advertise its practice');
    verify(/清除全部\s*5\s*条(?:结果)?摘要/.test(initial.clear.join('')),'clear must label all five records');
    const trail=await tabTo(page,control(page));
    const trigger=await box(control(page));
    await page.keyboard.press('Enter');
    await wait(page);
    await page.locator('[data-action=candidate-remove-cancel], #history-container [role=status]').first().waitFor();
    const offered=await cancel(page).count();
    const pending=offered?await box(cancel(page)):null;
    log('request',{trail,trigger,pending,unchanged:before===await read(page,historyKey)});
    await shot(page,'confirm');
    verify(offered===1,'one explicit confirmation must precede any write');
    if(offered){
      assert.equal(await confirm(page).count(),1);
      verify(pending.focused&&pending.visible&&pending.overflow===0,'cancel must be visible and focused');
      assert.ok(before===await read(page,historyKey)&&original===await read(page,draftKey));
      assert.ok(pending.focused);
      await page.keyboard.press('Enter');
      await cancel(page).waitFor({state:'detached'});
      await wait(page);
      const restored=await box(control(page));
      const unchanged=before===await read(page,historyKey)&&before===await read(observer,historyKey);
      log('cancel',{restored,unchanged,draftUnchanged:original===await read(page,draftKey)});
      await shot(page,'cancel');
      assert.ok(unchanged&&original===await read(page,draftKey));
      assert.equal(await reader.locator('[data-history-practice][aria-expanded=true]').count(),1);
      verify(restored.focused&&restored.visible,'cancel must restore focus to a visible trigger');
      assert.ok(restored.focused);
      await page.keyboard.press('Enter');
      await cancel(page).waitFor();
      assert.ok(await focus(cancel(page)));
      const toConfirm=await tabTo(page,confirm(page));
      const selected=await box(confirm(page));
      log('confirm',{toConfirm,selected});
      verify(selected.visible&&selected.overflow===0,'confirmation button must fit');
      assert.ok(before===await read(page,historyKey));
      await page.keyboard.press('Enter');
    }
    await action(page,'candidate-history').first().waitFor({state:'detached'});
    await receipt(page).filter({hasText:'已清除'}).waitFor();
    const message=await receipt(page).allInnerTexts();
    await wait(page);
    const signal=await box(receipt(page));
    log('receipt',{signal});
    verify(signal.visible&&signal.focused&&!signal.overflow,'receipt off screen');
    await shot(page,'receipt');
    verify(message.join('').includes('已清除本机历史中的全部')&&message.join('').includes('续答进度'),'receipt must distinguish summaries and drafts');
    await reader.getByText('这条摘要已在其他页面清除',{exact:true}).waitFor();
    assert.equal(await reader.locator('button,summary').count(),0);
    for(const tab of [observer,page]){
      assert.equal(await read(tab,historyKey),null);
      assert.ok(original===await read(tab,draftKey));
    }
    log('cleared',{message,summaryCount:0,sameDraftInBothPages:true,otherReaderClosed:true});
    await observer.close();
    await page.close();
    page=await catalog();
    await open(page,'communication-style');
    await action(page,'resume-test').waitFor();
    log('resume',{label:await page.locator('.mq-resume-count').innerText()});
    await shot(page,'resume');
    await key(page,'resume-test');
    assert.equal(await page.locator('[data-quiz-current]').innerText(),'2');
    await key(page,'go-back');
    assert.equal(await page.locator('[data-option-index="0"]').getAttribute('aria-pressed'),'true');
    await action(page,'candidate-draft').uncheck();
    await page.locator('[data-candidate-draft-status]').filter({hasText:'已清除本机草稿'}).waitFor();
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    log('draft-cleared',{restoredFirstAnswer:true});
    // Synthetic fixtures start only after all real UI writes and clears are complete.
    const old=structuredClone(records.at(-1));
    old.version.report='spirit-animal-p02-r02-report-v1';
    for(const [name,rows] of [['old',[records[0],old]],['partial',[records[0],{testId:'incomplete-legacy'}]]]){
      const raw=JSON.stringify(rows);
      await page.evaluate(([key,raw])=>localStorage.setItem(key,raw),[historyKey,raw]);
      await page.close();
      page=await catalog();
      const fixture=await visit(page);
      log(name,fixture);
      await shot(page,name);
      if(name==='partial'){
        verify(fixture.rows.length===1&&!fixture.rows[0].hint,'no practice claim on partially unreadable list');
        verify(!fixture.clear.length&&!await confirm(page).count(),'no batch clear for partial list');
        verify(fixture.notice.join('').includes('无法识别'),'missing unreadable-row notice');
        verify(!fixture.privacy.includes('可随时清除'),'unconditional privacy claim');
      } else {
        verify(fixture.rows.length===2&&fixture.rows[0].hint&&!fixture.rows[1].hint,'old row must not advertise a current practice');
        await action(page,'candidate-history').last().press('Enter');
        const details=page.locator('.mq-history-reader');
        await details.locator('.mq-versions summary').press('Enter');
        const text=await details.innerText();
        assert.ok(Object.values(old.version).every(v=>text.includes(v)));
        assert.equal(await details.locator('[data-history-practice]').count(),0);
      }
      assert.ok(raw===await read(page,historyKey));
    }
  } catch(e) {
    failures.push(e.message);
    console.error(scale,e);
    if(page&&!page.isClosed()) await shot(page,'failure').catch(()=>{});
  } finally {
    await ctx.close();
    log('summary',{errors,failures});
    if(errors.length||failures.length)process.exitCode=1;
  }
}
try {
  print({event:'start',version:browser.version(),node:process.version,playwright:req('playwright/package.json').version,
    manifest:sha(await readFile(resolve(artifact,'artifact-manifest.json'))),viewport:[320,568],origin:site.origin});
  for(const scale of [100,200]) await check(scale);
} finally {
  await browser.close();
  await site.close();
}
