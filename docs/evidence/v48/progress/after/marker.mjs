import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const [dir,out,engine='chromium']=process.argv.slice(2);
mkdirSync(out,{recursive:true});
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const sha=data=>createHash('sha256').update(data).digest('hex');
const log=row=>console.log(JSON.stringify(row));
const load=file=>import(pathToFileURL(resolve(file)));
const {startContentInspector}=await load('scripts/serve-content-inspector.mjs');
const {parseProgress}=await load('scripts/content-workbench/contract.js');
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const site=await startContentInspector({profile:'v32',directory:resolve(dir)});
let browser;
try {
  browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
  log({source:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain'),engine,version:browser.version(),
    v32:sha(readFileSync(join(dir,'internal-manifest.json'))),editor:sha(readFileSync('scripts/content-workbench/editor.js'))});
  const context=await browser.newContext({viewport:{width:320,height:568},locale:'zh-CN',reducedMotion:'reduce',acceptDownloads:true});
  const prompts=[],errors=[], layout=[];
  await context.route('**/*',route=>new URL(route.request().url()).origin===site.origin?route.continue():route.abort());
  const p=await context.newPage();
  p.setDefaultTimeout(15000);
  let accept=false;
  p.on('dialog',d=>{prompts.push(d.message());return accept ? d.accept() : d.dismiss()});
  p.on('pageerror',e=>errors.push(e.message));
  const ctl=id=>p.locator('#'+id);
  const field=name=>p.locator('[data-path="'+name+'"]');
  const act=id=>ctl(id).press('Enter');
  const idle=()=>p.waitForFunction(()=>!document.getElementById('editor').inert);
  const summary=()=>field('summary').inputValue();
  const history=()=>p.locator('#history option').allInnerTexts();
  const read=async (id,marker)=>{
    await ctl('status').evaluate(node=>node.scrollIntoView({block:'center'}));
    await p.evaluate(()=>document.fonts.ready);
    const data=await ctl('status').evaluate((node,marker)=>{
      const r=document.createRange(), txt=node.firstChild;
      const offset=txt.textContent.indexOf(marker);
      if (offset<0) return {visible:false,status:node.innerText};
      r.setStart(txt,offset); r.setEnd(txt,offset+marker.length);
      const lines=Array.from(r.getClientRects(),({left,top,right,bottom})=>[left,top,right,bottom].map(Math.round));
      return {status:node.innerText,rootFont:getComputedStyle(document.documentElement).fontSize,lines,
        visible:lines.length>0 && lines.every(([a,b,c,d])=>a>=0 && b>=0 && c<=innerWidth && d<=innerHeight && node.contains(document.elementFromPoint((a+c)/2,(b+d)/2))),
        viewport:[innerWidth,innerHeight],scroll:document.documentElement.scrollWidth,statusBox:[node.clientWidth,node.scrollWidth]};
    },marker);
    log({step:id,...data});
    await p.screenshot({path:join(out,engine+'-320-'+id+'.png'),animations:'disabled'});
    layout.push(data);
  };
  const save=async()=>{
    const [file]=await Promise.all([p.waitForEvent('download'),act('save-progress')]);await idle();
    const name=file.suggestedFilename();
    const buffer=readFileSync(await file.path());
    const body=await parseProgress(buffer.toString());
    const key=JSON.parse(buffer).sha256.slice(0,10);
    assert.equal(name,'lantern-route-v2-'+key+'.progress.json');
    log({file:name,key,sha256:sha(buffer),summary:body.summary});
    return {file:{name,mimeType:'application/json',buffer},key};
  };
  const upload=async(step,file,ok,marker,other,edits,expect)=>{
    prompts.length=0;accept=ok;
    await ctl('import-file').setInputFiles(file);await idle();
    const status=await ctl('status').innerText();
    log({step,accept:ok,confirm:prompts.slice(),summary:await summary(),status,history:await history()});
    assert.equal(prompts.length,other?1:0);
    if(other) {
      assert.ok(prompts[0].includes(marker) && prompts[0].includes(other));
      assert.equal(prompts[0].includes('尚未保存或核对'),edits);
    }
    assert.equal(await summary(),expect);
    assert.ok(status.includes(marker));
    assert.equal((await history()).length,1);
  };
  await p.goto(site.origin+'/content-workbench/');
  await p.evaluate(()=>{document.documentElement.style.fontSize='200%'});
  await ctl('source').selectOption('communication-style');
  await ctl('new-id').fill('lantern-route');
  await act('copy');
  await field('name').waitFor();
  await Promise.all([p.waitForEvent('download'),act('export')]);await idle();
  await act('confirm-download');await idle();
  await field('name').fill('');
  const old='甲稿 · 先从东门出发。',latest='乙稿 · 改从西门出发。';
  await field('summary').fill(old);
  const a=await save();
  await act('confirm-download');await idle();
  await field('summary').fill(latest);
  const b=await save();
  assert.notEqual(a.key,b.key);
  await read('requested',b.key);
  await act('confirm-download');await idle();
  await read('checked',b.key);
  const legacy={...a.file,name:'lantern-route-v2.progress.json'};
  await upload('same-different-name',{...b.file,name:a.file.name},false,b.key,null,false,latest);
  await upload('cancel-legacy',legacy,false,b.key,a.key,false,latest);
  await read('cancelled',b.key);
  await upload('accept-legacy',legacy,true,a.key,b.key,false,old);
  await read('accepted',a.key);
  const again=await save(); assert.deepEqual(again.file.buffer,a.file.buffer);
  await act('confirm-download');await idle();
  await field('summary').fill('丙稿 · 另提一条建议。');
  assert.ok(!(await ctl('status').innerText()).includes('进度标识'));
  await upload('accept-dirty',b.file,true,b.key,a.key,true,latest);
  const back=await save(); assert.deepEqual(back.file.buffer,b.file.buffer);
  log({errors,bytesEqual:true,checked:layout.length});
  assert.deepEqual(errors,[]);
  for(const row of layout){
    assert.equal(row.rootFont,'32px');
    assert.equal(row.scroll,320);
    assert.equal(row.visible,true);
    assert.equal(row.statusBox[0],row.statusBox[1]);
  }
} finally {await browser?.close();await site.close()}
