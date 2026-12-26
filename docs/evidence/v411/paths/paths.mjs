import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile, mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';

const [directory,out,engine,probe] = process.argv.slice(2);
const playwright = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const inspector = await import(pathToFileURL(resolve('scripts/serve-content-inspector.mjs')));
const site = await inspector.startContentInspector({profile:'v32',directory});
const browser = await playwright[engine].launch({executablePath:engine==='webkit' ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE});
const log = entry => console.log(JSON.stringify(entry));
const sha = data => createHash('sha256').update(data).digest('hex');
const viewport = {width:320,height:568};
const target = 'questions.1.options.1.scores.r2';
const field = (p,k) => p.locator('[data-path="'+k+'"]');
const active = p => p.evaluate(() => {
  const n = document.activeElement;
  return n.id || n.dataset.path || n.getAttribute('aria-label') ||
    (n.tagName==='BODY' ? 'BODY' : n.tagName+' '+n.innerText.trim());
});
const status = p => p.evaluate(()=>{
  const s=document.querySelector('#save-progress');
  const {top,bottom}=s.getBoundingClientRect();
  return {saveVisible:top>=0 && bottom<=innerHeight,top:Math.round(top),dirty:document.querySelector('#status').textContent};
});
async function sample({questions,choices,results},key) {
  const p = await browser.newPage({viewport,locale:'zh-CN',hasTouch:true,reducedMotion:'reduce'});
  const errors = [],downloads = [];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('download',d=>downloads.push(d));
  p.setDefaultTimeout(8000);
  const idle = () => p.locator('#editor:not([inert])').waitFor();
  const press = k => p.keyboard.press(k);
  const prefix = questions+'q-'+choices+'o-'+results+'r';
  const capture = label=>p.screenshot({path:join(out,engine+'-'+prefix+'-'+label+'.png')});
  await p.goto(site.url);
  const response=p.waitForResponse(site.origin+'/content-workbench/editor.js');
  await p.click('#open-workbench');
  assert.deepEqual(await (await response).body(),await readFile('scripts/content-workbench/editor.js'));
  await p.locator('main.desk').waitFor();
  await p.fill('#new-id','shop-note');
  await p.click('#blank');
  await field(p,'name').fill('散场前的书店');
  await p.click('#results');
  await field(p,'results.r1.name').fill('摆书架');
  await p.click('[data-r=r2]');
  await field(p,'results.r2.name').fill('留便签');
  for(let i=2;i<results;i++)await p.click('#add-result');
  await p.click('#questions');
  for(let i=0;i<questions;i++){
    await p.click('#add-question');
    if(i<2) await field(p,'questions.'+i+'.question').fill(i?'要打烊了，想给谁留句话？':'看到书被摊开，你会怎么做？');
  }
  if(questions!==2)await p.click('[data-q="1"]');
  for(let i=2;i<choices;i++)await p.click('#add-option');
  await field(p,'questions.1.options.1.text').fill('给明天的读者写一张便签');
  await field(p,target).fill('10');
  await p.click('#basics');
  await p.locator('#save-progress').press('Enter');
  await idle();
  assert.equal(await active(p),'feedback');
  assert.equal(await p.locator('#feedback button').count(),1);
  await press('Tab');
  assert.match(await active(p),/^BUTTON 第 2 题 · 选项 2 · 留便签/);
  await press('Enter');
  assert.equal(await active(p),target);
  assert.equal(await field(p,target).inputValue(),'10');
  await press('Control+a');
  await press('2');
  assert.equal(await field(p,target).inputValue(),'2');
  assert.equal(await p.locator('[aria-invalid=true]').count(),0);
  const start=await status(p);
  if(probe==='other'){
    const keys=[];
    for (const command of ['Home','Control+Home','PageUp','PageUp','PageUp']){
      const before=await status(p);
      await press(command);
      await p.waitForTimeout(500);
      const after=await status(p);
      const value=await field(p,target).inputValue();
      keys.push({command,before:before.top,after:after.top,visible:after.saveVisible,value,focus:await active(p),downloads:downloads.length});
      if(value!=='2' || after.saveVisible || await active(p)!==target)break;
    }
    log({sample:prefix,keys,errors});
    await p.close();
    return;
  }
  if(key==='Tab')await capture('corrected');
  await press('Enter');
  await p.waitForTimeout(400);
  await idle();
  const enter={active:await active(p),downloads:downloads.length,...await status(p)};
  assert.equal(enter.active,target);
  assert.equal(enter.downloads,0);
  assert.equal(await field(p,target).inputValue(),'2');
  const path=[];
  for(let i=0;i<160;i++){
    await press(key);
    path.push(await active(p));
    if(path.at(-1)==='save-progress')break;
  }
  log({sample:prefix,key,start,enter,count:path.length,path});
  assert.equal(path.at(-1),'save-progress');
  assert.equal(downloads.length,0);
  if(key==='Tab') await capture('returned');
  const [download]=await Promise.all([p.waitForEvent('download'),press('Enter')]);
  await idle();
  const data=await readFile(await download.path());
  const draft=JSON.parse(data).draft;
  assert.equal(draft.questions[1].options[1].scores.r2,2);
  assert.equal(draft.questions.length,questions);
  assert.equal(draft.questions[1].options.length,choices);
  assert.equal(Object.keys(draft.results).length,results);
  assert.equal(downloads.length,1);
  assert.deepEqual(errors,[]);
  if(questions===2)assert.equal(sha(data),'34da0cb6d9ee3b209f60e82295e328e43e0a922799fb8302f39238cc339e8ef1');
  log({sample:prefix,key,count:path.length,downloads:downloads.length,name:download.suggestedFilename(),sha256:sha(data),errors});
  await p.close();
}
try {
  await mkdir(out,{recursive:true});
  log({source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),engine,version:browser.version(),viewport,
    v32:sha(await readFile(join(directory,'internal-manifest.json'))),editor:sha(await readFile('scripts/content-workbench/editor.js'))});
  for(const sampleType of [{questions:2,choices:2,results:2},{questions:12,choices:4,results:4}]){
    for(const key of (probe==='other'?['probe']:['Tab','Shift+Tab']))await sample(sampleType,key);
  }
  log({result:'pass'});
} finally {
  await browser.close();
  await site.close();
}
