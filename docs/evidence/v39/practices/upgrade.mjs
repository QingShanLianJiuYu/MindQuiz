import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir, readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [before, after, engine, output, ...extra] = process.argv.slice(2);
assert.ok(before && after && ['chromium','webkit'].includes(engine) && output && !extra.length,
  'node upgrade.mjs <a9c5c2b root> <new root> chromium|webkit <unused output folder>');
const require = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const pw = require('playwright');
const hash = value => createHash('sha256').update(value).digest('hex');
const log = (event, info) => console.log(JSON.stringify({event,...info}));
const historyKey = 'mindquiz.p02-r01.history';
const viewport = {width:320,height:568};
const oldSha = 'a04c1b7568df0676772e6fac7198989088565fc486c3ab0fb0c1023cf09a4c5d';
const cases = [
  {id:'spirit-animal', revision:2, answers:'CDBADBBCAC', keys:['fox']},
  {id:'happiness-source', revision:1, answers:'AAABBB', keys:['relational','achievement']},
  {id:'communication-style', revision:2, answers:'ABCDAD', keys:['direct']},
];
const [fox, tie, talk] = cases;
async function build(directory) {
  const root=resolve(directory,'a');
  const {startCandidateArtifact}=await import(pathToFileURL(resolve(directory,'source/scripts/serve-candidate-artifact.mjs')));
  const raw=await readFile(resolve(root,'artifact-manifest.json'));
  const manifest=JSON.parse(raw);
  const file=name=>manifest.files.find(f=>f.path===name).sha256;
  return {hash:hash(raw),manifest,file,start:port=>startCandidateArtifact({root,port}),
    content:async()=>import(pathToFileURL(resolve(root,'js/productContent.js')))};
}
const older=await build(before), newer=await build(after);
assert.equal(older.hash,oldSha);
assert.notEqual(newer.file('js/productStorage.js'),older.file('js/productStorage.js'));
const allowed=new Set([...Object.keys(older.manifest.routes),...older.manifest.files.map(f=>'/'+f.path)]);
const entry=(page,fixture)=>page.locator('#history-section [data-record-id="'+fixture.id+'"]');
const act=(page,name)=>page.locator('[data-action="'+name+'"]');
const read=page=>page.evaluate(key=>localStorage.getItem(key),historyKey);
const checkStorage=async(page,expected,ops=[])=>{
  const state=await page.evaluate(()=>({local:{...localStorage},session:{...sessionStorage},writes:window.storageCalls}));
  assert.deepEqual(state.local,expected===null?{}:{[historyKey]:expected});
  assert.deepEqual(state.session,{});
  assert.deepEqual(state.writes,ops);
};
const write=[['setItem',historyKey]];
async function visible(locator,describe) {
  await locator.scrollIntoViewIfNeeded();
  const m=await locator.evaluate(el=>{
    const box=el.getBoundingClientRect();
    const range=document.createRange();
    range.selectNodeContents(el);
    const lines=[...range.getClientRects()].filter(r=>r.width && r.height);
    const contains=(x,y)=>el.contains(document.elementFromPoint(x,y));
    return {top:box.top,bottom:box.bottom,left:box.left,right:box.right,width:box.width,height:box.height,
      font:getComputedStyle(el).fontSize,root:getComputedStyle(document.documentElement).fontSize,
      lineCount:lines.length,visibleLines:lines.filter(r=>r.left>=-0.5&&r.right<=innerWidth+0.5&&
        r.top>=-0.5&&r.bottom<=innerHeight+0.5&&contains(r.left+r.width/2,r.top+r.height/2)).length,
      center:contains(box.left+box.width/2,box.top+box.height/2),
      overflow:[document.documentElement,document.querySelector('#modal-content'),el].map(n=>n.scrollWidth-n.clientWidth),
      viewport:[innerWidth,innerHeight]};
  });
  assert.deepEqual(m.viewport,[320,568]);
  assert.ok(m.left>=-0.5 && m.top>=-0.5 && m.right<=320.5 && m.bottom<=568.5 &&
    m.center && m.overflow.every(n=>n<=1) && m.visibleLines===m.lineCount && m.lineCount>0,describe+' '+JSON.stringify(m));
  return m;
}
await mkdir(output);
const browser=await pw[engine].launch({executablePath:engine==='webkit'?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE});
log('environment',{engine,version:browser.version(),playwright:require('playwright/package.json').version,node:process.version,
  oldManifest:older.hash,newManifest:newer.hash,viewport,network:'loopback GET, same port after restart, no response substitution'});
async function session(scale) {
  const errors=[], requests=[], blocked=[];
  const dir=resolve(output,String(scale));
  await mkdir(dir);
  const shot=async(page,label)=>page.screenshot({path:resolve(dir,label+'.png')});
  const site=await older.start(0);
  let server=site;
  const {origin,url}=site, port=Number(new URL(origin).port);
  const historyUrl=url+'#history-section';
  const context=await browser.newContext({locale:'zh-CN',reducedMotion:'reduce',viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  context.setDefaultTimeout(8000);
  context.on('weberror',e=>errors.push(e.error().message));
  await context.route('**/*', route=>{
    const r=route.request(), u=new URL(r.url());
    if(r.method()==='GET' && u.origin===origin && allowed.has(u.pathname) && !u.search && r.postData()===null) {
      requests.push(u.pathname);
      return route.continue();
    }
    blocked.push({method:r.method(),origin:u.origin,path:u.pathname});
    return route.abort();
  });
  await context.addInitScript(webKitLarge=>{
    if(webKitLarge) document.addEventListener('DOMContentLoaded',()=>{document.documentElement.style.fontSize='200%';});
    window.storageCalls=[];
    for(const method of ['setItem','removeItem','clear']){
      const native=Storage.prototype[method];
      Storage.prototype[method]=function(...args){
        window.storageCalls.push([method,args[0]]);
        return Reflect.apply(native,this,args);
      };
    }
    window.historyChanges=[];
    window.addEventListener('storage',e=>window.historyChanges.push(e.key));
  },scale===200 && engine==='webkit');
  const tab=async()=>{
    const page=await context.newPage();
    if(scale===200 && engine==='chromium') {
      const cdp=await context.newCDPSession(page);
      await cdp.send('Page.setFontSizes',{fontSizes:{standard:32}});
    }
    page.on('dialog',async d=>{errors.push('Unexpected dialog: '+d.message());await d.dismiss();});
    page.on('websocket',()=>errors.push('Unexpected WebSocket'));
    return page;
  };
  async function openHistory(page,edition,bytes) {
    const source=page.waitForResponse(r=>r.url()===origin+'/js/productStorage.js');
    if (page.url() === historyUrl) await page.reload();
    else await page.goto(historyUrl);
    const supplied=hash(await (await source).body());
    assert.equal(supplied,edition.file('js/productStorage.js'));
    await entry(page,fox).waitFor();
    assert.equal(page.url(),historyUrl);
    assert.equal(await act(page,'candidate-history').count(),3);
    assert.equal(await page.locator('#history-section small').filter({hasText:'摘要与小行动'}).count(),3);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).fontSize),scale===200?'32px':'16px');
    await checkStorage(page,bytes);
    log('list',{scale,origin,storageModule:supplied,rawSha256:hash(bytes),rows:3});
  }
  async function inspect(page,fixture,label,bytes,keepOpen=false) {
    await page.bringToFront();
    const target=entry(page,fixture);
    const listBox=await visible(target,label+'-entry');
    await target.tap();
    const reader=page.locator('.mq-history-reader');
    await reader.waitFor();
    const summary=reader.locator('.mq-versions summary');
    await summary.press('Enter');
    const versionText=await reader.locator('.mq-versions p').innerText();
    assert.ok(Object.values(fixture.version).every(part=>versionText.includes(part)));
    assert.ok(!versionText.includes(fixture.next));
    await summary.press('Enter');
    const buttons=reader.locator('[data-history-practice]');
    assert.equal(await buttons.count(),fixture.practices.length);
    const found=[];
    for(const [i,expected] of fixture.practices.entries()){
      const button=buttons.nth(i);
      assert.equal(await button.getAttribute('aria-expanded'),'false');
      assert.ok((await button.innerText()).includes(expected.name));
      const buttonBox=await visible(button,label+'-practice-button');
      await button.tap();
      const text=reader.locator('.mq-practice p:visible');
      await text.waitFor();
      assert.equal(await text.innerText(),expected.action);
      assert.equal(await button.getAttribute('aria-expanded'),'true');
      const textBox=await visible(text,label+'-practice-text');
      await shot(page,label+'-'+fixture.id+'-'+expected.key);
      await checkStorage(page,bytes);
      found.push({key:expected.key,name:expected.name,action:expected.action,buttonBox,textBox});
    }
    log('read',{scale,label,id:fixture.id,version:fixture.version.report,versionText,listBox,found,unchanged:hash(bytes),writes:[]});
    if(!keepOpen){
      await act(page,'close-modal').first().press('Enter');
      await reader.waitFor({state:'hidden'});
    }
  }
  try {
    const previous=await older.content();
    const main=await tab();
    let raw=null;
    for(const item of cases) {
      const bank=previous.getCandidateTest(item.id);
      item.version=bank.versions;
      assert.equal(bank.versions.report,item.id+'-p02-r02-report-v'+item.revision);
      item.next=item.id+'-p02-r02-report-v'+(item.revision+1);
      item.practices=item.keys.map(key=>({key,name:bank.results[key].name,action:bank.results[key].action}));
      const prior=raw===null?[]:JSON.parse(raw);
      await main.goto(url+'tests/'+item.id+'/');
      await act(main,'start-test').press('Enter');
      assert.equal(await act(main,'candidate-draft').isChecked(),false);
      for(const letter of item.answers) {
        await main.locator('#modal-content [data-option-id$="-'+letter+'"]').press('Enter');
        await act(main,'next-question').press('Enter');
      }
      const save=act(main,'candidate-save');
      await save.waitFor();
      assert.deepEqual(await main.locator('[data-result-key]').evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),item.keys);
      await checkStorage(main,raw);
      await save.press('Enter');
      await save.filter({hasText:'已保存摘要'}).waitFor();
      raw=await read(main);
      const [record,...rest]=JSON.parse(raw);
      assert.deepEqual(rest,prior);
      assert.deepEqual(record,{testId:item.id,testName:bank.name,version:bank.versions,
        completedAt:record.completedAt,winners:item.practices.map(({key,name})=>({key,name}))});
      assert.ok(Number.isFinite(Date.parse(record.completedAt)));
      await checkStorage(main,raw,write);
      log('saved',{scale,id:item.id,version:record.version.report,winners:record.winners,rows:rest.length+1,sha256:hash(raw)});
    }
    await openHistory(main,older,raw);
    for(const fixture of cases) await inspect(main,fixture,'old',raw);
    await server.close();
    server=null;
    server=await newer.start(port);
    assert.equal(server.origin,origin);
    const now=await newer.content();
    for(const fixture of cases){
      const previousTest=previous.getCandidateTest(fixture.id);
      const currentTest=now.getCandidateTest(fixture.id);
      assert.deepEqual(currentTest.versions,{...fixture.version,report:fixture.next});
      assert.deepEqual(currentTest.questions,previousTest.questions);
      const actions=t=>Object.keys(t.results).sort().map(key=>[key,t.results[key].name,t.results[key].action]);
      assert.deepEqual(actions(previousTest),actions(currentTest));
      log('source',{scale,id:fixture.id,old:fixture.version.report,new:fixture.next,
        identicalQuestions:true,identicalPractices:actions(previousTest).length,practiceSha256:hash(JSON.stringify(actions(previousTest)))});
    }
    await openHistory(main,newer,raw);
    await shot(main,'new-list');
    for (const fixture of [fox,talk,tie]) await inspect(main,fixture,'new',raw,fixture===tie);
    const peer=await tab(), remover=await tab();
    await openHistory(peer,newer,raw);
    await openHistory(remover,newer,raw);
    await inspect(peer,fox,'peer',raw,true);
    await remover.bringToFront();
    const row=remover.locator('#history-section li').filter({has:remover.locator('[data-record-id="'+fox.id+'"]')});
    const remove=row.locator('[data-action="candidate-remove-one"]');
    await visible(remove,'remove');
    await remove.tap();
    const confirmation=act(remover,'candidate-remove-confirm');
    await confirmation.waitFor();
    assert.match(await remover.locator('#mq-remove-question').innerText(),/狐狸/);
    await visible(confirmation,'confirm');
    await shot(remover,'confirm');
    await checkStorage(remover,raw);
    await confirmation.tap();
    const receipt=remover.locator('#history-section [role=status]');
    await receipt.filter({hasText:'已移除'}).waitFor();
    await visible(receipt,'receipt');
    await shot(remover,'removed');
    const next=JSON.stringify(JSON.parse(raw).filter(item=>item.testId!==fox.id));
    await checkStorage(remover,next,write);
    await peer.bringToFront();
    const expired=peer.locator('.mq-history-reader h2[role=status]');
    await expired.waitFor();
    assert.match(await expired.innerText(),/其他页面清除/);
    assert.equal(await peer.locator('.mq-history-reader .mq-practices').count(),0);
    await visible(expired,'withdrawn');
    await shot(peer,'withdrawn');
    await main.bringToFront();
    await entry(main,fox).waitFor({state:'detached'});
    const unaffected=main.locator('.mq-practice p:visible');
    assert.equal(await unaffected.innerText(),tie.practices.at(-1).action);
    await visible(unaffected,'unrelated tie advice');
    await shot(main,'unaffected');
    for(const page of [main,peer]) {
      await checkStorage(page,next);
      assert.deepEqual(await page.evaluate(()=>window.historyChanges),[historyKey]);
      assert.equal(await act(page,'candidate-history').count(),2);
    }
    assert.deepEqual(await context.cookies(),[]);
    assert.deepEqual(errors,[]);
    assert.deepEqual(blocked,[]);
    log('pass',{scale,origin,original:hash(raw),remaining:hash(next),rows:JSON.parse(next).map(x=>x.testId),
      receipt:await receipt.innerText(),peer:await expired.innerText(),stillOpen:await unaffected.innerText(),
      requests:requests.length,paths:[...new Set(requests)].sort(),blocked,errors,readOnlyTabs:2});
  } finally {
    await context.close();
    await server?.close();
  }
}
try {
  for(const scale of [100,200]) await session(scale);
} finally {
  await browser.close();
}
