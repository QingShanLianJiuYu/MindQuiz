/* node read.mjs <build root containing source,a,c> <output> <chromium|webkit> */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile, mkdir } from 'node:fs/promises';
const [root,out,engine] = process.argv.slice(2);
const require = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const browser = await require('playwright')[engine].launch();
const load = file => import(pathToFileURL(resolve(root,'source/scripts',file)));
const digest = async path => createHash('sha256').update(await readFile(resolve(root,path))).digest('hex');
const sites = {};
const cases = {
  fox:['spirit-animal','CDBADBBCAC',['fox']],
  tied:['spirit-animal','AAAAAAAACB',['owl','dolphin','lion']],
  long:['ei-person','AAAACCA',['solo','familiar','open']],
  team:['meeting-role','ACEBD',['framing','alternatives','verification','coordination','handoff']],
};
const matrix = [
  ['A','fox',375,667,100],['A','tied',320,568,100],['C','long',320,568,200],
  ['A','fox',320,568,200],['C','long',1280,800,100],['C','tied',375,667,200],
  ['A','long',375,667,100],['C','team',320,568,100],
];
const emit=row=>console.log(JSON.stringify(row));
const paint=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const read=page=>page.evaluate(()=>localStorage.getItem('mindquiz.p02-r01.history'));
const action=(page,id)=>page.locator('#modal-content [data-action="'+id+'"]').first();
let failedShot = false;
async function geometry(button) {
  return button.evaluate(b=>{
    const p=b.nextElementSibling;
    const panel=document.querySelector('#modal-content');
    const r=b.getBoundingClientRect(), body=p.getBoundingClientRect();
    const active=b.getAttribute('aria-expanded')==='true';
    const x=r.left+r.width/2;
    const full=rect=>rect.top>=-1 && rect.bottom<=innerHeight+1 && rect.left>=-1 && rect.right<=innerWidth+1;
    const hit=[r.left+8,x,r.right-8].every(col=>[r.top+5,r.top+r.height/2,r.bottom-5].every(y=>b.contains(document.elementFromPoint(col,y))));
    const bounds=rect=>[Math.round(rect.top),Math.round(rect.bottom)];
    let clearance=null;
    if(active && b.matches(':focus-visible') && p.firstChild) {
      const range=document.createRange();
      range.setStart(p.firstChild,0);
      range.setEnd(p.firstChild,1);
      const style=getComputedStyle(b);
      const ring=r.bottom+parseFloat(style.outlineOffset)+parseFloat(style.outlineWidth);
      clearance=Number((range.getBoundingClientRect().top-ring).toFixed(1));
    }
    return {clearance, area:bounds(r),body:active?bounds(body):null,focus:document.activeElement===b,full:full(r),hit,
      target:r.height>=44&&r.width>=44, bodyFull:!active||full(body), font:getComputedStyle(b).fontSize,
      overflow:Math.max(panel.scrollWidth-panel.clientWidth,document.documentElement.scrollWidth-document.documentElement.clientWidth,
        b.scrollWidth-b.clientWidth,p.scrollWidth-p.clientWidth) };
  });
}

async function inspect([profile,key,width,height,scale]) {
  const [id,letters,keys]=cases[key], site=sites[profile];
  const touch=width<800;
  const page=await browser.newPage({viewport:{width,height},locale:'zh-CN',isMobile:touch,hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'});
  page.setDefaultTimeout(5500);
  const row={engine,profile,key,width,height,scale,switches:0,overflow:0,minHeight:Infinity,expanded:[],issues:[]};
  const name=[engine,profile,key,width,scale].join('-');
  const shot=async suffix=>{
    const file=name+'-'+suffix+'.png';
    await page.screenshot({path:resolve(out,file)});
    (row.screens??=[]).push(file);
  };
  const targetSample=(engine==='chromium' && (key==='fox'&&width===375||width===1280))||
    (engine==='webkit'&&width===320&&(key==='tied'||key==='long'));
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const req=route.request();
    if(req.method()==='GET'&&new URL(req.url()).origin===site.origin)return route.continue();
    errors.push('external request');return route.abort();
  });
  try {
    // Save only through the actual UI, in a new ephemeral context per case.
    await page.goto(site.origin+'/candidate/tests/'+id);
    await action(page,'start-test').press('Enter');
    for(const letter of letters) {
      await page.locator('[data-option-id$="-'+letter+'"]').press('Enter');
      await action(page,'next-question').press('Enter');
    }
    const results=page.locator('#modal-content [data-result-key]');
    await results.first().waitFor();
    assert.deepEqual(await results.evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),keys);
    const expected=await results.locator('[data-report-block=action] p').allTextContents();
    assert.equal(expected.length,keys.length);
    await action(page,'candidate-save').press('Enter');
    await page.getByRole('button',{name:'已保存摘要'}).waitFor();
    const raw=await read(page);
    const names=JSON.parse(raw)[0].winners.map(w=>w.name);
    await page.goto(site.origin+'/candidate/#history-section');
    if(scale===200)await page.evaluate(()=>document.documentElement.style.fontSize='200%');
    await page.locator('[data-action=candidate-history][data-record-id="'+id+'"]').press('Enter');
    const reader=page.locator('#modal-content .mq-history-reader');
    const buttons=reader.locator('button[data-history-practice]');
    await reader.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    row.rem=await page.evaluate(()=>getComputedStyle(document.documentElement).fontSize);
    assert.equal(await buttons.count(),keys.length);
    assert.equal(await reader.locator('h2').evaluate(h=>document.activeElement===h),true);
    async function state(active) {
      const valid=await buttons.evaluateAll((nodes,{names,expected,active})=>nodes.every((b,i)=>{
        const p=b.nextElementSibling;
        const expanded=i===active;
        return b.innerText.includes(names[i])&&b.getAttribute('aria-expanded')===String(expanded)&&
          p?.tagName==='P'&&!!p.id&&document.getElementById(b.getAttribute('aria-controls'))===p&&
          Boolean(p.getClientRects().length)===expanded&&(!expanded || p.textContent===expected[i]);
      }),{names,expected,active});
      assert.ok(valid,'Mismatched name, state, action or aria-controls');
      assert.ok(await read(page)===raw,'Stored summary changed');
    }
    async function record(i,phase,fullBody=true){
      const g=await geometry(buttons.nth(i));
      row.font=g.font;
      if(g.clearance!=null)row.minGap=Math.min(row.minGap??Infinity,g.clearance);
      row.minHeight=Math.min(row.minHeight,g.area[1]-g.area[0]);
      row.overflow=Math.max(g.overflow,row.overflow);
      if (g.clearance<0||!g.focus||!g.full||!g.hit||!g.target||g.overflow>1||fullBody&&!g.bodyFull) {
        row.issues.push({i,phase,...g});
        if(!failedShot){
          await shot('review');
          failedShot=true;
        }
      }
      return g;
    }
    await state(-1);
    await reader.locator('.mq-versions summary').focus();
    for(let i=0;i<keys.length;i++){
      await page.keyboard.press('Tab');
      await paint(page);
      await record(i,'tab');
      await page.keyboard.press(i%2?'Space':'Enter');
      await paint(page);
      await state(i);
      const g=await record(i,'open');
      row.expanded.push([g.area[0],g.body[1]]);
      row.switches++;
      if(targetSample&&i===Math.min(1,keys.length-1))await shot('open');
    }
    const select=async i=>{
      const b=buttons.nth(i);
      await b.scrollIntoViewIfNeeded();
      const r=await b.boundingBox();
      const x=r.x+r.width-20, y=r.y+r.height/2;
      if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
      await paint(page);
    };
    // Hit the far edge of the button, switch in reverse order, and collapse.
    for(let i=keys.length-2;i>=0;i--){
      await select(i);
      await state(i);
      await record(i,touch?'tap':'click');
      row.switches++;
    }
    await select(0);
    await state(-1);
    await record(0,'collapse');
    await page.keyboard.press('Shift+Tab');
    assert.ok(await reader.locator('.mq-versions summary').evaluate(s=>s===document.activeElement),'Reverse Tab lost');
    assert.deepEqual(errors,[]);
    row.result=row.issues.length?'review':'pass';
  } catch(e){
    row.error=e.message.split('\n').slice(0,3).join(' ');
    row.result='error';
    if(!failedShot){await shot('error');failedShot=true;}
  } finally {
    if(row.result!=='pass')process.exitCode=1;
    emit(row);
    await page.close();
  }
}
try {
  await mkdir(out,{recursive:true});
  sites.A=await (await load('serve-candidate-artifact.mjs')).startCandidateArtifact({root:resolve(root,'a')});
  sites.C=await (await load('serve-internal-candidate.mjs')).startInternalCandidate(resolve(root,'c'),{profile:'v32'});
  emit({engine,version:browser.version(),sha256:{A:await digest('a/artifact-manifest.json'),C:await digest('c/internal-manifest.json')}});
  for(const sample of matrix) {
    if(process.env.MQ_SAMPLE && !process.env.MQ_SAMPLE.split(',').includes(sample[1])) continue;
    await inspect(sample);
  }
} finally {
  await browser.close();
  for(const site of Object.values(sites))await site.close();
}
