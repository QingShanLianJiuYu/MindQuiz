// Node 22+, Playwright 1.56.1. One fresh page per real attempt, sized three ways on the same report.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, appendFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact,source,out,mode,...rest]=process.argv.slice(2);
assert(artifact && source && out && !rest.length && ['baseline','verify'].includes(mode),'node read.mjs FIVE SOURCE OUT baseline|verify');
const root=resolve(artifact), internal=existsSync(resolve(root,'internal-manifest.json'));
const digest=createHash('sha256').update(await readFile(resolve(root,internal?'internal-manifest.json':'artifact-manifest.json'))).digest('hex');
const require=createRequire(process.env.QA_BROWSER_DIR?resolve(process.env.QA_BROWSER_DIR,'package.json'):import.meta.url);
const {chromium,webkit}=require('playwright'), engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium;
const executablePath=engine===webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE;
const scripts=pathToFileURL(resolve(source,'scripts')+'/');
const profiles=[['narrow',320,568,100],['desktop',1366,860,100],['large',320,568,200]];
const original='历史只显示通用建议。本次建议可单独复制。';
const explore='愿意的话，自己决定给哪件日常小事换个没试过的做法。只改一项，随时可以停。';
const friends='如果愿意，这周可以给想联系的人发一句问候，告诉对方有空再回就好。';
const calm='如果今天有余力，可以留十分钟慢慢喝杯水或听一首歌。也可以先不安排。';
const names={freedom:'探索与选择',relational:'连接与陪伴',serenity:'安静与舒缓',
  familiar:'和熟悉的人待一会儿',solo:'先留一点自己的时间',handoff:'落实交接',framing:'明确议题',alternatives:'提出备选',verification:'核实信息'};
// Independent frozen answer positions, IDs, winner scores and action texts. Near rows are one point below the winner.
const cases=[
  ['112213','CDDCDC',9,{freedom:explore,serenity:calm},['freedom']],
  ['111122','CDBACA',7,{relational:friends,freedom:explore},['freedom']],
  ['114121','CDAACB',7,{relational:'如果愿意，给想聊天的人留一句「哪天有空，聊聊近况吗？」不急着定时间。',freedom:explore},['relational','freedom']],
  ['111112','CDBADA',8,{relational:friends,serenity:calm},[]],
  ['1111112','AAAAAAB',3,{familiar:'有半小时空档时，给朋友发句「我想下楼走走，要不要一起？」对方不方便就改天。'},['familiar'],
   {solo:'散场时先找个清静的角落坐几分钟。等周围的声音慢慢远了，再动身。'},
   ['SR-07-B','想有人陪时，问问熟人「要不要一起坐坐？我们各自看会儿书也行」。']],
  ['11112','ACEBE',2,{handoff:'约一次活动介绍交稿「我在___前把初稿交给___复核，想请你先看___。这个时间来得及吗？」'},['handoff'],
   {framing:'为旧书交换做准备时，碰头前写下「旧书提前收，还是当天带来换？」请同伴确认，这是不是明天要定的问题。',
    alternatives:'为读书分享的同一段试讲两次，一次先读原文，一次先提问。请同伴说说哪一种更容易跟上。',
    verification:'清点能用的工具，填一行「工具___套，示范能容纳___人，分组能同时试做___人」。没数过的先标「待核对」。'},
   ['T-05-E','和接手人约好「物资清单放在___，请在___前确认收到。若打不开，就在这里告诉我。」']]
];
function mockClipboard() {
  const data=window.copyProbe={writes:[],forbidden:[]};
  const mock={async writeText(value){data.writes.push(value);}};
  for(const method of ['write','read','readText']) Object.defineProperty(mock,method,{get(){
    data.forbidden.push(method); throw new Error('forbidden clipboard method');
  }});
  Object.defineProperty(navigator,'clipboard',{get:()=>mock});
  window.addEventListener('copy',event=>{event.preventDefault();data.forbidden.push('native copy');},true);
}
await mkdir(out);
const log=async row=>{
  const text=JSON.stringify(row);
  await appendFile(resolve(out,'record.jsonl'),text+'\n');
  console.log(text);
};
const site=internal ? await (await import(new URL('serve-internal-candidate.mjs',scripts))).startInternalCandidate(root,{profile:'v32'})
  : await (await import(new URL('serve-candidate-artifact.mjs',scripts))).startCandidateArtifact({root});
let browser;
async function metrics(node,focus=false) {
  const box=await node.evaluate(el=>{
    const r=el.getBoundingClientRect(),m=document.querySelector('#modal-content'), mr=m.getBoundingClientRect();
    const range=document.createRange(); range.selectNodeContents(el);
    const lines=[...range.getClientRects()].filter(b=>b.width&&b.height);
    const lo=Math.max(0,mr.top),hi=Math.min(innerHeight,mr.bottom);
    const rect=[r.left,r.top,r.width,r.height].map(v=>Math.round(v));
    return {rect,lines:new Set(lines.map(b=>Math.round(b.top))).size,focus:document.activeElement===el,
      start:r.top>=lo-1&&r.top<hi, fits:r.height<=hi-lo-2, end:r.bottom<=hi+1,
      overflow:m.scrollWidth>m.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1||
        el.scrollWidth>el.clientWidth+1||lines.some(b=>b.left< -1||b.right>innerWidth+1)};
  });
  assert(box.lines && !box.overflow && box.start && (!box.fits||box.end) && (!focus||box.focus),JSON.stringify(box));
  return box;
}
async function run([code,letters,score,expected,copyable,near={},switchTo]) {
  const [id,prefix]=({5:['meeting-role','T'],6:['happiness-source','H'],7:['ei-person','SR']})[code.length];
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:320,height:568},reducedMotion:'reduce'});
  page.setDefaultTimeout(45000);
  const errors=[],writes=[],picked=[];
  page.on('pageerror',e=>errors.push(e.message));
  const modal=page.locator('#modal-content'),entry=k=>modal.locator('[data-result-key="'+k+'"]');
  const line=k=>entry(k).locator('.mq-action-note p').first(),copy=k=>entry(k).locator('[data-action=candidate-copy-action]');
  const tools=modal.locator('.mq-report-tools'),hint=tools.locator(':scope > p.mq-hint');
  const jump=hint.locator('button[data-action=candidate-find-action][data-winner-key]');
  const btn=name=>modal.locator('[data-action="'+name+'"]');
  const checkWrites=async()=>assert.deepEqual(await page.evaluate(()=>window.copyProbe),{writes,forbidden:[]});
  const winners=Object.keys(expected),other=Object.keys(near);
  const named=mode==='verify' && (other.length||copyable.length<winners.length)?copyable:[];
  let current=code;
  const shot=stage=>page.screenshot({path:resolve(out,current+'-'+stage+'.png')});
  try {
    await page.addInitScript(mockClipboard);
    await page.goto(site.origin+'/candidate/tests/'+id);
    await btn('start-test').press('Enter');
    for(const [i,n] of [...code].entries()) {
      const choice=modal.locator('[data-option-index="'+(n-1)+'"]');
      await choice.press('Enter');
      assert.equal(await choice.getAttribute('aria-pressed'),'true');
      picked.push(await choice.getAttribute('data-option-id'));
      assert.equal(picked[i],prefix+'-0'+(i+1)+'-'+letters[i]);
      await btn('next-question').press('Enter');
    }
    await tools.waitFor();
    assert.deepEqual(await modal.locator('[data-result-key]').evaluateAll(rows=>rows.map(w=>w.dataset.resultKey)),winners);
    assert.deepEqual(await modal.locator('[data-near-key]').evaluateAll(rows=>rows.map(w=>w.dataset.nearKey)),other);
    for(const k of winners) {
      assert.equal(await line(k).innerText(),expected[k]);
      assert.match(await entry(k).locator('.mq-score-note').innerText(),new RegExp('(?:的 |共 )'+score+' 分'));
      assert.equal(await copy(k).count(),Number(copyable.includes(k)));
      if(copyable.includes(k)) assert.equal(await copy(k).getAttribute('aria-label'),'复制这条建议 · '+names[k]);
    }
    for(const k of other) {
      const item=modal.locator('[data-near-key="'+k+'"]');
      assert.equal(await item.locator('h4').innerText(),names[k]+' · '+(score-1)+' 分');
      assert.equal(await item.locator(':scope > p').innerText(),near[k]);
    }
    assert.equal(await btn('candidate-copy-action').count(),copyable.length);
    await log({event:'answers',id,code,picked,score,expected,copyable,near});
    for(const [profile,width,height,font] of profiles) {
      current=code+'-'+profile;
      await page.setViewportSize({width,height});
      await page.evaluate(async pct=>{document.documentElement.style.fontSize=pct+'%';await document.fonts.ready;},font);
      const switched=switchTo && profile==='large';
      const actual={...expected};
      if(switched) {
        const pick=entry(winners[0]).locator('select');
        await pick.selectOption(switchTo[0]);
        assert.equal(await pick.inputValue(),switchTo[0]);
        actual[winners[0]]=switchTo[1];
        assert.equal(await line(winners[0]).innerText(),switchTo[1]);
      }
      const share=tools.locator('[data-action=candidate-share]');
      await share.focus();
      await share.evaluate(b=>b.scrollIntoView({block:'end',behavior:'instant'}));
      if(named.length) await page.keyboard.press('Shift+Tab');
      await shot('tools');
      assert.equal(await hint.count(),Number(copyable.length>0));
      const wording=copyable.length?await hint.innerText():'';
      if(!named.length) assert.equal(wording,copyable.length?original:'');
      else assert.match(wording,/通用建议/);
      assert.deepEqual(await jump.evaluateAll(nodes=>nodes.map(n=>n.dataset.winnerKey)),named);
      assert.equal(await btn('candidate-find-action').count(),named.length);
      const prompt=copyable.length?await metrics(hint):null;
      await checkWrites();
      const result={event:'report',id,code,profile,width,height,font,wording,prompt,switched:switched?switchTo[0]:null};
      if(named.length) {
        const key=named[0];
        const label=await jump.innerText();
        assert(label.includes(names[key]),label);
        for(const k of [...winners,...other]) if(!named.includes(k)) assert(!label.includes(names[k]));
        result.link=await metrics(jump,true);
        await page.keyboard.press('Enter');
        await shot('target');
        assert.equal(await line(key).getAttribute('tabindex'),'-1');
        assert.equal(await line(key).innerText(),actual[key]);
        result.target=await metrics(line(key),true);
        await checkWrites();
        await page.keyboard.press('Tab');
        result.copy=await metrics(copy(key),true);
        await checkWrites();
      }
      for(const k of copyable) {
        if(!named.length) await copy(k).focus();
        await page.keyboard.press('Enter');
        await entry(k).locator('.mq-action-note [role=status]').filter({hasText:'已复制'}).waitFor();
        writes.push(actual[k]);
        await checkWrites();
      }
      if(named.length) await shot('copied');
      if(switched) assert.equal(await entry(winners[0]).locator('select').inputValue(),switchTo[0]);
      for(const k of winners) assert.equal(await line(k).innerText(),actual[k]);
      assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
      assert.deepEqual(errors,[]);
      await log({...result,jumpTargets:named,copied:copyable.map(k=>actual[k]),writes:writes.length});
    }
  } catch(error) {
    await shot('failure').catch(()=>{});
    await log({event:'failure',current,message:error.message.slice(0,500),errors});
    throw error;
  } finally {await page.close();}
}
try {
  browser=await engine.launch({executablePath});
  await log({event:'setup',mode,engine:engine.name(),version:browser.version(),digest,internal,profiles});
  for(const row of cases) await run(row);
  await log({event:'pass',attempts:cases.length,layouts:cases.length*profiles.length});
} finally {await browser?.close();await site.close();}
