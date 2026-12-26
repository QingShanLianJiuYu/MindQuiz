import assert from 'node:assert/strict';
import {readFile, mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join, resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const [directory, out, browserName, mode] = process.argv.slice(2);
const playwright=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const site=await (await import(pathToFileURL(resolve('scripts/serve-content-inspector.mjs')))).startContentInspector({profile:'v32',directory});
const browser=await playwright[browserName].launch({executablePath:browserName==='webkit'?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE});
const sha=blob=>createHash('sha256').update(blob).digest('hex');
const keyboard=mode==='keyboard';
assert.ok(keyboard || mode==='tap');
const viewport=keyboard?{width:320,height:568}:{width:390,height:844};
const active=el=>el.evaluate(node=>node===document.activeElement);
const fit=async(el)=>el.evaluate(node=>{
 const {top,left,right,bottom}=node.getBoundingClientRect();
 const visible=top>=0 && left>=0 && right<=innerWidth && bottom<=innerHeight;
 return visible && node.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2))
    && document.documentElement.scrollWidth<=innerWidth;
});
const log=result=>console.log(JSON.stringify(result));
const dialogs=[],errors=[];
const answerDialog=async d=>{dialogs.push(d.message());await d.dismiss()};
async function open(){
 const p=await browser.newPage({viewport,locale:'zh-CN',hasTouch:true,reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('dialog',answerDialog);
 p.setDefaultTimeout(9000);
 await p.goto(site.url);
 const files=['editor.js','contract.js'];
 const responses=files.map(f=>p.waitForResponse(site.origin+'/content-workbench/'+f));
 await p.click('#open-workbench');
 for (const [i,resp] of (await Promise.all(responses)).entries()){
  assert.deepEqual(await resp.body(),await readFile('scripts/content-workbench/'+files[i]));
 }
 await p.locator('main.desk').waitFor();
 return p;
}
const idle=p=>p.locator('#editor:not([inert])').waitFor();
const field=(p,k)=>p.locator('[data-path="'+k+'"]');
const upload=async (p,f)=>{await p.locator('#import-file').setInputFiles(f);await idle(p)};
const guard=p=>p.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
const shot=async(p,label)=>{
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images).filter(el=>el.getClientRects().length).map(el=>el.decode()))});
 await p.screenshot({path:join(out,browserName+'-'+label+'.png')});
};
try{
 await mkdir(out,{recursive:true});
 log({source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browserName,mode,contract:sha(await readFile('scripts/content-workbench/contract.js')),version:browser.version(),viewport,v32:sha(await readFile(join(directory,'internal-manifest.json'))),editor:sha(await readFile('scripts/content-workbench/editor.js'))});
 const page=await open();
 await page.fill('#new-id','shop-note');
 await page.click('#blank');
 await field(page,'name').fill('散场前的书店');
 await page.click('#results');
 await field(page,'results.r1.name').fill('摆书架');
 await page.click('[data-r=r2]');
 await field(page,'results.r2.name').fill('留便签');
 await page.click('#questions');
 for(let i=0;i<2;i++){
  await page.click('#add-question');
  await field(page,'questions.'+i+'.question').fill(i?'要打烊了，想给谁留句话？':'看到书被摊开，你会怎么做？');
 }
 const target='questions.1.options.1.scores.r2';
 await field(page,'questions.1.options.1.text').fill('给明天的读者写一张便签');
 await field(page,target).fill('10');
 await page.click('#basics');
 const save=page.locator('#save-progress');
 let downloads=0;
 page.on('download',()=>downloads++);
 if(keyboard) await save.press('Enter');
 else await save.tap();
 await idle(page);
 const actions=page.locator('#feedback button');
 const feedback=page.locator('#feedback');
 const invalid=await feedback.innerText();
 log({step:'save-progress-invalid',invalid,links:await actions.allTextContents(),fieldVisible:await field(page,target).isVisible(),active:await page.evaluate(()=>document.activeElement.id),stillGuarded:await guard(page)});
 assert.match(invalid,/1 处填写错误.*未能另存进度.*空白项/);
 assert.doesNotMatch(invalid,/questions\.|结构错误|摆书架/);
 assert.equal(await actions.count(),1);
 assert.match(await actions.innerText(),/^第 2 题 · 选项 2 · 留便签 · 权重须为 1 至 9/);
 assert.ok(await active(feedback) && await actions.isEnabled() && await guard(page));
 assert.equal(await field(page,target).isVisible(),false);
 if(keyboard){
  await page.keyboard.press('Tab');
  log({step:'tab',focused:await page.evaluate(()=>[document.activeElement.id,document.activeElement.tagName]),onAction:await active(actions)});
  assert.ok(await active(actions));
 }
 await shot(page,'invalid');
 assert.ok(await fit(actions));
 if(keyboard) await page.keyboard.press('Enter');
 else await actions.tap();
 const weight=field(page,target);
 const bad=page.locator('#fields [aria-invalid=true]');
 await weight.waitFor();
 assert.ok(await active(weight));
 assert.ok(await fit(weight));
 assert.deepEqual(await bad.evaluateAll(nodes=>nodes.map(n=>n.dataset.path)),[target]);
 assert.equal(await weight.inputValue(),'10');
 assert.equal(await page.locator('[data-q="1"]').getAttribute('aria-pressed'),'true');
 await shot(page,'focus');
 assert.equal(downloads,0);
 if(keyboard){
  await page.keyboard.press('Control+a');
  await page.keyboard.press('2');
 } else await weight.fill('2');
 assert.equal(await weight.inputValue(),'2');
 assert.equal(await bad.count(),0);
 assert.equal(await feedback.innerText(),'');
 let backTabs=0;
 if(keyboard){
  while(!await active(save) && backTabs<45){
   await page.keyboard.press('Shift+Tab');
   backTabs++;
  }
  assert.ok(await active(save));
 }
 log({step:'focus-and-repair',focused:target,invalidBefore:['r2'],invalidAfter:0,backTabs,downloads});
 const [download]=await Promise.all([page.waitForEvent('download'),keyboard?page.keyboard.press('Enter'):save.tap()]);
 await idle(page);
 assert.equal(downloads,1);
 const path=join(out,download.suggestedFilename());
 await download.saveAs(path);
 const data=await readFile(path);
 assert.equal(JSON.parse(data).draft.questions[1].options[1].scores.r2,2);
 assert.equal(download.suggestedFilename(),'shop-note-v1-9532905aba.progress.json');
 assert.equal(sha(data),'34da0cb6d9ee3b209f60e82295e328e43e0a922799fb8302f39238cc339e8ef1');
 assert.match(await page.locator('#status').innerText(),/已请求导出.*9532905aba/);
 assert.ok(await guard(page));
 if(keyboard) await page.locator('#confirm-download').press('Enter');
 else await page.locator('#confirm-download').tap();
 assert.equal(await guard(page),false);
 log({step:'after-repair',name:download.suggestedFilename(),bytes:data.length,digest:sha(data)});
 await page.close();
 const fresh=await open();
 const numbered=download.suggestedFilename().replace(/\.json$/,' (1).json');
 await upload(fresh,{name:numbered,mimeType:'application/json',buffer:data});
 log({step:'renamed-copy',name:numbered,feedback:await fresh.locator('#feedback').innerText(),draftVisible:await fresh.locator('#draft').isVisible()});
 const guidance=await fresh.locator('#feedback').innerText();
 assert.match(guidance,/未完成稿.*改回 \.progress\.json.*单独导入/);
 assert.doesNotMatch(guidance,/超过限制/);
 assert.ok(await active(fresh.locator('#feedback')));
 assert.equal(await fresh.locator('#draft').isVisible(),false);
 await shot(fresh,'renamed');
 await upload(fresh,{name:'renamed.json',mimeType:'application/json',buffer:data});
 assert.equal(await fresh.locator('#feedback').innerText(),guidance);
 await upload(fresh,path);
 assert.match(await fresh.locator('#feedback').innerText(),/已恢复未完成稿/);
 assert.match(await fresh.locator('#status').innerText(),/文件已核对.*9532905aba/);
 assert.equal(await guard(fresh),false);
 assert.equal(await field(fresh,'name').inputValue(),'散场前的书店');
 await fresh.click('#questions');
 await fresh.click('[data-q="1"]');
 assert.equal(await field(fresh,target).inputValue(),'2');
 assert.equal(await field(fresh,'questions.1.options.1.text').inputValue(),'给明天的读者写一张便签');
 await field(fresh,'questions.1.options.1.text').fill('新加的文字');
 await fresh.click('#revise');
 await idle(fresh);
 assert.equal(await field(fresh,'questions.1.options.1.text').inputValue(),'新加的文字');
 log({step:'restore-cancel',dialogs,guarded:await guard(fresh),errors});
 assert.deepEqual(errors,[]);
 assert.equal(dialogs.length,1);
 assert.ok(await guard(fresh));
 log({step:'verified',result:'pass'});
} finally {
 await browser.close();
 await site.close();
}
