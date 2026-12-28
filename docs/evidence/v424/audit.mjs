// Independent review, no DOM, no storage and no user records.
// node audit.mjs FIVE_OR_SOURCE v2|v3 > audit.json
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// docs/CONTENT.md, "情境与位置合同" and "评分、报告与独立验证".
// Transposed by hand. Each string states the 1-based screen position of
// one direction at questions 1..5. Never infer expectations from the bank.
const matrix = {
  framing: '14253', alternatives: '25314', verification: '31425',
  coordination: '42531', handoff: '53142',
};
const letters='ABCDE', keys=Object.keys(matrix);
const subjects=['旧书','新手','社区','读书','物资'];
// Independent text anchors identify each option, not a proposed final wording.
// Rows are questions and columns are in stable A..E order, not display order.
const anchors = [
  [/碰头.*问题/,/摆放.*差别/,/场地.*条件/,/腾出.*时间/,/准备工作.*反馈/],
  [/新手.*学会/,/第三种.*示范/,/工具.*几人/,/各自顾虑/,/记录.*发给谁/],
  [/回答.*问题/,/内容顺序/,/通知.*时间.*地点/,/报名.*接待/,/初稿.*复核/],
  [/共同定下/,/两种呈现/,/原书.*页码/,/材料.*提供/,/接收.*何时/],
  [/够用.*标准/,/缺货.*替换/,/数量.*库存/,/接手.*配合/,/清单.*确认收到/],
];
// Human review targets for the working note that can be taken away.
// A lexical hit is a review aid, not an automated semantic verdict. A standalone
// near action has no example, so its subject must also be understandable alone.
const tasks = [
  [['本次碰头要定的事',/碰头|旧书|交换|见面/],['两种摆法的一处差别',/摆|布局|摊位/],
   ['场地的使用限制',/场地|场馆|使用条件/],['各人可用的时段',/时间|时段|几点|有空/],['认领内容和反馈时间',/反馈|回报|回音|汇报/]],
  [['新手应学会的步骤',/新手|学会/],['示范与试做的第三方案',/示范|试做|新手/],
   ['工具与可参加人数',/工具|人数|几人/],['带教方与场地方的顾虑',/顾虑|担心|布置|带新手/],['记录发给谁和发送时间',/发|记录/]],
  [['这一页要回答的问题',/页面|这页|这一页|介绍|读者/],['两种内容顺序',/顺序|先写|开头|先放|先后/],
   ['原通知中的时间和地点',/通知|时间|地点/],['报名与接待方各要读者先看到什么',/报名|接待|读者/],['初稿复核人和交付时间',/稿|复核/]],
  [['同步进度时共同确定的事',/同步|分享|进度|读书/],['同一段的两种展示方式',/讲|呈现|展示|分享|读书|段/],
   ['引文的出处和页码',/页码|原书|引用|引文/],['材料由谁先提供',/材料|资料/],['分享段落交给谁和何时交',/段|分享|读书/]],
  [['物资清单够用的标准',/清单|物资|够用/],['缺货时替换组合',/缺货|替换|替代|备用/],
   ['清单数量和实物库存',/库存|清点|清单|物资|数量/],['接手前还需要哪项配合',/配合|接手|清单|物资/],['清单交到哪里及何时确认',/清单|物资/]],
];
const checks = {
  '11335':['ACBDC','11210'], '15421':['ABCCD','11210'],
  '11111':['ACEBD','11111'], '22222':['BDACE','11111'], '33333':['CEBDA','11111'],
  '44444':['DACEB','11111'], '55555':['EBDAC','11111'], '14253':['AAAAA','50000'],
  '31224':['CCACB','11300'], '31215':['CCABC','11300'],
};
function expected(digits) {
  const labels=[...digits].map((d,i)=>keys.find(k=>matrix[k][i]===d));
  const byKey=Object.fromEntries(keys.map((k,n)=>[k,labels.flatMap((key,i)=>k===key?[{
    id:'T-0'+(i+1)+'-'+letters[n], question:i+1, position:Number(digits[i])
  }]:[])]));
  const scores=keys.map(k=>byKey[k].length), high=Math.max(...scores);
  const winners=keys.filter(k=>byKey[k].length===high);
  const near=winners.length===1?keys.filter(k=>byKey[k].length>0 && byKey[k].length===high-1):[];
  const codes=labels.map(k=>letters[keys.indexOf(k)]).join('');
  if(checks[digits])assert.deepEqual([codes,scores.join('')],checks[digits],digits);
  return {byKey,codes,scores,winners,near};
}
const [dir,revision]=process.argv.slice(2);
assert(dir && ['v2','v3'].includes(revision),'node audit.mjs FIVE_OR_SOURCE v2|v3');
const base=resolve(dir), old=revision==='v2';
const read=f=>readFileSync(resolve(base,f));
const hash=x=>createHash('sha256').update(x).digest('hex');
const manifest='artifact-manifest.json';
const out={manifest:null,matrix,checks};
if(existsSync(resolve(base,manifest))){
  const file=read(manifest), {files}=JSON.parse(file);
  for(const row of files){
    const b=read(row.path);
    assert.equal(b.length,row.bytes,row.path);assert.equal(hash(b),row.sha256,row.path);
  }
  out.manifest={sha256:hash(file),checkedEntries:files.length};
}
const hashes=()=>Object.fromEntries(['tests','productContent','productTeamContent','productView']
  .map(f=>[f,hash(read('js/'+f+'.js'))]));
out.files=hashes();
const load=f=>import(pathToFileURL(resolve(base,'js',f+'.js')));
const {TestEngine}=await load('tests');
const {getCandidateTest,buildCandidateReport}=await load('productContent');
const {renderCandidateResult}=await load('productView');
const bank=getCandidateTest('meeting-role');
assert.deepEqual(bank.versions,{
  content:'meeting-role-p03-r01-content-v1',scoring:'meeting-role-p03-r01-scoring-v1',
  report:'meeting-role-p03-r01-report-'+revision
});
out.versions=bank.versions;
assert.equal(bank.questions.length,5);
const options=out.options={};
for(const [i,q] of bank.questions.entries()){
  assert.equal(q.id,'T-0'+(i+1));assert.equal(q.options.length,5);assert(q.question.includes(subjects[i]));
  for(const [j,k] of keys.entries()){
    const position=Number(matrix[k][i]), id=q.id+'-'+letters[j];
    const actual=q.options[position-1];
    assert.equal(actual.id,id);assert.deepEqual(actual.scores,{[k]:1});
    assert.match(actual.text,anchors[i][j],id);
    options[id]={position,key:k,text:actual.text};
  }
}
assert.equal(Object.keys(options).length,25);
const inc=(obj,k,n=1)=>obj[k]=(obj[k]??0)+n;
const answers=out.answers={}, cards=out.cards={}, verification=out.verification={};
const samples=out.samples={}, defaults=new Map(), groups=new Map(), singletons=new Set(), entries=new Map();
function addGroup(key,row) {
  if(!groups.has(key))groups.set(key,new Map());
  const g=groups.get(key);
  const id=row.contributors;
  if(g.has(id)){
    const existing=g.get(id);
    assert.equal(existing.advice,row.advice);
    assert.equal(existing.compact,row.compact);
    assert.equal(existing.menu,row.menu);
    existing.count++;
  }else g.set(id,{...row,count:1});
}
const stripDetails=article=>article.replace(/<details\b[\s\S]*?<\/details>/g,'');
const visibleText=html=>html.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const block=(article,name)=>article.split('data-report-block="'+name+'">')[1].split('</section>')[0].match(/<p[^>]*>([^<]+)<\/p>/)[1];

for(let n=0;n<3125;n++){
  const digits=[...n.toString(5).padStart(5,'0')].map(x=>+x+1).join('');
  const {byKey,codes,scores,winners,near}=expected(digits);
  const role=winners.length>1?'tie'+winners.length:'single';
  inc(answers,role!=='single'?role:near.length?'near'+near.length:'clear');
  const e=new TestEngine();e.startTest(bank);
  for(let q=4;q>=0;q--)assert(e.selectAnswer(q,Number(digits[q])-1));
  const result=e.calculateResult();
  assert.deepEqual(Object.fromEntries(result.allScores.map(r=>[r.key,r.score])),Object.fromEntries(keys.map((k,i)=>[k,scores[i]])),digits);
  const report=buildCandidateReport(bank,result,e.answers);
  assert.deepEqual(report.winners.map(x=>x.key),winners,digits);
  assert.deepEqual((report.near??[]).map(x=>x.key),near,digits);
  const box={dataset:{},querySelectorAll:()=>[]};
  renderCandidateResult(bank,report,box);
  const html=[...box.innerHTML.matchAll(/<article[^>]*data-(result|near)-key="([^"]+)">[\s\S]*?<\/article>/g)];
  assert.deepEqual(html.map(m=>m[2]),[...winners,...near]);
  if(checks[digits])samples[digits]={codes,scores,winners,near,cards:[],outsideDetails:hash(stripDetails(box.innerHTML))};
  for(const [index,item] of [...report.winners,...report.near??[]].entries()) {
    const k=item.key, isNear=near.includes(k), rank=isNear?'near':role;
    const [article,tag]=html[index];assert.equal(tag,isNear?'near':'result');
    const expectedRows=byKey[k], ids=expectedRows.map(r=>r.id);
    const q=expectedRows.map(r=>r.question).join('');
    const stats=cards[rank]??={};inc(stats,'total');inc(stats,'support'+ids.length);
    assert(item.basis.counted);assert.equal(item.basis.score,ids.length);
    assert.deepEqual(item.basis.contributions.map(x=>[x.optionId,x.questionNumber,x.text,x.weight]),
      expectedRows.map(r=>[r.id,r.question,options[r.id].text,1]));
    assert.deepEqual(item.evidence.map(r=>r.optionId),ids.slice(0,2));
    const visible=[...article.matchAll(/<li data-option-id="([^"]+)">\s*<strong>([^<]+)<\/strong>/g)].map(m=>[m[1],m[2]]);
    assert.deepEqual(visible,ids.slice(0,2).map(id=>[id,options[id].text]));
    const breakdown=[...article.matchAll(/<small>第 (\d+) 题<\/small><b>\+1 分<\/b><\/div><span>([^<]+)<\/span>/g)].map(m=>[Number(m[1]),m[2]]);
    assert.deepEqual(breakdown,expectedRows.map(r=>[r.question,options[r.id].text]));
    if(ids.length>2){inc(stats,'beyondTwoCards');inc(stats,'beyondTwoChoices',ids.length-2);}
    if(/^([1-5])\1{4}$/.test(digits))singletons.add(ids[0]);
    const action=isNear?article.match(/<p>([^<]+)<\/p>/)[1]:block(article,'action');
    const example=isNear?'':block(article,'example');
    assert.equal(action,visibleText(item.action));if(!isNear)assert.equal(example,visibleText(item.example));
    if(/^([1-5])\1{4}$/.test(digits)) {
      const id=ids[0], [target,cue]=tasks[expectedRows[0].question-1][keys.indexOf(k)];
      assert(!defaults.has(id));
      defaults.set(id,{digits,target,subjectTermInAction:cue.test(action)});
    }
    const picker=[...article.matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)].map(m=>m[1]);
    const lines=Object.values(item).find(x=>Array.isArray(x) && x[0]?.optionId && x[0]?.action)??[];
    if(old){
      assert.equal(lines.length,0);assert.deepEqual(picker,[]);
    }else{
      assert(item.personalAction);
      assert.deepEqual(lines.map(x=>x.optionId),ids);
      assert.equal(lines[0].action,item.action);assert.equal(lines[0].example,item.example);
      if(!isNear)assert(article.includes('data-action="candidate-copy-action"'));
      assert.deepEqual(picker,isNear || ids.length===1?[]:ids);
      for(const [i,line] of lines.entries()){
        assert.equal(line.questionNumber,expectedRows[i].question);
        assert(line.topic && line.action && line.example);
        const info={topic:line.topic,example:line.example,action:line.action};
        if(entries.has(ids[i]))assert.deepEqual(entries.get(ids[i]),info);
        else entries.set(ids[i],info);
      }
    }
    if(k==='verification'){
      const onlyQuantities=/^[25]+$/.test(q), onlyTexts=/^[34]+$/.test(q);
      const field=verification[rank]??={};
      inc(field,'total');
      if(onlyQuantities)inc(field,'onlyToolsOrInventory');
      if(onlyTexts)inc(field,'onlyNoticeOrPage');
      if(!q.includes('3'))inc(field,'noNoticeChoice');
      if(q==='25')inc(field,'bothToolsAndInventory');
      if(q==='34')inc(field,'bothNoticeAndPage');
      if(!q.includes('3') && /通知原件/.test(example))inc(field,'noticeExampleWithoutNoticeChoice');
      if(onlyQuantities && !/工具|人数|几人|库存|清点|数量|物资|清单/.test(action))inc(field,'quantityOnlyNoQuantityTermInAction');
    }
    addGroup([rank,k,scores.join('')].join('/'),{
      contributors:q,advice:JSON.stringify([example,action]),compact:hash(stripDetails(article)),menu:picker.join(',')
    });
    if(samples[digits])samples[digits].cards.push({key:k,rank,ids,shown:ids.slice(0,2),picker,example,action});
  }
}
assert.deepEqual(answers,{clear:705,near1:200,near3:1200,tie2:900,tie5:120});
assert.equal(singletons.size,25);assert.equal(defaults.size,25);
out.oneSource=Object.fromEntries([...defaults.entries()].sort());
out.sameCollapsedReport31224And31215=samples['31224'].outsideDetails===samples['31215'].outsideDetails;
assert.equal(out.sameCollapsedReport31224And31215,old);
assert.equal(Object.keys(samples).length,Object.keys(checks).length);
assert.deepEqual(hashes(),out.files);
// Unordered answer pairs, per direction. Hold all 5 scores fixed, not just
// the top score. Cards on tied and near paths can overlap across directions.
const pairStats=out.unorderedPairsPerDirection={};
for(const [group,variants] of groups) {
  const [rank,key]=group.split('/');
  const totals=pairStats[key]??={};
  const bucket=totals[rank]??={};
  const all=[...variants.values()];
  for(const [i,a] of all.entries()) for(const b of all.slice(i+1)) {
    const count=a.count*b.count, alpha=a.contributors, beta=b.contributors;
    inc(bucket,'differentSourceQuestions',count);
    if([...alpha].every(q=>!beta.includes(q))){
      inc(bucket,'disjointSources',count);
      if(a.advice===b.advice)inc(bucket,'disjointSameDefault',count);
      if(key==='verification' && [alpha,beta].sort().join('/')==='25/34')inc(bucket,'toolsAndInventoryVsNoticeAndPage',count);
    }
    if(alpha.slice(0,2)===beta.slice(0,2)){
      inc(bucket,'sameFirstTwo',count);
      if(a.compact===b.compact)inc(bucket,'sameMarkupOutsideDetails',count);
      if(a.menu!==b.menu)inc(bucket,'distinctMenus',count);
    }
  }
}
for(const k of keys)assert.deepEqual(pairStats[k].single.disjointSources,2160);
if(old){
  assert.equal(verification.single.bothToolsAndInventory,24);
  assert.equal(pairStats.verification.single.toolsAndInventoryVsNoticeAndPage,144);
  assert.equal(samples['11335'].cards[0].action,samples['15421'].cards[0].action);
  assert.equal(samples['11335'].cards[0].example,samples['15421'].cards[0].example);
}else{
  assert.equal(entries.size,25);
  assert.equal(new Set([...entries.values()].map(x=>x.action)).size,25);
  out.practice=Object.fromEntries([...entries.entries()].sort());
  assert.match(entries.get('T-02-C').action,/工具|人数|几人|人手/);
  assert.match(entries.get('T-03-C').action,/通知|地点|时间/);
  assert.match(entries.get('T-04-C').action,/页码|原书|引用/);
  assert.match(entries.get('T-05-C').action,/库存|清点|清单|物资|数量/);
}
console.log(JSON.stringify(out,null,2));
