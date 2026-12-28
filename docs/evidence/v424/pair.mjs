// Run from the matching source checkout. Use a fresh output directory.
// node pair.mjs FIVE OUT chromium v2 > before.jsonl
// node pair.mjs FIVE OUT webkit v3 > after.jsonl
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact,out,engine='chromium',edition,source='.',...extra]=process.argv.slice(2);
assert(artifact && out && ['chromium','webkit'].includes(engine) && ['v2','v3'].includes(edition) && !extra.length,
  'node pair.mjs FIVE_OR_V32 NEW_OUT chromium|webkit v2|v3 [SOURCE]');
const old=edition==='v2', root=resolve(artifact), internal=existsSync(resolve(root,'internal-manifest.json'));
const manifest=await readFile(resolve(root,internal?'internal-manifest.json':'artifact-manifest.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const scripts=name=>import(pathToFileURL(resolve(source,'scripts',name+'.mjs')));
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const viewport={width:375,height:812};
const log=record=>console.log(JSON.stringify(record));

// Screen positions and manual counts from the team contract in docs/CONTENT.md.
// A..E denote stable suffixes. Do not take expected values from JS in the artifact.
const order=['ABCDE','CDEAB','EABCD','BCDEA','DEABC'];
const keys=['framing','alternatives','verification','coordination','handoff'];
const names=['明确议题','提出备选','核实信息','协调需求','落实交接'];
const vectors=[
  ['11335','ACBDC','11210'],['15421','ABCCD','11210'],
  ['31224','CCACB','11300'],['31215','CCABC','11300'],
  ['11111','ACEBD','11111'],['14253','AAAAA','50000'],
];
const generic=[
  '下次碰头前写一句「今天想定下的是___」，请同伴确认有没有需要改的地方。',
  '写下两条都能尝试的路线，各补一行「先要准备什么」，请小组先比较一项差别。',
  '挑一条会影响下一步的说法，记入「有出处」或「待核对」。需要核对时，再给它写一个复查时间。',
  '问一位受影响的成员「现在还等谁确认哪件事？」记下需求、对接人和当前状态。',
  '把一项已经同意的事项记成「交付内容｜谁接收｜何时确认收到」，请接收方看一眼。',
];
const directed={
  'T-01-C':/场地|场馆|使用条件/,'T-02-C':/工具|人数|几人/,'T-03-C':/通知|地点|时间/,
  'T-04-C':/页码|原书|引用|引文/,'T-05-C':/库存|清点|清单|物资|数量/,
  'T-05-A':/清单|物资|够用/,
};
const versions={content:'meeting-role-p03-r01-content-v1',scoring:'meeting-role-p03-r01-scoring-v1',
  report:'meeting-role-p03-r01-report-'+edition};
const byId=new Map(),reports={};
const keyFor=code=>keys['ABCDE'.indexOf(code)];
const nameOf=k=>names[keys.indexOf(k)];
const idFor=(i,suffix)=>'T-0'+(i+1)+'-'+suffix;
const hint=(id,line)=>{
  assert(line.trim());
  if(old)return;
  if(directed[id])assert.match(line,directed[id],id+' '+line);
  const prior=byId.get(id);
  if(prior)assert.equal(line,prior,id);
  byId.set(id,line);
};
const readSummary=page=>page.evaluate(()=>localStorage.getItem('mindquiz.p02-r01.history'));

async function scenario(page,digits,suffixes,scoreText){
  const modal=page.locator('#modal-content');
  const press=a=>modal.locator('[data-action="'+a+'"]').press('Enter');
  const shots={};
  async function shot(card,tag){
    // Preserve mobile width. Expand only the capture height if the card would
    // be clipped inside the scrollable quiz panel. Record any such height.
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    const h=Math.ceil((await card.boundingBox()).height)+120;
    const height=Math.max(h,viewport.height);
    if(height>viewport.height)await page.setViewportSize({...viewport,height});
    await card.screenshot({path:resolve(out,digits+'-'+tag+'.png'),animations:'disabled'});
    if(height>viewport.height)await page.setViewportSize(viewport);
    shots[tag]=height;
  }
  const start=await page.goto(catalog+'tests/meeting-role');
  assert.equal(start.status(),200);
  await press('start-test');
  const chosen=[];
  for(const [i,d] of [...digits].entries()){
    const options=modal.locator('[data-action="select-option"]');
    await options.first().waitFor();
    const rows=await options.evaluateAll(nodes=>nodes.map(n=>({
      id:n.dataset.optionId,text:n.textContent.trim(),position:+n.dataset.optionIndex+1
    })));
    assert.deepEqual(rows.map(o=>o.id),[...order[i]].map(s=>idFor(i,s)),digits);
    assert.deepEqual(rows.map(o=>o.position),[1,2,3,4,5]);
    const option=options.nth(+d-1),picked=rows[+d-1];
    assert.equal(picked.id,idFor(i,suffixes[i]));assert(picked.text);
    await option.press('Enter');
    assert.equal(await option.getAttribute('aria-pressed'),'true');
    chosen.push({...picked,q:i+1,key:keyFor(suffixes[i])});
    await press('next-question');
  }
  const scores=keys.map(k=>chosen.filter(x=>x.key===k).length);
  assert.equal(scores.join(''),scoreText);
  const top=Math.max(...scores),winners=keys.filter((k,i)=>scores[i]===top);
  const near=winners.length===1?keys.filter((k,i)=>scores[i]===top-1 && scores[i]>0):[];
  const cards=modal.locator('[data-result-key],[data-near-key]');
  await cards.first().waitFor();
  assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey??n.dataset.nearKey)),[...winners,...near]);
  assert((await modal.locator('.mq-versions').textContent()).includes(versions.report));
  const report=reports[digits]={digits,suffixes,scores,chosen:chosen.map(({id,text})=>({id,text})),winners,near,cards:[],shots};
  for(const k of [...winners,...near]){
    const other=near.includes(k),card=modal.locator('[data-'+(other?'near':'result')+'-key="'+k+'"]');
    const basis=chosen.filter(row=>row.key===k),ids=basis.map(row=>row.id);
    const summary=await card.evaluate(node=>({
      score:node.querySelector(node.hasAttribute('data-near-key')?'h4':'.mq-score-note').textContent,
      shown:[...node.querySelectorAll('li[data-option-id]')].map(row=>[row.dataset.optionId,row.querySelector('strong').textContent]),
      all:[...node.querySelectorAll('.mq-breakdown li')].map(row=>[row.querySelector('small').textContent,
        row.querySelector('b').textContent,row.querySelector('span').textContent]),
      menu:[...node.querySelectorAll('select option')].map(x=>x.value),
      copies:node.querySelectorAll('[data-action=candidate-copy-action]').length
    }));
    assert.equal(summary.score,other?nameOf(k)+' · '+ids.length+' 分':'5 题中选了 '+ids.length+' 次，共 '+ids.length+' 分。');
    assert.deepEqual(summary.shown,basis.slice(0,2).map(x=>[x.id,x.text]));
    assert.deepEqual(summary.all,basis.map(x=>['第 '+x.q+' 题','+1 分',x.text]));
    const switchable=!old && !other && ids.length>1;
    assert.deepEqual(summary.menu,switchable?ids:[]);
    assert.equal(await card.locator('select').count(),Number(switchable));
    assert.equal(summary.copies,Number(!old&&!other));
    const entry={key:k,score:summary.score,ids,shown:summary.shown.map(x=>x[0]),menu:summary.menu};
    report.cards.push(entry);
    const genericLine=generic[keys.indexOf(k)];
    if(other){
      entry.action=await card.locator(':scope > p').first().innerText();
      assert.equal(entry.action===genericLine,old);
      hint(ids[0],entry.action);
      if(digits==='11335' && k==='alternatives')await shot(card,'near');
      continue;
    }
    const state=()=>card.evaluate(n=>{
      const cue=n.querySelector('[data-practice-choice]');
      return {id:n.querySelector('select')?.value??null,
        heading:n.querySelector('[data-report-block=example] h4').textContent,
        example:n.querySelector('[data-report-block=example] p').textContent,
        action:n.querySelector('[data-report-block=action] p').textContent,
        cue:cue&&!cue.hidden?cue.textContent:''};
    });
    const first=entry.initial=await state();
    assert.equal(first.action===genericLine,old);
    assert.equal(first.id,switchable?ids[0]:null);
    assert.equal(first.cue,'');assert(first.example.trim());
    hint(ids[0],first.action);
    if(k==='verification'||digits==='14253')await shot(card,k);
    const steps=entry.changes=[];
    if(!switchable)continue;
    const picker=card.locator('select');
    for(let i=1;i<ids.length;i++){
      await picker.selectOption({value:ids[i]});
      const next=await state();
      assert.equal(next.id,ids[i]);assert.notEqual(next.action,first.action);assert.notEqual(next.example,first.example);
      hint(ids[i],next.action);
      const expected=i<2?'':'第 '+basis[i].q+' 题你选了「'+basis[i].text.replace(/。$/,'')+'」。';
      assert.equal(next.cue,expected);
      if(i>=2)assert(await card.locator('[data-practice-choice]').isVisible());
      steps.push(next);
    }
    await shot(card,'last');
  }
  assert.equal(await modal.evaluate(n=>n.scrollWidth<=n.clientWidth),true);
  assert.equal(await readSummary(page),null);
  if(!old)assert.match(await modal.locator('.mq-report-tools').innerText(),/通用建议/);
  await press('candidate-save');
  await modal.getByRole('button',{name:'已保存摘要'}).waitFor();
  const receipt=await modal.locator('.mq-report-tools [role=status]').innerText();
  assert.match(receipt,/已保存结果摘要/);
  if(!old)assert.match(receipt,/通用建议/);
  for(const w of report.cards.filter(x=>x.initial)){
    const last=w.changes.at(-1)??w.initial;
    assert.equal(await modal.locator('[data-result-key="'+w.key+'"] [data-report-block=action] p').innerText(),last.action);
  }
  const raw=await readSummary(page),records=JSON.parse(raw);assert.equal(records.length,1);
  const {completedAt,...saved}=records[0];
  assert(Number.isFinite(Date.parse(completedAt)));
  assert.deepEqual(saved,{testId:'meeting-role',testName:'团队协作时，你愿意先做什么？',
    winners:winners.map(key=>({key,name:nameOf(key)})),version:versions});
  await page.goto(catalog+'#history-section');
  await page.locator('[data-action=candidate-history][data-record-id=meeting-role]').press('Enter');
  const reader=modal.locator('.mq-history-reader');
  await reader.waitFor();
  const buttons=reader.locator('[data-history-practice]');
  assert.equal(await buttons.count(),winners.length);
  assert.equal(await reader.locator('select,[data-result-key],.mq-evidence-list,.mq-breakdown').count(),0);
  const practice={};
  for(const [index,k] of winners.entries()){
    await buttons.nth(index).press('Enter');
    const line=await reader.locator('.mq-practice p:visible').innerText();
    assert.equal(line,generic[keys.indexOf(k)]);
    practice[k]=line;
  }
  if(digits==='11335')await shot(reader.locator('.mq-practices'),'generic');
  assert.equal(await readSummary(page)===raw,true);
  report.summary={receipt,fields:Object.keys(records[0]).sort(),version:saved.version,winners:saved.winners,practice};
  log(report);
}

await mkdir(resolve(out));
const site=internal?(await (await scripts('serve-internal-candidate')).startInternalCandidate(root,{profile:'v32'})):
  (await (await scripts('serve-candidate-artifact')).startCandidateArtifact({root}));
const catalog=site.origin+'/candidate/';
let browser;
try {
  browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
  log({engine,version:browser.version(),edition,profile:internal?'v32':'five',digest:sha(manifest),viewport,keys});
  for(const item of vectors){
    const context=await browser.newContext({viewport,locale:'zh-CN',reducedMotion:'reduce'});
    const errors=[];
    try {
      const page=await context.newPage();
      page.setDefaultTimeout(60000);
      page.on('pageerror',e=>errors.push(e.name));
      await scenario(page,...item);
      assert.deepEqual(errors,[]);
    } finally {await context.close();}
  }
  const [quantity,text,book,stock]=vectors.slice(0,4).map(([digits])=>reports[digits].cards[0]);
  assert(quantity.ids.every(id=>!text.ids.includes(id)));
  assert.equal(quantity.initial.action===text.initial.action,old);
  assert.equal(quantity.initial.example===text.initial.example,old);
  assert.deepEqual(book.shown,stock.shown);
  assert.notDeepEqual(book.ids,stock.ids);
  assert.deepEqual(book.initial,stock.initial);
  if(!old){
    assert.notEqual(book.changes.at(-1).action,stock.changes.at(-1).action);
    assert.equal(new Set(byId.values()).size,byId.size);
  }
  log({passed:vectors.length,disjointSameInitial:quantity.initial.action===text.initial.action,
    sameFirstTwoDifferentLast:book.ids.at(-1)!==stock.ids.at(-1),
    sameLastAction:(book.changes.at(-1)??book.initial).action===(stock.changes.at(-1)??stock.initial).action,
    checkedPersonalActions:byId.size});
} finally {
  await browser?.close();
  await site.close();
}
