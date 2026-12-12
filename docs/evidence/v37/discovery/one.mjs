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

try {
  print({event:'start',manifest:sha(await readFile(resolve(artifact,'artifact-manifest.json'))),version:browser.version()});
  for(const scale of [100,200]) {
    const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
    page.setDefaultTimeout(7000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    try {
      await page.goto(site.url);
      await action(page,'open-intro').first().waitFor();
      await page.evaluate(scale=>document.documentElement.style.fontSize=scale+'%',scale);
      for(const id of ['spirit-animal','meeting-role']) await saveViaUI(page,id);
      const before=await read(page,historyKey);
      const rows=JSON.parse(before);
      assert.equal(rows.length,2);
      assert.equal(rows[0].winners.length,5);
      await page.reload();
      await action(page,'candidate-history').first().waitFor();
      await page.evaluate(scale=>document.documentElement.style.fontSize=scale+'%',scale);
      await page.locator('a[href="#history-section"]').press('Enter');
      await page.waitForURL(site.url+'#history-section');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await wait(page);
      const remove=action(page,'candidate-remove-one').first();
      const trigger=await box(remove);
      assert.ok(trigger.focused);
      await page.keyboard.press('Enter');
      await cancel(page).waitFor();
      await wait(page);
      const question=await box(page.locator('#mq-remove-question'));
      const impact=await box(page.locator('#mq-remove-effect'));
      const pending=await box(cancel(page));
      const yes=await box(confirm(page));
      await page.screenshot({path:resolve(out,scale+'-single.png'),animations:'disabled'});
      await page.keyboard.press('Escape');
      await cancel(page).waitFor({state:'detached'});
      await wait(page);
      const restored=await box(remove);
      const kept=before===await read(page,historyKey);
      print({scale,trigger,question,impact,pending,yes,restored,kept,errors});
      assert.ok(kept&&pending.visible&&pending.focused&&restored.focused&&restored.visible&&!errors.length);
    } catch(e) { process.exitCode=1; console.error(e); }
    finally { await page.close(); }
  }
} finally {
  await browser.close();
  await site.close();
}
