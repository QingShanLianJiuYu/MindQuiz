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

async function check(viewport, name, answers, winners) {
  const page=await browser.newPage({viewport,locale:'zh-CN',reducedMotion:'reduce',acceptDownloads:true});
  const prefix=viewport.width+'-'+name;
  const shots=output&&resolve(output,engine.name());
  if(shots)await mkdir(shots,{recursive:true});
  page.setDefaultTimeout(16000);
  const errors=[], downloads=[];
  page.on('download',item=>downloads.push(item.suggestedFilename()));
  page.on('pageerror',e=>errors.push(e.message));
  const action=n=>page.locator('#modal-content [data-action="'+n+'"]');
  const keys=k=>page.keyboard.press(k);
  const focus=async n=>assert.ok(await action(n).evaluate(el=>el===document.activeElement),n);
  const preview=async included=>{
    const kind=included?(winners.length>1?'tie':'role'):'invite';
    await page.locator('.mq-share-preview canvas[data-card-variant="'+kind+'"]').waitFor();
    assert.equal(await action('candidate-share-toggle').isChecked(),included);
    const scope=page.locator('#mq-share-scope');
    assert.equal(await scope.count(),included?1:0);
    if(included){
      assert.equal((await scope.innerText()).replace(/\s+/g, ' '),winners.length===1?'将加入「狐狸」。':'将加入全部 9 个并列角色 狼、鹰、熊、狐狸、猫头鹰、豹、蝴蝶、龟、蛇');
      for(const n of ['candidate-download','candidate-share-toggle'])assert.equal(await action(n).getAttribute('aria-describedby'),'mq-share-scope');
    }
  };
  async function measure(step,pairs=[]) {
    const m=await page.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const c=document.querySelector('#modal-content');
      const box=c.getBoundingClientRect();
      const min=Math.max(box.top,0),max=Math.min(box.bottom,innerHeight);
      const controls={label:'.mq-share-select',toggle:'[data-action=candidate-share-toggle]',
        scope:'#mq-share-scope',button:'[data-action=candidate-download]',status:'[data-candidate-download-feedback] [role=status]'};
      const view={};
      for(const [key,sel] of Object.entries(controls)){
        const el=c.querySelector(sel);
        if (!el)continue;
        const r=el.getBoundingClientRect();
        const top=Math.max(r.top,min), bottom=Math.min(r.bottom,max), visible=Math.max(0,bottom-top);
        const hit=visible>0&&el.contains(document.elementFromPoint((r.left+r.right)/2,(top+bottom)/2));
        view[key]={top:Math.round(r.top),height:Math.round(r.height),visible:Math.round(visible),
          full:hit&&visible>=r.height-1&&r.left>=-1&&r.right<=innerWidth+1};
      }
      const span=(a,b)=>view[a]&&view[b]?view[b].top+view[b].height-view[a].top:undefined;
      const spans={labelToButton:span('label','button'),toggleToScope:span('toggle','scope'),scopeToButton:span('scope','button'),
        buttonToStatus:span('button','status'),scopeToStatus:span('scope','status')};
      return {h:Math.round(max-min),font:getComputedStyle(document.documentElement).fontSize,scroll:c.scrollTop,focus:document.activeElement?.dataset.action||document.activeElement?.tagName,
        overflow:c.scrollWidth>c.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1,view,spans};
    });
    assert.equal(m.font,'32px');
    assert.equal(m.overflow,false);
    const hidden=[];
    for(const [a,b,label] of pairs){
      if(m.spans[label]<=m.h-4&&(!m.view[a].full||!m.view[b].full))hidden.push(label);
    }
    if(hidden.length)issues.push({prefix,step,hidden});
    console.log(JSON.stringify({prefix,step,...m,hidden}));
    if(shots)await page.screenshot({path:resolve(shots,prefix+'-'+step+'.png'),animations:'disabled'});
  }
  async function download(kind,fail) {
    await focus('candidate-download');
    const label=kind==='invite'?'邀请卡':'角色卡';
    const message=page.locator('[data-candidate-download-feedback] [role=status]');
    assert.equal(await action('candidate-download').innerText(),'下载'+label);
    const expected=await page.locator('.mq-share-preview canvas').evaluate(c=>c.toDataURL().split(',')[1]);
    if(fail){
      // One controlled encoding failure. All preview and successful download paths are native.
      await page.locator('.mq-share-preview canvas').evaluate(canvas=>{
        canvas.toBlob=callback=>{delete canvas.toBlob;requestAnimationFrame(()=>callback(null));};
      });
      await keys('Enter');
      await message.filter({hasText:'重试'}).waitFor();
    } else {
      const [download]=await Promise.all([page.waitForEvent('download'),keys('Enter')]);
      await message.filter({hasText:'已交给浏览器'}).waitFor();
      assert.equal(download.suggestedFilename(),'心测-'+label+'-灵魂动物.png');
      assert.equal(await download.failure(),null);
      const bytes=await readFile(await download.path());
      assert.equal(sha(bytes),sha(Buffer.from(expected,'base64')));
    }
    await focus('candidate-download');
    await measure(kind+(fail?'-failed':'-success'),[['button','status','buttonToStatus']]);
  }
  try{
    await page.goto(site.origin+'/candidate/tests/spirit-animal/');
    await action('start-test').press('Enter');
    for(const digit of answers){await keys(digit);await action('next-question').press('Enter');}
    await action('candidate-share').waitFor();
    assert.deepEqual(await page.locator('[data-result-key]').evaluateAll(ns=>ns.map(n=>n.dataset.resultKey)),winners);
    await page.evaluate(()=>{document.documentElement.style.fontSize='200%'});
    // Native keyboard traversal from report heading; no forced scrolling of the tested controls.
    await keys('Tab');
    if(winners.length>1){await focus('candidate-report-actions');await keys('Enter');}
    await focus('candidate-share');
    await keys('Enter');
    await preview(false);
    await measure('initial');
    await keys('Tab');
    await focus('candidate-share-toggle');
    await measure('toggle');
    await keys('Space');
    await preview(true);
    await focus('candidate-share-toggle');
    await measure('included',[['toggle','scope','toggleToScope'],['label','button','labelToButton']]);
    await keys('Tab');
    await focus('candidate-download');
    await measure('role-button',[['scope','button','scopeToButton']]);
    await download('role',true);
    await download('role',false);
    await keys('Shift+Tab');
    await focus('candidate-share-toggle');
    await keys('Space');
    await preview(false);
    await focus('candidate-share-toggle');
    await measure('revoked',[['label','button','labelToButton']]);
    await keys('Tab');
    await focus('candidate-download');
    await measure('invite-button');
    await download('invite',true);
    await download('invite',false);
    assert.deepEqual(downloads,['心测-角色卡-灵魂动物.png','心测-邀请卡-灵魂动物.png']);
    assert.deepEqual(errors,[]);
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  }finally{await page.close();}
}

try{
  browser=await engine.launch({executablePath});
  console.log(JSON.stringify({engine:engine.name(),version:browser.version(),manifest}));
  for(const viewport of [{width:568,height:320},{width:320,height:568}])for(const row of specs)await check(viewport,...row);
  console.log(JSON.stringify({issues}));
}finally{await browser?.close();await site.close();}
