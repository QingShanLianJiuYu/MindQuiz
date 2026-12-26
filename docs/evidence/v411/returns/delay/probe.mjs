import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile, mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';

const [directory,out,engine,filter] = process.argv.slice(2);
const playwright = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const inspector = await import(pathToFileURL(resolve('scripts/serve-content-inspector.mjs')));
const site = await inspector.startContentInspector({profile:'v32',directory});
const browser = await playwright[engine].launch({executablePath:engine==='webkit' ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE});
const log = entry => console.log(JSON.stringify(entry));
const sha = data => createHash('sha256').update(data).digest('hex');
const target = 'questions.1.options.1.scores.r2';
const field = (p,k) => p.locator('[data-path="'+k+'"]');
const active = p => p.evaluate(() => {
  const n = document.activeElement;
  return n.id || n.dataset.path || n.getAttribute('aria-label') ||
    (n.tagName==='BODY' ? 'BODY' : n.tagName+' '+n.innerText.trim());
});

const rect = el=>el.evaluate(node=>{
  const r=node.getBoundingClientRect(), range=document.createRange();
  range.selectNodeContents(node);
  const lines=new Set(Array.from(range.getClientRects(),b=>Math.round(b.top))).size;
  const hit=node.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
  return {box:[r.x,r.y,r.width,r.height].map(Math.round),lines,hit,
    fits:r.left>=-1 && r.top>=-1 && r.bottom<=innerHeight+1 && r.right<=innerWidth+1,
    overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth)};
});
const guard = p=>p.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
async function sample({name,width,height,mode,count,font=100}){
  const keyboard=mode==='keyboard', viewport={width,height};
  const questions=count, choices=count===2?2:4, results=choices;
  const prefix=engine+'-'+name;
  const p = await browser.newPage({viewport,locale:'zh-CN',hasTouch:width<1000,reducedMotion:'reduce'});
  const errors=[], downloads=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('download',d=>downloads.push(d));
  p.setDefaultTimeout(13000);
  const idle=()=>p.locator('#editor:not([inert])').waitFor();
  const press=k=>p.keyboard.press(k);
  const capture=async label=>{
    await p.evaluate(()=>document.fonts.ready);
    await p.screenshot({path:join(out,prefix+'-'+label+'.png')});
  };
  const hold=async()=>{
    await p.keyboard.down('Enter');
    await idle();
    await p.waitForTimeout(360);
    for(let i=0;i<4;i++){
      await p.keyboard.down('Enter');
      await p.waitForTimeout(65);
    }
    await p.keyboard.up('Enter');
    await idle();
  };
  try {
  await p.goto(site.url);
  const files=['editor.js','editor.css','contract.js'];
  const responses=files.map(f=>p.waitForResponse(site.origin+'/content-workbench/'+f));
  await p.click('#open-workbench');
  for (const [i,r] of (await Promise.all(responses)).entries()){
    assert.deepEqual(await r.body(),await readFile('scripts/content-workbench/'+files[i]));
  }
  await p.locator('main.desk').waitFor();
  if(font!==100)await p.evaluate(x=>document.documentElement.style.fontSize=x+'%',font);
  await p.evaluate(()=>{
    window.keyLog=[];
    window.addEventListener('keydown',e=>{
      if(e.key==='Enter') window.keyLog.push([e.target.id || e.target.dataset.path || e.target.tagName,e.repeat,e.defaultPrevented]);
    });
  });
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
  const back=p.locator('#return-progress'),save=p.locator('#save-progress');
  const weight=field(p,target), confirm=p.locator('#confirm-download'), notice=p.locator('#feedback button');
  assert.equal(await back.count(),0);
  if(keyboard)await save.press('Enter');
  else await save.tap();
  await idle();
  assert.equal(await active(p),'feedback');
  assert.equal(await notice.count(),1);
  assert.match(await notice.innerText(),/^第 2 题 · 选项 2 · 留便签/);
  if(keyboard){
    await press('Tab');
    assert.match(await active(p),/^BUTTON 第 2 题 · 选项 2 · 留便签/);
    await press('Enter');
  }else await notice.tap();
  assert.equal(await active(p),target);
  assert.equal(await weight.inputValue(),'10');
  assert.equal(await back.count(),1);
  assert.equal(await back.innerText(),'返回「另存未完成稿」');
  const initial=await rect(back);
  if(font>100 || width>1000)await capture('invalid');
  if(keyboard){
    await press('Control+a');
    await press('2');
  }else{
    await weight.tap();
    await weight.fill('2');
  }
  assert.equal(await weight.inputValue(),'2');
  assert.equal(await p.locator('[aria-invalid=true]').count(),0);
  await p.waitForTimeout(1500);
  const corrected=await rect(back),fieldRect=await rect(weight);
  await capture('corrected');
  assert.equal(downloads.length,0);
  if(keyboard){
    await press('Enter');
    assert.equal(await active(p),target);
    assert.equal(downloads.length,0);
    await press('Tab');
    assert.equal(await active(p),'return-progress');
    await capture('tab');
  }
  const ready=await rect(back);
  log({name,viewport,mode,count,font,initial,corrected,fieldRect,ready});
  if(keyboard)await hold();
  else await back.tap();
  await idle();
  await p.waitForTimeout(180);
  const after=await rect(save),focus=await active(p);
  const firstKeys=await p.evaluate(()=>window.keyLog.splice(0));
  log({name,focus,after,firstKeys,unintendedDownloads:downloads.length});
  await capture('returned');
  assert.equal(focus,'save-progress');
  assert.ok(after.hit && after.fits && !after.overflow);
  assert.equal(await back.count(),0);
  assert.equal(downloads.length,0);
  assert.equal(await confirm.isVisible(),false);
  assert.ok(await guard(p));
  assert.match(await p.locator('#status').innerText(),/有未保存修改/);
  if(keyboard)assert.deepEqual(firstKeys.slice(-5),[['return-progress',false,false],...Array(4).fill(['save-progress',true,true])]);
  const [download]=await Promise.all([p.waitForEvent('download'),keyboard?hold():save.tap()]);
  await idle();
  await p.waitForTimeout(250);
  const bytes=await readFile(await download.path()),draft=JSON.parse(bytes).draft;
  const finalKeys=await p.evaluate(()=>window.keyLog);
  assert.equal(draft.questions[1].options[1].scores.r2,2);
  assert.equal(draft.questions.length,questions);
  assert.equal(draft.questions[1].options.length,choices);
  assert.equal(Object.keys(draft.results).length,results);
  assert.equal(downloads.length,1);
  assert.equal(sha(bytes),count===2?'34da0cb6d9ee3b209f60e82295e328e43e0a922799fb8302f39238cc339e8ef1':'19251bcb4d52752d9daccdf2b2b3e40a8bbe706e630f78800c7b940fb5e7fec7');
  assert.ok(await guard(p));
  assert.ok(await confirm.isVisible());
  assert.match(await p.locator('#status').innerText(),/已请求导出/);
  if(keyboard)await confirm.press('Enter');
  else await confirm.tap();
  assert.equal(await guard(p),false);
  assert.deepEqual(errors,[]);
  log({name,finalKeys,downloads:downloads.length,file:download.suggestedFilename(),bytes:bytes.length,sha256:sha(bytes),errors});
  } catch(error) {
    await capture('failure').catch(()=>{});
    log({name,failure:error.message,focus:await active(p),downloads:downloads.length,errors});
    throw error;
  } finally {
    await p.close();
  }
}
const tests=[
  {name:'large-text',width:320,height:568,font:200,count:12,mode:'keyboard'},
  {name:'small-touch',width:360,height:800,count:2,mode:'tap'},
  {name:'long-touch',width:360,height:800,count:12,mode:'tap'},
  {name:'small-key',width:320,height:568,count:2,mode:'keyboard'},
  {name:'long-key',width:320,height:568,count:12,mode:'keyboard'},
  {name:'desktop',width:1366,height:768,count:12,mode:'keyboard'},
];
try{
  await mkdir(out,{recursive:true});
  log({source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),engine,version:browser.version(),
    v32:sha(await readFile(join(directory,'internal-manifest.json'))),editor:sha(await readFile('scripts/content-workbench/editor.js')),
    css:sha(await readFile('scripts/content-workbench/editor.css'))});
  const selected=tests.filter(t=>!filter||new RegExp(filter).test(t.name));
  assert.ok(selected.length);
  let failures=0;
  for(const test of selected){
    try{await sample(test);}
    catch(error){failures++;console.error(test.name,error);}
  }
  log({total:selected.length,failed:failures});
  if(failures)process.exitCode=1;
} finally {
  await browser.close();
  await site.close();
}
