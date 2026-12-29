// Two local, pre-built five-test directories only. No source checkout, build, package install or network fetch.
// Usage: node rollback.mjs <V4.35-five> <new-five> <V4.xx> <new-product-commit> <new-manifest-sha256> <fresh-out>
// Optional first argument --check-only verifies local files only. No browser, output directory or listener.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile,appendFile,realpath,readdir,lstat} from 'node:fs/promises';
import {resolve,dirname,basename,relative,isAbsolute,extname,sep} from 'node:path';
import {createServer} from 'node:http';
import {once} from 'node:events';

const argv=process.argv.slice(2);
const dry=argv[0]==='--check-only';
if(dry)argv.shift();
const [oldFive,newFive,newEdition,newCommit,newPin,out,...extra]=argv;
assert.ok(oldFive&&newFive&&(dry?!out:out)&&!extra.length,'Expected local inputs and a fresh output directory for a live run');
assert.match(newEdition??'',/^V4\.[0-9]{2,}$/u);
assert.ok(Number(newEdition.slice(3))>=35);
assert.match(newCommit??'',/^[0-9a-f]{40}$/u);
assert.match(newPin??'',/^[0-9a-f]{64}$/u);
assert.ok(!/^0+$/u.test(newCommit)&&!/^0+$/u.test(newPin));
const sha=value=>createHash('sha256').update(value).digest('hex');
const releases={
  old:{root:oldFive,edition:'V4.35',commit:'8bb886dab44804659335f539dbdd5cbe3f39043f',
    pin:'2eeb2d1ce46835af41b3c6a3a9a2b7d783720f2c9c29bc6d65e00901462bd2e2'},
  next:{root:newFive,edition:newEdition,commit:newCommit,pin:newPin},
};
assert.notEqual(newPin,releases.old.pin);
assert.notEqual(newCommit,releases.old.commit);
const changes=['js/candidate-entry.js','js/productRoutes.js','js/productShareActions.js','js/productStorage.js'];
const assets=['css/product-candidate.css','js/candidate-entry.js','js/productHistory.js','js/productReportPresentation.js','js/productRoutes.js','js/productView.js','js/quizModal.js'];
const observedAssets=[...assets,'js/candidate-boot.js','js/productShareActions.js','js/productStorage.js'];
const types={'.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.webp':'image/webp','.svg':'image/svg+xml'};
const routes=ids=>Object.fromEntries([['/','index.html'],['/candidate/','candidate/index.html'],
  ...ids.map(id=>['/candidate/tests/'+id+'/','candidate/tests/'+id+'/index.html'])]);
function inside(root,dest){
  const rel=relative(root,dest);
  return rel===''||(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep));
}
async function inventory(root,prefix=''){
  const files=[];
  for(const ent of await readdir(resolve(root,prefix),{withFileTypes:true})){
    assert.ok(ent.isFile()||ent.isDirectory(),'Only regular files and directories are accepted');
    const path=prefix+ent.name;
    if(ent.isDirectory())files.push(...await inventory(root,path+'/'));
    else files.push(path);
  }
  return files;
}
async function prepare(release){
  assert.ok((await lstat(release.root)).isDirectory(),'Expected a five-test directory');
  const root=release.root=await realpath(release.root);
  const paths=await inventory(root);
  assert.ok(paths.includes('artifact-manifest.json'));
  const bytes=await readFile(resolve(root,'artifact-manifest.json'));
  assert.equal(sha(bytes),release.pin);
  const manifest=JSON.parse(bytes);
  assert.equal(manifest.version,1);
  assert.equal(manifest.entry,'js/candidate-boot.js');
  assert.equal(manifest.publicOrigin,null);
  assert.deepEqual(manifest.testIds,catalog);
  assert.deepEqual(manifest.routes,routes(catalog));
  assert.match(manifest.source.mainSha256,/^[0-9a-f]{64}$/u);
  release.main=manifest.source.mainSha256;
  release.files=new Map(manifest.files.map(({path,sha256})=>[path,sha256]));
  assert.equal(release.files.size,45);
  assert.equal(manifest.files.length,release.files.size);
  assert.deepEqual(paths.sort(),['artifact-manifest.json',...release.files.keys()].sort());
  const payload=release.payload=new Map();
  for(const file of manifest.files){
    const path=file.path;
    assert.match(path,/^[a-z0-9/-]+\.(html|js|css|webp|svg)$/iu);
    const full=resolve(root,path);
    assert.ok(inside(root,full)&&!isAbsolute(path));
    const data=await readFile(full);
    assert.equal(data.length,file.bytes,path);
    assert.equal(sha(data),file.sha256,path);
    payload.set('/'+path,{data,type:types[extname(path)]});
  }
  for(const [route,path] of Object.entries(manifest.routes)){
    const response=payload.get('/'+path);
    assert.ok(response);
    payload.set(route,response);
    if(route.startsWith('/candidate/tests/'))payload.set(route.slice(0,-1),response);
  }
}
// Serve only verified bytes in memory. Match the candidate service's no-store, CSP and Host constraints.
// The random endpoint stays private. The archive includes relative resource names and hashes only.
async function serve(release,port=0){
  const host='127.0.0.1';
  const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
    'X-Robots-Tag':'noindex, nofollow',
    'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"};
  const server=createServer((req,res)=>{
    const fail=status=>{res.writeHead(status,headers);res.end();};
    if(req.headers.host!==host+':'+server.address()?.port)return fail(403);
    if(!['HEAD','GET'].includes(req.method))return fail(405);
    const path=req.url.split('?',1)[0];
    if(path==='/candidate'){res.writeHead(302,{...headers,Location:'/candidate/'});return res.end();}
    const item=release.payload.get(path);
    if(!item)return fail(404);
    res.writeHead(200,{...headers,'Content-Type':item.type,'Content-Length':item.data.length});
    res.end(req.method==='HEAD'?undefined:item.data);
  });
  server.listen(port,host);
  await once(server,'listening');
  const origin='http://'+host+':'+server.address().port;
  return {origin,url:origin+'/candidate/',close:()=>new Promise((done,fail)=>server.close(e=>e?fail(e):done()))};
}
const id='spirit-animal',name='你的灵魂动物是什么？',sheet='CDBADBBCAC';
const versions={content:'spirit-animal-p02-r01-content-v1',scoring:'p02-r01-weighted-highest-ties-v1',report:'spirit-animal-p02-r02-report-v4'};
const catalog=[id,'communication-style','happiness-source','ei-person','meeting-role'];
const draftKey='mindquiz.p02-r01.draft.'+id,historyKey='mindquiz.p02-r01.history';
const viewport={width:1180,height:920},engine='chromium';
const errors=[],heldCases=[];
let browser,page,site,port,phase='preflight',expectedDownloads=0,actualDownloads=0,created=false;
const log=async record=>{
  const line=JSON.stringify({utc:new Date().toISOString(),phase,...record});
  await appendFile(resolve(out,'events.jsonl'),line+'\n');
  console.log(line);
};
const action=key=>page.locator('#modal-content [data-action="'+key+'"]');
const press=key=>action(key).press('Enter');
const selected=()=>page.locator('[data-option-id][aria-pressed=true]').getAttribute('data-option-id');
const choose=(q,letter)=>page.locator('[data-option-id="A-'+String(q).padStart(2,'0')+'-'+letter+'"]').press('Enter');
const draft=()=>action('candidate-draft');
const idle=()=>page.locator('.mq-draft:not([aria-busy=true])').waitFor();
const status=()=>page.locator('[data-candidate-draft-status]');
const read=key=>page.evaluate(k=>localStorage.getItem(k),key);
const statusIs=async text=>{await status().filter({hasText:text}).waitFor();await idle();assert.equal(await status().count(),1);};
async function snapshot(raw,history){
  const record=await page.evaluate(async ([draft,history])=>{
    const {held,pending}=await navigator.locks.query();
    return {draft:localStorage.getItem(draft),history:localStorage.getItem(history),
      keys:Object.keys(localStorage).sort(),session:sessionStorage.length,held:held.length,pending:pending.length};
  },[draftKey,historyKey]);
  assert.ok(record.draft===raw&&record.history===history,'raw storage changed');
  assert.deepEqual(record.keys,[...(raw?[draftKey]:[]),...(history?[historyKey]:[])].sort());
  assert.deepEqual([record.session,record.held,record.pending],[0,0,0]);
  return {draft:raw&&sha(raw),history:history&&sha(history),session:record.session,held:record.held,pending:record.pending};
}
async function shot(label){
  const file=phase+'-'+label+'.png';
  const bytes=await page.screenshot({path:resolve(out,file),animations:'disabled'});
  await log({file,sha256:sha(bytes)});
}
async function swap(stage,version,raw,history){
  phase=stage;
  const release=releases[version];
  await page.goto('about:blank');
  const origin=site?.origin;
  if(site)await site.close();
  site=await serve(release,port??0);
  if(origin)assert.equal(site.origin,origin);
  port=Number(new URL(site.origin).port);
  const responses=observedAssets.map(async file=>{
    const response=await page.waitForResponse(site.origin+'/'+file);
    assert.equal(response.status(),200);
    assert.equal(response.headers()['cache-control'],'no-store');
    const observed=sha(await response.body());
    assert.equal(observed,release.files.get(file),file);
    return [file,observed];
  });
  const [checked,html]=await Promise.all([Promise.all(responses),page.goto(site.url+'#history-section')]);
  assert.equal(html.status(),200);
  assert.equal(html.headers()['cache-control'],'no-store');
  const body=sha(await html.body());
  assert.equal(body,release.files.get('candidate/index.html'));
  checked.push(['candidate/index.html',body]);
  await page.locator('#history-container h2').waitFor();
  assert.equal(new URL(page.url()).origin,site.origin);
  await collapsed();
  const ids=await page.locator('.mq-directory [data-action=open-intro]').evaluateAll(cards=>cards.map(c=>c.dataset.testId));
  assert.deepEqual(ids,catalog);
  await log({version:release.edition,sameOrigin:origin?site.origin===origin:null,delivered:Object.fromEntries(checked),
    catalog:ids,...await snapshot(raw,history)});
}
async function openQuiz(){
  await page.goto(site.url+'tests/'+id);
  await page.locator('#modal-content .mq-intro-main').waitFor();
}
async function start(){
  await openQuiz();
  await press('start-test');
  await idle();
  assert.equal(await draft().isChecked(),false);
}
// Watch real key events without delaying the page, touching storage or dispatching DOM events.
async function checkHeld(kind,raw,history){
  const practice=kind==='practice';
  const control=page.locator(practice?'[data-history-practice]':'[data-check-summary]');
  const marker=practice?'除了等回复':'「狐狸」';
  await control.waitFor();
  assert.equal(await control.count(),1);
  if(practice)await page.locator('.mq-history-reader .mq-versions summary').press('Tab');
  else await action('candidate-save').press('Shift+Tab');
  const display=()=>control.evaluate((b,match)=>{
    const pane=document.getElementById(b.getAttribute('aria-controls'));
    return {expanded:b.getAttribute('aria-expanded')==='true',focused:b===document.activeElement,
      visible:!!(pane.textContent&&pane.getClientRects().length),empty:!pane.textContent,
      expected:pane.textContent.includes(match)};
  },marker);
  const closed={expanded:false,focused:true,visible:false,empty:true,expected:false};
  const opened={expanded:true,focused:true,visible:true,empty:false,expected:true};
  assert.deepEqual(await display(),closed);
  await page.keyboard.press('Enter');
  assert.deepEqual(await display(),opened);
  await control.evaluate(button=>{
    const events=[],types=['keydown','keyup','click'];
    const start=performance.now();
    const watch=e=>{
      if(e.target===button)events.push({type:e.type,key:e.key,repeat:e.repeat,ms:Math.round(performance.now()-start),
        trusted:e.isTrusted,prevented:e.defaultPrevented,expanded:button.getAttribute('aria-expanded'),
        focused:button===document.activeElement});
    };
    types.forEach(type=>window.addEventListener(type,watch));
    window.finishWatching=()=>{
      types.forEach(type=>window.removeEventListener(type,watch));
      delete window.finishWatching;
      return events;
    };
  });
  let first,repeated;
  try{
    await page.keyboard.down('Enter');
    first=await display();
    await page.keyboard.down('Enter');
    repeated=await display();
  }finally{await page.keyboard.up('Enter');}
  const released=await display();
  const events=await page.evaluate(()=>window.finishWatching());
  await log({step:'held-enter',kind,events,first,repeated,released,...await snapshot(raw,history)});
  assert.deepEqual(events.map(e=>e.type),['keydown','click','keydown','keyup']);
  assert.ok(events.every(e=>e.trusted&&e.focused));
  assert.deepEqual(events.filter(e=>e.type==='keydown').map(e=>[e.key,e.repeat,e.prevented]),
    [['Enter',false,false],['Enter',true,true]]);
  for(const state of [first,repeated,released])assert.deepEqual(state,closed);
  if(!practice){
    const gap=await control.evaluate(el=>{
      const hint=el.parentElement.previousElementSibling;
      if(!hint?.matches('.mq-hint'))return null;
      const box=el.getBoundingClientRect(),style=getComputedStyle(el);
      return {focused:el.matches(':focus-visible'),outline:style.outlineStyle,
        gap:Math.round((box.top-parseFloat(style.outlineWidth)-parseFloat(style.outlineOffset)-hint.getBoundingClientRect().bottom)*100)/100};
    });
    await log({step:'focus-gap',...gap});
    assert.ok(gap?.focused&&gap.outline!=='none'&&gap.gap>=0);
    await shot('released');
  }
  await page.keyboard.press('Enter');
  const reopened=await display();
  assert.deepEqual(reopened,opened);
  if(!practice)await shot('reopened');
  await page.keyboard.press('Enter');
  assert.deepEqual(await display(),closed);
  await log({step:'deliberate-enter',kind,reopened,closed,...await snapshot(raw,history)});
  heldCases.push(phase+'/'+kind);
}
async function inspectHistory(raw,history,checkRepeat=false){
  const entry=page.locator('#history-container [data-action=candidate-history][data-record-id=spirit-animal]');
  assert.equal(await entry.count(),1);
  await entry.press('Enter');
  const reader=page.locator('.mq-history-reader');
  assert.equal(await reader.locator('h2').innerText(),'狐狸');
  assert.ok((await reader.innerText()).includes(name));
  await reader.locator('.mq-versions summary').press('Enter');
  const edition=await reader.locator('.mq-versions').innerText();
  for(const value of Object.values(versions))assert.ok(edition.includes(value));
  assert.equal(await reader.locator('[data-option-id],[data-result-key],.mq-breakdown').count(),0);
  await log({step:'history-reader',edition:versions.report,winner:'fox',...await snapshot(raw,history)});
  if(checkRepeat)await checkHeld('practice',raw,history);
  await press('close-modal');
  await page.locator('#test-modal').waitFor({state:'hidden'});
}
async function collapsed(){
  const toggle=page.locator('#mq-find-drafts');
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  assert.equal(await toggle.innerText(),'查找本机进度');
  const panel=page.locator('#mq-draft-results');
  assert.equal(await panel.textContent(),'');
  assert.equal(await panel.isHidden(),true);
  assert.equal(await panel.locator('button').count(),0);
  assert.equal(await page.locator('#mq-draft-message').textContent(),'');
}
async function findDraft(raw,history){
  const toggle=page.locator('#history-container [data-action=candidate-find-drafts]');
  const panel=page.locator('#mq-draft-results');
  const row=panel.locator('[data-action=candidate-draft-intro]');
  const lookup=async key=>{
    await toggle.press(key);
    assert.equal(await toggle.getAttribute('aria-expanded'),'true');
    assert.equal(await panel.evaluate(node=>node.hidden),false);
    if(raw)assert.ok(await row.isVisible());
    assert.equal(await panel.textContent(),raw?name:'');
    assert.deepEqual(await row.allTextContents(),raw?[name]:[]);
    assert.doesNotMatch(await panel.innerHTML(),/A-01|H-0|choices|draft\.|expiresAt|狐狸|主分|辅分/);
    const message=await page.locator('#mq-draft-message').textContent();
    if(raw)assert.equal(message,'选一项，先看介绍。');
    else assert.match(message,/当前地址没有可续答的进度/);
    await snapshot(raw,history);
  };
  await collapsed();
  await lookup('Enter');
  if(raw){
    await page.keyboard.press('Tab');
    assert.ok(await row.evaluate(node=>node===document.activeElement));
  }
  await page.keyboard.press('Escape');
  await collapsed();
  assert.ok(await toggle.evaluate(node=>node===document.activeElement));
  await lookup('Space');
  await toggle.press('Space');
  await collapsed();
  await log({step:'lookup-withdrawn',rows:Number(!!raw),emptyAfterEscape:true,emptyAfterSpace:true,...await snapshot(raw,history)});
  if(!raw)return;
  await lookup('Enter');
  if(phase==='upgrade')await shot('found');
  await row.press('Enter');
  await action('resume-test').waitFor();
  assert.equal(await page.locator('.mq-intro-main h2').innerText(),name);
  assert.match(await page.locator('.mq-resume-count').innerText(),/已答 1 \/ 10 题.*回到第 1 题/);
  assert.equal(await page.locator('[data-option-id]').count(),0);
  assert.equal(new URL(page.url()).pathname,'/candidate/tests/'+id);
  await collapsed();
  await log({step:'lookup-intro',testId:id,rowsAfterOpen:0,...await snapshot(raw,history)});
}

const other={testId:'happiness-source',testName:'你的幸福感来源于什么？',
  version:{content:'happiness-source-p02-r01-content-v1',scoring:versions.scoring,report:'happiness-source-p02-r02-report-v5'},
  winners:[{key:'freedom',name:'探索与选择'},{key:'serenity',name:'安静与舒缓'}]};
async function saveTie(raw,history){
  // By visible option position 112213. H-01-C, H-04-C and H-06-C add 3 each to freedom.
  // H-02-D, H-03-D and H-05-D add 3 each to serenity. Other scores are 3 and 3.
  await page.goto(site.url+'tests/'+other.testId);
  await action('start-test').waitFor();
  await press('start-test');
  const positions='112213',letters='CDDCDC';
  for(let i=0;i<6;i++){
    await idle();
    assert.equal(await draft().isChecked(),false);
    const option=action('select-option').nth(Number(positions[i])-1);
    assert.equal(await option.getAttribute('data-option-id'),'H-0'+(i+1)+'-'+letters[i]);
    await option.press('Enter');
    await press('next-question');
  }
  await action('candidate-save').waitFor();
  const keys=await page.locator('[data-result-key]').evaluateAll(list=>list.map(el=>el.dataset.resultKey));
  assert.deepEqual(keys,['freedom','serenity']);
  for(const key of keys){
    const item=page.locator('[data-result-key="'+key+'"]');
    assert.match(await item.locator('.mq-score-note').innerText(),/(?:^|\D)9\s*分/);
    assert.equal(await item.locator('[data-action=candidate-copy-action]').count(),Number(key==='freedom'));
  }
  const jump=action('candidate-find-action');
  assert.equal(await jump.count(),1);
  assert.equal(await jump.getAttribute('data-winner-key'),'freedom');
  assert.match(await jump.innerText(),/探索与选择/);
  await jump.press('Enter');
  const line=page.locator('[data-result-key=freedom] .mq-action-note > p');
  assert.ok(await line.evaluate(el=>el===document.activeElement));
  assert.match(await line.innerText(),/没试过的做法/);
  await page.keyboard.press('Tab');
  assert.ok(await action('candidate-copy-action').evaluate(el=>el===document.activeElement));
  assert.equal(await page.locator('.mq-copy-action [role=status]').textContent(),'');
  await log({step:'tie-jump',testId:other.testId,keys,score:9,target:'freedom',copyFocused:true,...await snapshot(raw,history)});
  await press('candidate-save');
  await page.getByRole('button',{name:'已保存摘要',exact:true}).waitFor();
  const text=await read(historyKey),rows=JSON.parse(text);
  assert.equal(rows.length,2);
  const completedAt=rows[0].completedAt;
  assert.ok(Number.isFinite(Date.parse(completedAt)));
  assert.deepEqual(rows,[{...other,completedAt},JSON.parse(history)[0]]);
  await log({step:'tie-saved',count:2,originalRowUnchanged:true,...await snapshot(raw,text)});
  return text;
}
async function readTie(raw,history){
  const entry=page.locator('#history-container [data-action=candidate-history][data-record-id=happiness-source]');
  assert.equal(await entry.count(),1);
  await entry.press('Enter');
  const reader=page.locator('.mq-history-reader');
  assert.equal(await reader.locator('h2').innerText(),other.winners.map(w=>w.name).join('、'));
  assert.ok((await reader.innerText()).includes(other.testName));
  await reader.locator('.mq-versions summary').press('Enter');
  const edition=await reader.locator('.mq-versions').innerText();
  for(const value of Object.values(other.version))assert.ok(edition.includes(value));
  assert.equal(await reader.locator('[data-option-id],[data-result-key],.mq-breakdown,[data-action=candidate-copy-action]').count(),0);
  const practices=reader.locator('[data-history-practice]');
  assert.deepEqual(await practices.allTextContents(),other.winners.map(w=>'小行动 · '+w.name));
  const bodies=reader.locator('.mq-practice > p');
  assert.deepEqual(await bodies.allTextContents(),['','']);
  await practices.first().press('Enter');
  assert.match(await bodies.first().innerText(),/为一次散步或休息自己挑/);
  assert.equal(await bodies.nth(1).textContent(),'');
  await practices.nth(1).press('Enter');
  assert.equal(await bodies.first().textContent(),'');
  assert.match(await bodies.nth(1).innerText(),/十分钟慢慢喝杯水/);
  if(phase==='rollback')await shot('tie-history');
  await log({step:'tie-reader',edition:other.version.report,genericActions:2,...await snapshot(raw,history)});
  await press('close-modal');
  await page.locator('#test-modal').waitFor({state:'hidden'});
}
async function resume(mode,raw,history,letter){
  if(mode==='reload')await page.reload();
  else await findDraft(raw,history);
  await action('resume-test').waitFor();
  await snapshot(raw,history);
  await press('resume-test');
  await idle();
  const choice=await selected();
  assert.equal(choice,'A-01-'+letter);
  assert.equal(await page.locator('[data-quiz-current]').innerText(),'1');
  assert.equal(await page.locator('[data-quiz-answered]').innerText(),'1');
  const consent=await draft().isChecked();
  assert.ok(consent);
  await log({step:mode,choice,consent,expiryUnchanged:true,...await snapshot(raw,history)});
}
async function verifySaved(letter,history,from,previous=null){
  await statusIs('本机已保存进度');
  assert.ok(await draft().isChecked());
  assert.equal(await selected(),'A-01-'+letter);
  const raw=await read(draftKey),record=JSON.parse(raw);
  assert.ok(raw&&raw!==previous);
  assert.deepEqual(record.choices,{'A-01':'A-01-'+letter});
  assert.equal(record.questionId,'A-01');
  assert.equal(record.contentVersion,versions.content);
  assert.equal(record.scoringVersion,versions.scoring);
  const day=86400000,now=await page.evaluate(()=>Date.now());
  assert.ok(record.expiresAt>=from+day&&record.expiresAt<=now+day);
  await log({step:'confirmed-save',choice:record.choices['A-01'],consent:true,ttlHours:24,
    status:await status().innerText(),...await snapshot(raw,history)});
  return raw;
}
async function finish(startAt,history){
  for(let q=startAt;q<=sheet.length;q++){
    await idle();
    assert.equal(await draft().isChecked(),startAt===2);
    await choose(q,sheet[q-1]);
    await idle();
    assert.equal(await draft().isChecked(),startAt===2);
    await press('next-question');
  }
  await action('candidate-share').waitFor();
  const result=page.locator('[data-result-key]');
  assert.equal(await result.count(),1);
  assert.equal(await result.getAttribute('data-result-key'),'fox');
  assert.match(await result.locator('.mq-score-note').innerText(),/(?:^|\D)7\s*分/);
  assert.match(await result.locator('.mq-score-note').innerText(),/全部来自\s*5\s*次辅分/);
  assert.equal(await page.locator('[data-draft-clear-warning]').count(),0);
  await log({step:'report',winner:'fox',score:7,...await snapshot(null,history)});
}
async function card(variant,download){
  const include=variant==='role',kind=include?'角色卡':'邀请卡';
  const canvas=page.locator('.mq-share-preview canvas[data-card-variant="'+variant+'"]');
  await canvas.waitFor();
  assert.equal(await action('candidate-share-toggle').isChecked(),include);
  assert.equal(await page.locator('#mq-share-scope').count(),Number(include));
  if(include)assert.match(await page.locator('#mq-share-scope').innerText(),/狐狸/);
  const preview=await canvas.evaluate(el=>({png:el.toDataURL().split(',')[1],label:el.getAttribute('aria-label'),
    fallback:el.hasAttribute('data-card-art-fallback'),width:el.width,height:el.height}));
  assert.equal(preview.fallback,false);
  for(const text of [preview.label,await page.locator('.mq-share-preview figcaption').innerText()]){
    assert.equal(text.includes('狐狸'),include);
    assert.doesNotMatch(text,/A-\d\d-|7 分|主分|辅分|先试另一条路/);
  }
  const digest=sha(Buffer.from(preview.png,'base64'));
  if(!download)return digest;
  expectedDownloads++;
  const [file]=await Promise.all([page.waitForEvent('download'),press('candidate-download')]);
  assert.equal(await file.failure(),null);
  assert.equal(file.suggestedFilename(),'心测-'+kind+'-灵魂动物.png');
  const png=await readFile(await file.path());
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[preview.width,preview.height]);
  assert.equal(sha(png),digest);
  const path=phase+'-'+variant+'.png';
  await writeFile(resolve(out,path),png,{flag:'wx'});
  await log({step:'download',variant,consent:include,preview:digest,download:sha(png),bytes:png.length,file:path,
    name:file.suggestedFilename(),width:preview.width,height:preview.height});
  return digest;
}
async function share(history){
  await press('candidate-share');
  const invite=await card('invite',true);
  await action('candidate-share-toggle').press('Space');
  const role=await card('role',true);
  assert.notEqual(invite,role);
  await action('candidate-share-toggle').press('Space');
  assert.equal(await card('invite',false),invite);
  await press('candidate-share-back');
  await press('candidate-share');
  assert.equal(await card('invite',false),invite);
  await press('candidate-share-back');
  await action('candidate-save').waitFor();
  await log({step:'consent-withdrawn-and-reopened',consent:false,...await snapshot(null,history)});
  return {invite,role};
}
async function run(){
  const {old:prior,next}=releases;
  await prepare(prior);
  await prepare(next);
  assert.notEqual(prior.root,next.root);
  assert.deepEqual([...prior.files.keys()],[...next.files.keys()]);
  const changed=[...prior.files.keys()].filter(path=>prior.files.get(path)!==next.files.get(path));
  assert.deepEqual(changed,changes);
  assert.notEqual(prior.main,next.main);
  const inputs=Object.values(releases).map(r=>({version:r.edition,declaredProduct:r.commit,
    manifest:r.pin,declaredMain:r.main,files:r.files.size}));
  if(dry){
    console.log(JSON.stringify({mode:'files-only',inputs,changed,catalog}));
    return;
  }
  const directory=resolve(await realpath(dirname(resolve(out))),basename(resolve(out)));
  assert.ok(!inside(prior.root,directory)&&!inside(next.root,directory));
  await mkdir(directory,{mode:0o700});
  created=true;
  await log({inputs,changed,catalog});
  process.env.TMPDIR=directory;
  const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
  const executablePath=process.env.MQ_CHROMIUM_EXECUTABLE;
  browser=await pw.chromium.launch({executablePath});
  page=await browser.newPage({viewport,locale:'zh-CN',reducedMotion:'reduce',acceptDownloads:true,serviceWorkers:'block'});
  page.setDefaultTimeout(90000);
  await page.context().route('**/*',route=>{
    if(new URL(route.request().url()).origin===site?.origin)return route.continue();
    errors.push('external-request-blocked');
    return route.abort();
  });
  page.on('pageerror',()=>errors.push('pageerror'));
  page.on('response',r=>{if(!r.ok())errors.push('http-'+r.status());});
  page.on('download',()=>{actualDownloads++;});
  const playwright=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright/package.json').version;
  await log({engine,browser:browser.version(),viewport,playwright,node:process.version,script:sha(await readFile(process.argv[1]))});
  await swap('seed','old',null,null);
  await start();
  await finish(1,null);
  const before=await share(null);
  await press('candidate-save');
  await page.getByRole('button',{name:'已保存摘要'}).waitFor();
  let history=await read(historyKey);
  const rows=JSON.parse(history);
  assert.equal(rows.length,1);
  const [row]=rows;
  assert.ok(Number.isFinite(Date.parse(row.completedAt)));
  assert.deepEqual(row,{testId:id,testName:name,version:versions,winners:[{key:'fox',name:'狐狸'}],completedAt:row.completedAt});
  await log({step:'summary-saved',...await snapshot(null,history)});
  await start();
  await choose(1,'A');
  await snapshot(null,history);
  const initial=await page.evaluate(()=>Date.now());
  await draft().press('Space');
  const old=await verifySaved('A',history,initial);

  await swap('upgrade','next',old,history);
  await inspectHistory(old,history,true);
  await resume('resume-old',old,history,'A');
  // Consent is renewed explicitly to obtain a visible success message for A on this page.
  await draft().press('Space');
  await statusIs('已清除本机草稿');
  assert.equal(await draft().isChecked(),false);
  assert.equal(await selected(),'A-01-A');
  await log({step:'consent-withdrawn',consent:false,...await snapshot(null,history)});
  const again=await page.evaluate(()=>Date.now());
  await draft().press('Space');
  const a=await verifySaved('A',history,again,old);
  // Observe the existing live region. Do not wrap or delay storage, lock calls or image decoding.
  const change=await status().evaluate(el=>{
    const timeline=window.receipts=[];
    new MutationObserver(()=>timeline.push({text:el.innerText,busy:el.closest('.mq-draft')?.getAttribute('aria-busy')==='true'}))
      .observe(el,{childList:true,characterData:true,subtree:true});
    return Date.now();
  });
  await choose(1,'C');
  const edited=await verifySaved('C',history,change,a);
  const receipts=await page.evaluate(()=>window.receipts);
  assert.deepEqual(receipts,[{text:'正在保存本机进度…',busy:true},{text:'本机已保存进度。同一地址可续答 24 小时。',busy:false}]);
  await log({step:'edit-confirmed',receipts});
  await shot('confirmed');
  await resume('reload',edited,history,'C');

  history=await saveTie(edited,history);
  await swap('rollback','old',edited,history);
  await readTie(edited,history);
  await inspectHistory(edited,history);
  await resume('resume-edited',edited,history,'C');
  await shot('resumed');

  await swap('return','next',edited,history);
  await readTie(edited,history);
  await inspectHistory(edited,history,true);
  await resume('resume-edited',edited,history,'C');
  await shot('resumed');
  await press('next-question');
  await finish(2,history);
  await checkHeld('lookup',null,history);
  const after=await share(history);
  assert.deepEqual(after,before);
  await page.goto(site.url+'#history-section');
  await page.locator('#history-container h2').waitFor();
  await inspectHistory(null,history);
  await readTie(null,history);
  await findDraft(null,history);
  assert.equal(actualDownloads,expectedDownloads);
  assert.equal(actualDownloads,4);
  assert.deepEqual(errors,[]);
  assert.deepEqual(heldCases,['upgrade/practice','return/practice','return/lookup']);
  assert.equal(browser.contexts().length,1);
  assert.equal(page.context().pages().length,1);
  await log({result:'pass',firstHistoryRetained:true,tieRetained:true,downloads:actualDownloads,
    cardsIdentical:after,heldCases,errors,...await snapshot(null,history)});
}
try{
  await run();
}catch(error){
  // The public receipt contains no workspace path, URL, raw answer sheet or stack dump.
  const at=error.stack?.match(/rollback\.mjs:(\d+):/u)?.[1];
  const failure={phase,result:'fail',error:error.name,line:at??null,errors};
  if(created)await log(failure);else console.error(JSON.stringify(failure));
  process.exitCode=1;
}finally{
  await browser?.close();
  await site?.close();
}
