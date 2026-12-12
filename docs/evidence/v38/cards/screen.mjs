// node screen.mjs <build root containing source and a> <new output directory>
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const [root,out]=process.argv.slice(2);
assert.ok(root&&out,'Usage: node screen.mjs <build root> <new output directory>');
const require=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const playwright=require('playwright');
const load=path=>import(pathToFileURL(resolve(root,path)));
const { startCandidateArtifact }=await load('source/scripts/serve-candidate-artifact.mjs');
const { listCandidateTests }=await load('a/js/productContent.js');
const tests=listCandidateTests();
assert.equal(tests.length,5);
await mkdir(out,{recursive:true});
const site=await startCandidateArtifact({root:resolve(root,'a')});
const digest=createHash('sha256').update(await readFile(resolve(root,'a/artifact-manifest.json'))).digest('hex');
const action=(page,name)=>page.locator('#modal-content [data-action="'+name+'"]').first();
const paint=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));

// Preserve the original draw operation. Record only text bounds, never answers.
function observe() {
  const rectangles=window.__drawnText=new WeakMap();
  const prototype=CanvasRenderingContext2D.prototype;
  const fill=prototype.fillText;
  prototype.fillText=function(text,x,y,...rest) {
    const tm=this.measureText(text), m=this.getTransform();
    const rect={
      top:m.d*(y-tm.actualBoundingBoxAscent)+m.f,
      bottom:m.d*(y+tm.actualBoundingBoxDescent)+m.f,
      left:m.a*(x-tm.actualBoundingBoxLeft)+m.e,
      right:m.a*(x+tm.actualBoundingBoxRight)+m.e,
    };
    if(!rectangles.has(this.canvas)||rectangles.get(this.canvas).bottom<rect.bottom)rectangles.set(this.canvas,rect);
    return fill.call(this,text,x,y,...rest);
  };
}

async function inspect(page){
  await paint(page);
  return page.evaluate(()=>{
    const panel=document.querySelector('#modal-content');
    const canvas=panel.querySelector('canvas[data-card-variant=invite]');
    const box=canvas.getBoundingClientRect();
    const drawn=window.__drawnText.get(canvas);
    const act=name=>panel.querySelector('[data-action="'+name+'"]');
    const digit=n=>Number(n.toFixed(1));
    function measure(node,rect=node.getBoundingClientRect()) {
      const {left,right,top,bottom}=rect;
      const xs=[left+5,(left+right)/2,right-5], ys=[top+2,(top+bottom)/2,bottom-2];
      const visible=left>=-0.5&&right<=innerWidth+0.5&&top>=-0.5&&bottom<=innerHeight+0.5&&bottom>top&&right>left;
      const hit=visible&&xs.every(x=>ys.every(y=>node.contains(document.elementFromPoint(x,y))));
      return {y:[digit(top),digit(bottom)],ok:hit};
    }
    const back=act('candidate-share-back'), down=act('candidate-download');
    const overflow=Math.max(...[document.documentElement,panel,canvas.parentElement,panel.querySelector('figure'),
      panel.querySelector('figcaption'),back,down].map(n=>n.scrollWidth-n.clientWidth));
    return {
      root:getComputedStyle(document.documentElement).fontSize,overflow,scroll:digit(panel.scrollTop),
      canvas:measure(canvas),
      last:measure(canvas,{
        top:box.top+drawn.top*box.height/canvas.height,bottom:box.top+drawn.bottom*box.height/canvas.height,
        left:box.left+drawn.left*box.width/canvas.width,right:box.left+drawn.right*box.width/canvas.width,
      }),
      download:measure(down),back:measure(back),
    };
  });
}

async function visit(browser,engine,test,width,height){
  const id=test.id;
  const row={engine,id,width,height,issues:[]};
  const page=await browser.newPage({viewport:{width,height},locale:'zh-CN',hasTouch:true,isMobile:true,
    reducedMotion:'reduce',serviceWorkers:'block'});
  const unexpected=[];
  page.setDefaultTimeout(6500);
  page.on('pageerror',()=>unexpected.push('page error'));
  await page.route('**/*',route=>{
    const req=route.request();
    if(req.method()==='GET'&&new URL(req.url()).origin===site.origin)return route.continue();
    unexpected.push('external request');return route.abort();
  });
  async function shot(suffix){
    const name=engine+'-'+id+'-320-'+suffix+'.png';
    await page.screenshot({path:resolve(out,name)});
    (row.screens??=[]).push(name);
  }
  try{
    const letters=({'spirit-animal':['CDBADBBCAC','AAAAAAAAAA'],'ei-person':['ACBDACD','BADCCAB']})[id]?.[width===320?0:1]??(width===320?'A':'B').repeat(test.questions.length);
    await page.goto(site.origin+'/candidate/tests/'+id);
    await action(page,'start-test').press('Enter');
    for(const letter of letters){
      await page.locator('[data-option-id$="-'+letter+'"]').press('Enter');
      await action(page,'next-question').press('Enter');
    }
    await page.locator('#modal-content [data-result-key]').first().waitFor();
    await page.evaluate(observe);
    const canvas=page.locator('#modal-content canvas[data-card-variant=invite]');
    const back=action(page,'candidate-share-back');
    const down=action(page,'candidate-download');
    const sample=width===320&&(id==='spirit-animal'||(id==='meeting-role'&&engine==='chromium'));
    for(const scale of [100,200]){
      if(scale===200)await page.evaluate(()=>document.documentElement.style.fontSize='200%');
      await action(page,'candidate-share').tap();
      await canvas.waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const frame=await inspect(page);
      assert.equal(frame.root,scale===100?'16px':'32px');
      assert.equal(frame.scroll,0);
      const fields=['canvas','last','download','back'];
      if(scale===100){
        row.initial=Object.fromEntries(fields.map(k=>[k,frame[k].y]));
        row.initial.overflow=frame.overflow;
        for(const k of fields)if(!frame[k].ok)row.issues.push('initial-'+k);
        if(frame.overflow>1)row.issues.push('initial-overflow');
        if(sample)await shot('first');
      }else{
        const large=row.large={initial:fields.filter(k=>frame[k].ok),overflow:frame.overflow,scroll:[]};
        for(const [target,keys] of [[down,['download']],[canvas,['canvas','last']],[back,['back']]]){
          await target.scrollIntoViewIfNeeded();
          const after=await inspect(page);
          large.overflow=Math.max(large.overflow,after.overflow);
          large.scroll.push(after.scroll);
          for(const k of keys)if(!after[k].ok)row.issues.push('large-'+k);
          if(target===canvas&&sample&&engine==='webkit')await shot('zoom');
        }
        if(large.overflow>1)row.issues.push('large-overflow');
      }
      await back.tap();
      await page.locator('#modal-content [data-result-key]').first().waitFor();
    }
    assert.deepEqual(unexpected,[]);
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    row.result=row.issues.length?'review':'pass';
  }catch(e){
    row.result='error';row.error=e.message.split('\n').slice(0,3).join(' ');
  }finally{await page.close();}
  return row;
}

async function run(engine){
  const browser=await playwright[engine].launch();
  try{
    const records=[];
    for(const [w,h] of [[320,568],[375,667]])for(const test of tests)records.push(await visit(browser,engine,test,w,h));
    return {engine,version:browser.version(),records};
  }finally{await browser.close();}
}
try{
  const runs=await Promise.all(['chromium','webkit'].map(run));
  const meta={manifest:digest,playwright:require('playwright/package.json').version,
    engines:Object.fromEntries(runs.map(r=>[r.engine,r.version])),zoom:'CSS root 200%'};
  const rows=runs.flatMap(r=>r.records),issues=rows.filter(r=>r.result!=='pass');
  const code=issues.length?1:0;
  await writeFile(resolve(out,'screen.jsonl'),[meta,...rows].map(r=>JSON.stringify(r)).join('\n')+'\n');
  await writeFile(resolve(out,'screen.exit'),code+'\n');
  console.log(JSON.stringify({pairs:rows.length,pass:rows.length-issues.length,issues}));
  process.exitCode=code;
}finally{await site.close();}
