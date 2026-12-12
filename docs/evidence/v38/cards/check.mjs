// node check.mjs <root/{source,a}> <evidence> <chromium|webkit>
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [root,out,engine] = process.argv.slice(2);
const require=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const source=path=>import(pathToFileURL(resolve(root,path)));
const { startCandidateArtifact }=await source('source/scripts/serve-candidate-artifact.mjs');
const { listCandidateTests }=await source('a/js/productContent.js');
const { candidateTopic }=await source('a/js/productArt.js');
const tests=listCandidateTests();
assert.deepEqual(tests.map(t=>t.id),['spirit-animal','communication-style','happiness-source','ei-person','meeting-role']);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const emit=data=>console.log(JSON.stringify(data));
const quantize=x=>Number(x.toFixed(2));
const compact=text=>text.replace(/[\s·，]/gu,'');
const browser=await require('playwright')[engine].launch();
const site=await startCandidateArtifact({root:resolve(root,'a')});

// Observe only drawing calls. Width, text, return values and downloaded bytes are untouched.
function traceCanvas() {
  const prototype=CanvasRenderingContext2D.prototype;
  const traces=window.__invitationDraws=new WeakMap();
  const trace=ctx=>{
    if(!traces.has(ctx.canvas))traces.set(ctx.canvas,{lines:[],assets:[]});
    return traces.get(ctx.canvas);
  };
  const fill=prototype.fillText, draw=prototype.drawImage;
  prototype.fillText=function(text,x,y,...rest){
    const metrics=this.measureText(text);
    const size=Number(this.font.match(/(\d+(?:\.\d+)?)px/)[1]);
    const m=this.getTransform();
    const top=m.f+m.d*(y-metrics.actualBoundingBoxAscent);
    const bottom=m.f+m.d*(y+metrics.actualBoundingBoxDescent);
    const left=m.e+m.a*(x-metrics.actualBoundingBoxLeft);
    const right=m.e+m.a*(x+metrics.actualBoundingBoxRight);
    trace(this).lines.push({text,size:size*m.d,ink:bottom-top,top,bottom,left,right});
    return fill.call(this,text,x,y,...rest);
  };
  prototype.drawImage=function(image,...args){
    trace(this).assets.push(image.src?new URL(image.src).pathname:null);
    return draw.call(this,image,...args);
  };
}

async function check(test,width,height) {
  const id=test.id, first=width===320;
  const letters=({'spirit-animal':['CDBADBBCAC','AAAAAAAAAA'],'ei-person':['ACBDACD','BADCCAB']})[id]?.[first?0:1]??(first?'A':'B').repeat(test.questions.length);
  const page=await browser.newPage({viewport:{width,height},locale:'zh-CN',hasTouch:true,isMobile:true,
    reducedMotion:'reduce',serviceWorkers:'block',acceptDownloads:true});
  const unexpected=[];
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>unexpected.push(e.message));
  await page.route('**/*',route=>{
    const req=route.request();
    if(req.method()==='GET'&&new URL(req.url()).origin===site.origin)return route.continue();
    unexpected.push('external request');
    return route.abort();
  });
  const action=name=>page.locator('#modal-content [data-action="'+name+'"]').first();
  try {
    await page.goto(site.origin+'/candidate/tests/'+id);
    await action('start-test').press('Enter');
    for(const letter of letters) {
      await page.locator('[data-option-id$="-'+letter+'"]').press('Enter');
      await action('next-question').press('Enter');
    }
    const results=page.locator('#modal-content [data-result-key]');
    await results.first().waitFor();
    const winners=await results.evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey));
    assert.equal(winners.length,1);
    await page.evaluate(traceCanvas);
    await action('candidate-share').tap();
    const fig=page.locator('#modal-content .mq-share-preview');
    const canvas=fig.locator('canvas[data-card-variant=invite]');
    await canvas.waitFor();
    const toggle=action('candidate-share-toggle');
    if(await toggle.count())assert.ok(!await toggle.isChecked(),'Default invitation toggle enabled');
    const view=await canvas.evaluate(canvas=>{
      const r=canvas.getBoundingClientRect();
      const caption=canvas.closest('figure').querySelector('figcaption');
      const container=document.querySelector('#modal-content');
      const download=container.querySelector('[data-action=candidate-download]').getBoundingClientRect();
      return {w:canvas.width,h:canvas.height,css:r.width,top:r.top,bottom:r.bottom,
        visible:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,
        downloadVisible:download.top>=0&&download.bottom<=innerHeight,
        overflow:container.scrollWidth-container.clientWidth,
        label:canvas.getAttribute('aria-label'),role:canvas.getAttribute('role'),
        caption:caption.innerText,footer:caption.querySelector('small')?.innerText,
        png:canvas.toDataURL('image/png').split(',')[1],...window.__invitationDraws.get(canvas)};
    });
    assert.equal(view.role,'img');
    assert.ok(view.label && view.caption && view.lines.length);
    const drawn=view.lines.map(l=>l.text).join('');
    const filenameExpected=id==='spirit-animal'?'心测-邀请卡-灵魂动物.png':'mindquiz-'+id+'.png';
    const secret=[
      ...test.questions.flatMap(q=>q.options.flatMap(o=>[o.id,o.text])),
      ...winners.flatMap(key=>[key,test.results[key].name,test.results[key].headline,test.results[key].action]),
      letters,
    ].filter(Boolean);
    const surfaces=[drawn,view.label,view.caption,filenameExpected,page.url()];
    assert.ok(!secret.some(s=>surfaces.some(v=>compact(v).includes(compact(s)))),'Private response or result in invitation');
    assert.ok(!surfaces.some(s=>/本次结果|你的得分|\d+\s*分(?:数|[，。]|$)|答案编号|[?&](?:result|answer|score)=/u.test(s)),'Private field');
    assert.equal(compact(view.label),compact(drawn),'Canvas label and drawn text differ');
    assert.equal(compact(view.caption),compact(drawn),'Caption and drawn text differ');
    assert.ok(drawn.includes(test.name));
    const generic='/assets/'+candidateTopic(id).cover.split('/assets/').at(-1);
    assert.deepEqual(view.assets,[generic],'Unexpected artwork on default card');
    assert.equal(page.url(),site.origin+'/candidate/tests/'+id);
    assert.ok(view.overflow<=1);
    const expected=Buffer.from(view.png,'base64');
    if(first&&engine==='chromium'&&id==='spirit-animal')await page.screenshot({path:resolve(out,'320-share.png')});
    const pending=page.waitForEvent('download');
    await action('candidate-download').tap();
    const download=await pending;
    assert.equal(download.suggestedFilename(),filenameExpected);
    const png=await readFile(await download.path());
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16),view.w);
    assert.equal(png.readUInt32BE(20),view.h);
    assert.ok(png.equals(expected),'Canvas PNG bytes differ from download');
    await page.locator('[data-candidate-download-feedback]').filter({hasText:'图片已交给浏览器下载'}).waitFor();
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    assert.deepEqual(unexpected,[]);
    if(first&&engine==='chromium')await writeFile(resolve(out,id+'.png'),png);
    const inside=view.lines.every(l=>l.top>=-1&&l.left>=-1&&l.bottom<=view.h+1&&l.right<=view.w+1);
    const trace=view.lines.map(({text,size,ink,top})=>({
      text,top:Math.round(top),font:size,at320:quantize(size*320/view.w),preview:quantize(size*view.css/view.w),
      glyph320:quantize(ink*320/view.w),glyphPreview:quantize(ink*view.css/view.w),
    }));
    const evidence={id,viewport:[width,height],size:[view.w,view.h],previewWidth:quantize(view.css),
      previewY:[Math.round(view.top),Math.round(view.bottom)],canvasInView:view.visible,downloadInView:view.downloadVisible,
      filename:download.suggestedFilename(),sha256:sha(png),pngEqualsCanvas:true,captionAndLabelMatch:true,
      privacyCheck:true,cover:generic,inBounds:inside,aria:view.label,caption:view.caption,footer:view.footer,trace};
    return {winners,evidence};
  } finally {await page.close();}
}

try {
  await mkdir(out,{recursive:true});
  emit({engine,version:browser.version(),playwright:require('playwright/package.json').version,
    manifest:sha(await readFile(resolve(root,'a/artifact-manifest.json')))});
  for(const test of tests) {
    try {
      const a=await check(test,320,568);
      const b=await check(test,375,667);
      const pair={differentWinners:a.winners.join()!==b.winners.join(),
        samePng:a.evidence.sha256===b.evidence.sha256,sameText:a.evidence.aria===b.evidence.aria&&a.evidence.caption===b.evidence.caption};
      emit({...a.evidence,...pair});
      emit({...b.evidence,...pair});
      if(!Object.values(pair).every(Boolean)||!a.evidence.inBounds||!b.evidence.inBounds)process.exitCode=1;
    }catch(error){
      emit({id:test.id,error:error.message.split('\n')[0],line:error.stack.split('\n').find(s=>s.includes('check.mjs:'))});
      process.exitCode=1;
    }
  }
} finally {await browser.close();await site.close();}
