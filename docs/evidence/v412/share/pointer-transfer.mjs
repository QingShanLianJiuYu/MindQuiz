import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [artifact,output]=process.argv.slice(2);
assert.ok(artifact,'Provide a verified five-item build.');
const root=resolve(artifact);
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const requireBrowser=createRequire(process.env.QA_BROWSER_DIR?resolve(process.env.QA_BROWSER_DIR,'package.json'):import.meta.url);
const {chromium,webkit}=requireBrowser('playwright');
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium;
const executablePath=engine===webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const manifest=sha(await readFile(resolve(root,'artifact-manifest.json')));
const site=await startCandidateArtifact({root});
const specs=[
  ['fox','3421422313',['fox']],
  ['nine','3443422143',['wolf','eagle','bear','fox','owl','leopard','butterfly','turtle','snake']],
];
const issues=[];
let browser;
const modes=['mouse','touch'];
async function check(viewport,name,answers,winners) {
  const page=await browser.newPage({viewport,hasTouch:true,locale:'zh-CN',reducedMotion:'reduce',acceptDownloads:true});
  page.setDefaultTimeout(14000);
  const prefix=viewport.width+'-'+name;
  const shots=output&&resolve(output,engine.name());
  if(shots)await mkdir(shots,{recursive:true});
  const shot=async n=>{if(shots)await page.screenshot({path:resolve(shots,prefix+'-'+n+'.png'),animations:'disabled'});};
  const action=n=>page.locator('#modal-content [data-action="candidate-'+n+'"]');
  const toggle=action('share-toggle'),canvas=page.locator('.mq-share-preview canvas');
  const button=action('download');
  const key=k=>page.keyboard.press(k);
  const focus=async()=>page.evaluate(()=>document.activeElement.dataset.action||document.activeElement.tagName);
  const settled=async()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const downloads=[],errors=[];
  page.on('download',item=>downloads.push(item.suggestedFilename()));
  page.on('pageerror',err=>errors.push(err.message));
  try{
    await page.goto(site.origin+'/candidate/tests/spirit-animal/');
    await page.locator('[data-action="start-test"]').press('Enter');
    for(const digit of answers){await key(digit);await page.locator('[data-action="next-question"]').press('Enter');}
    await action('share').waitFor();
    assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(ns=>ns.map(n=>n.dataset.resultKey)),winners);
    await page.evaluate(()=>{
      document.documentElement.style.fontSize='200%';
      window.clicks=[];
      document.addEventListener('click',e=>{
        const target=e.target.closest('[data-action],label');
        window.clicks.push([target?.dataset?.action||target?.tagName||e.target.tagName,e.isTrusted,e.pointerType||'',target?.matches(':focus-visible'),e.detail]);
      },true);
    });
    const enter=async()=>{
      if(await toggle.count())await action('share-back').press('Enter');
      await action('share').press('Enter');
      await canvas.waitFor();
      assert.equal(await toggle.isChecked(),false);
      await key('Tab');
      assert.equal(await focus(),'candidate-share-toggle');
      await settled();
    };
    const readPoint=async({x,y})=>page.evaluate(({x,y})=>{
      const panel=document.querySelector('#modal-content');
      const target=document.elementFromPoint(x,y);
      const action=target?.closest('[data-action],label');
      const button=panel.querySelector('[data-action=candidate-download]').getBoundingClientRect();
      const toggle=panel.querySelector('[data-action=candidate-share-toggle]');
      return {at:action?.dataset.action||action?.tagName||target?.tagName,
        checked:toggle.checked,scroll:panel.scrollTop,toggleY:Math.round(toggle.getBoundingClientRect().top),
        downloadY:Math.round(button.top),focus:document.activeElement.dataset.action||document.activeElement.tagName};
    },{x,y});
    const targets=['label','checkbox'];
    if(process.env.MQ_POINTER_HOLD==='1')targets.push('while-space-held');
    for(const mode of modes)for(const part of targets){
      await enter();
      const point=await toggle.evaluate((el,part)=>{
        const b=el.getBoundingClientRect();
        return {x:Math.floor(b.left+(part==='label'?88:b.width/2)),y:Math.floor(b.top+b.height/2)};
      },part);
      const tap=()=>mode==='mouse'?page.mouse.click(point.x,point.y):page.touchscreen.tap(point.x,point.y);
      const before=await readPoint(point);
      assert.equal(before.at,part==='label'?'LABEL':'candidate-share-toggle');
      if(part==='while-space-held')await page.keyboard.down('Space');
      await page.evaluate(()=>window.clicks=[]);
      await tap();
      const after=await readPoint(point);
      const unexpected=after.at==='candidate-download'?page.waitForEvent('download',{timeout:4000}).catch(()=>null):null;
      await tap();
      const actual=await unexpected;
      await settled();
      const accidental=actual?{filename:actual.suggestedFilename(),failure:await actual.failure(),size:(await readFile(await actual.path())).length}:null;
      const end=await readPoint(point);
      if(part==='while-space-held')await page.keyboard.up('Space');
      const clicks=await page.evaluate(()=>window.clicks);
      const row={prefix,mode,part,point,before,after,end,clicks,accidental};
      console.log(JSON.stringify(row));
      if(!after.checked||end.checked||after.at!==before.at||after.scroll!==before.scroll||end.scroll!==before.scroll||clicks.some(x=>x[0]==='candidate-download'||!x[1]))issues.push(row);
      if(mode==='touch'||part==='checkbox'||issues.includes(row))await shot(mode+'-'+part+'-twice');
    }
    await enter();
    await key('Space');
    await canvas.waitFor();
    const observation=async()=>page.evaluate(()=>{
      const panel=document.querySelector('#modal-content');
      const box=document.activeElement.getBoundingClientRect();
      return {focus:document.activeElement.dataset.action||document.activeElement.tagName,
        y:Math.round(box.top),scroll:panel.scrollTop,windowScroll:scrollY};
    });
    for(const move of ['share-toggle','share-back']){
      await key('Tab');
      assert.equal(await focus(),'candidate-download');
      await canvas.evaluate(c=>{
        c.toBlob=(cb,type)=>{
          delete c.toBlob;
          c.toBlob(b=>window.releaseBlob=()=>{delete window.releaseBlob;cb(b);},type);
        };
      });
      await key('Enter');
      await page.waitForFunction(()=>!!window.releaseBlob);
      assert.equal(await button.isDisabled(),true);
      const pending=await observation();
      await key('Shift+Tab');
      if(move==='share-back')await key('Shift+Tab');
      await settled();
      const before=await observation();
      await shot(move+'-waiting');
      const [download]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>window.releaseBlob())]);
      await page.locator('[data-candidate-download-feedback] [role=status]').filter({hasText:'已交给浏览器'}).waitFor();
      assert.equal(await download.failure(),null);
      await settled();
      const after=await observation();
      const row={prefix,move,pending,before,after};
      console.log(JSON.stringify(row));
      if(before.focus!=='candidate-'+move||JSON.stringify(before)!==JSON.stringify(after))issues.push(row);
      await shot(move+'-complete');
    }
    console.log(JSON.stringify({prefix,downloads,errors}));
    if(downloads.length!==2||errors.length)issues.push({prefix,downloads,errors});
  }finally{await page.close();}
}
try{
  browser=await engine.launch({executablePath});
  console.log(JSON.stringify({engine:engine.name(),version:browser.version(),manifest}));
  for(const viewport of [{width:568,height:320},{width:320,height:568}])for(const row of specs)await check(viewport,...row);
  console.log(JSON.stringify({issueCount:issues.length}));
  if(issues.length) process.exitCode=1;
}finally{await browser?.close();await site.close();}
