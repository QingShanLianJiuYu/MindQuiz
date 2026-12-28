// Node 22, two unpacked five-item builds (v4 and v5). No browser or real storage.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [before, after, mode, ...extra] = process.argv.slice(2);
assert.ok(before && after && !extra.length && [undefined,'--require-source'].includes(mode),
  'node check.mjs OLD_FIVE NEW_FIVE [--require-source]');
const citations = mode ? {cited:0, absent:0, tied:0, byQuestion:{}, samples:{}} : undefined;
const hash = data => createHash('sha256').update(data).digest('hex');
const id = 'happiness-source';
async function open(root, revision) {
  const meta = readFileSync(resolve(root, 'artifact-manifest.json'));
  const { files, testIds } = JSON.parse(meta);
  assert.equal(testIds.length, 5);
  const names = new Set();
  for (const f of files) {
    const bytes = readFileSync(resolve(root, f.path));
    assert.equal(bytes.length, f.bytes);
    assert.equal(hash(bytes), f.sha256, f.path);
    names.add(f.path);
  }
  const api = {};
  for (const name of ['tests','productContent','productView','productStorage','productShare']) {
    const path = 'js/' + name + '.js';
    assert.ok(names.has(path));
    Object.assign(api, await import(pathToFileURL(resolve(root, path))));
  }
  const t = api.getCandidateTest(id);
  assert.equal(t.versions.report, id + '-p02-r02-report-v' + revision);
  const cover = 'assets/p02-r02/everyday.webp';
  assert.ok(names.has(cover));
  const normal = fields => {
    assert.equal(fields.imageUrl,pathToFileURL(resolve(root,cover)).href);
    return {...fields,imageUrl:cover};
  };
  return { ...api, t, normal, coverHash:hash(readFileSync(resolve(root,cover))), manifest: hash(meta) };
}
const a = await open(before, 4), b = await open(after, 5);
const qs = a.t.questions, keys = Object.keys(a.t.results);
assert.deepEqual(qs, b.t.questions);
assert.equal(qs.length, 6);
assert.ok(qs.every(q => q.options.length === 4));
assert.deepEqual(keys, Object.keys(b.t.results));
assert.deepEqual({ ...a.t.versions, report:b.t.versions.report }, b.t.versions);
assert.equal(a.coverHash,b.coverHash);
const invite = a.normal(a.candidateCardFields(a.t, null));
assert.equal(invite.variant, 'invite');
assert.deepEqual(invite.items, []);
const counts = { sheets:0, winners:0, ties:0, wishes:0, secondaryRecall:0, noRecallRelational:0,
  personalEntries:0, personalSheets:0, multiplePersonal:0, headingMismatch:0 };
const classes = {}, conflicts = [], examples = {};
const store = new Map();
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: k => store.get(k) ?? null, setItem: (k,v) => store.set(k,v)
}});
const practices = (test, names) => names.map(({key,name}) => ({name,action:test.results[key].action}));
const hits = (html,key) => [...html.matchAll(new RegExp('data-'+key+'="([^"]+)"','g'))].map(m=>m[1]);
function run(api, digits, rank, top) {
  const { t } = api, engine = new api.TestEngine();
  engine.startTest(t);
  digits.forEach((v,i) => assert.ok(engine.selectAnswer(i, v)));
  const result = engine.calculateResult();
  assert.deepEqual(result.allScores.map(row=>[row.key,row.score]), rank);
  const report = api.buildCandidateReport(t, result, engine.answers);
  assert.deepEqual(report.winners.map(w=>w.key), top);
  assert.equal(report.near, undefined);
  const view = {dataset:{},querySelectorAll:()=>[]};
  api.renderCandidateResult(t, report, view);
  const html = view.innerHTML;
  assert.deepEqual(hits(html,'result-key'), top);
  assert.deepEqual(hits(html,'winner-key'), top.length>1 ? top : []);
  for (const consent of [false,true]) assert.deepEqual(api.normal(api.candidateCardFields(t,report,consent)), invite);
  store.clear();
  assert.ok(api.saveCandidateReport(t, report));
  assert.equal(store.size, 1);
  const [record,...extra] = JSON.parse(store.values().next().value);
  assert.ok(!extra.length && Number.isFinite(Date.parse(record.completedAt)));
  const names = top.map(key=>({key,name:t.results[key].name}));
  assert.deepEqual(record, {testId:id,testName:t.name,version:t.versions,winners:names,completedAt:record.completedAt});
  assert.deepEqual(api.candidateHistoryPractices(record,t), practices(t,names));
  return { report, html, record, scores:result.allScores };
}
for (let i=0; i<4**6; i++) {
  const digits = [...i.toString(4).padStart(6,'0')].map(Number);
  const code = digits.map(n=>n+1).join('');
  const options = digits.map((n,j)=>qs[j].options[n]);
  const rank = keys.map(k=>[k,options.reduce((s,o)=>s+(o.scores[k]||0),0)]).sort((x,y)=>y[1]-x[1]);
  const top = rank.filter(row=>row[1]===rank[0][1]).map(row=>row[0]);
  const old = run(a,digits,rank,top), next = run(b,digits,rank,top);
  assert.deepEqual(old.scores,next.scores);
  for (const rev of [1,2,3,4]) {
    const r = {...old.record, version:{...old.record.version, report:id+'-p02-r02-report-v'+rev}};
    const actions = a.candidateHistoryPractices(r,a.t);
    assert.deepEqual(actions,practices(a.t,r.winners));
    assert.deepEqual(b.candidateHistoryPractices(r,b.t),actions);
  }
  assert.ok(!b.hasCandidateSummary(next.report,{records:[old.record]}));
  counts.sheets++;
  if (top.length>1) counts.ties++;
  let personal = 0, cited = 0;
  assert.doesNotMatch(old.html,/data-decision-source/);
  for (const [j,w] of next.report.winners.entries()) {
    counts.winners++;
    const prior = old.report.winners[j], key = w.key;
    const { action,example,personalAction,decisionFrom,...other } = w;
    assert.deepEqual(other, (({action,example,...rest})=>rest)(prior), code);
    const rows = options.flatMap((o,k)=>o.scores[key] ? [{
      questionId:qs[k].id,optionId:o.id,text:o.text,weight:o.scores[key],
      primary:o.scores[key]===Math.max(...Object.values(o.scores)),questionNumber:k+1
    }]:[]).sort((x,y)=>y.weight-x.weight);
    assert.deepEqual(w.basis.contributions, rows, code);
    const primary = rows.filter(r=>r.primary).map(r=>r.optionId);
    const shown = rows.slice(0,2).map(r=>r.optionId);
    assert.deepEqual(w.evidence.map(r=>r.optionId),shown);
    const past = rows.filter(r=>[1,5,6].includes(r.questionNumber));
    const noRecall = !past.some(r=>r.primary);
    assert.equal(!!w.preferenceOnly,past.length===0);
    assert.equal(!!w.secondaryRecall,noRecall && past.length>0);
    counts.wishes += Number(!!w.preferenceOnly);
    counts.secondaryRecall += Number(!!w.secondaryRecall);
    const entry = html=>html.split('data-result-key="'+key+'"')[1].split('</article>')[0];
    const card = entry(next.html);
    assert.deepEqual(hits(card,'option-id'),shown);
    const block = (html,k)=>html.split('data-report-block="'+k+'">')[1].split('</section>')[0];
    assert.equal(block(card,'evidence'),block(entry(old.html),'evidence'));
    // Recompute from selected source options, independent of decisionFrom.
    const agency = options.filter(o=>['H-04-C','H-05-C','H-06-C'].includes(o.id) &&
      o.scores.freedom===Math.max(...Object.values(o.scores)));
    const source = citations && key==='freedom' && !agency.some(o=>shown.includes(o.id))
      ? agency[0] : undefined;
    assert.equal((card.match(/data-decision-source/g)||[]).length,Number(!!source),code);
    if (source) {
      const number=options.indexOf(source)+1;
      assert.equal(decisionFrom,qs[number-1].id,code);
      assert.equal(source.scores.freedom,3);
      const line='第 '+number+' 题也选了「'+source.text+'」，主分 +'+source.scores.freedom+'。';
      const raw=block(card,'example').match(/<\/h4>\s*<span [^>]*data-decision-source>([^<]*)<\/span>\s*<p>/)?.[1];
      assert.equal(raw?.replaceAll('&quot;','"'),line,code);
      cited++;
      citations.cited++;
      citations.tied+=Number(top.length>1);
      citations.byQuestion[number]=(citations.byQuestion[number]||0)+1;
      if (!citations.samples[number] || code==='143113')
        citations.samples[number]={code,shown,option:source.id,line};
    } else {
      assert.equal(decisionFrom,undefined,code);
      if(citations) citations.absent++;
    }
    const heading=block(card,'example').match(/<h4>([^<]+)<\/h4>/)[1];
    assert.ok(block(card,'example').includes('<p>'+example+'</p>'));
    assert.ok(block(card,'action').includes('<p>'+action+'</p>'));
    if (noRecall) {
      assert.match(heading,/想象/);
      assert.match(example,/想象/);
      assert.doesNotMatch(example+action,/回想|回看|过去两周|再试一次/);
      assert.ok(card.includes('mq-preference-note'));
    }
    if (/回看|回想/.test(heading) && /^想象/.test(example)) {
      counts.headingMismatch++;
      if (!conflicts.length || ['143112','214223','143113'].includes(code)) conflicts.push({code,key,heading,example});
    }
    const special = key==='freedom' || (key==='relational' && noRecall);
    assert.equal(!!personalAction, special);
    assert.equal(special, action!==b.t.results[key].action);
    assert.equal((card.match(/data-action="candidate-copy-action"/g)||[]).length,Number(special));
    if (special) personal++;
    if (key==='relational' && noRecall) counts.noRecallRelational++;
    if (key==='freedom') {
      // Use selected stable option IDs. H-02-A gives only an incidental point.
      const fresh = primary.some(x=>['H-01-C','H-02-C','H-03-C'].includes(x));
      const choice = primary.some(x=>['H-04-C','H-05-C','H-06-C'].includes(x));
      assert.ok(fresh || choice);
      assert.equal(/没试过/.test(action), fresh,code);
      assert.equal(/自己决定/.test(action), choice,code);
      const kind = fresh ? (choice ? 'mixed':'novelty'):'agency';
      const bucket = classes[kind] ??= {count:0,singlePrimary:0,tied:0,hiddenType:0,chatSecondary:0,example,action};
      assert.equal(example,bucket.example);
      assert.equal(action,bucket.action);
      bucket.count++;
      if (primary.length===1) bucket.singlePrimary++;
      if (top.length>1) bucket.tied++;
      if (kind==='mixed' && shown.every(x=>['H-01-C','H-02-C','H-03-C'].includes(x))) bucket.hiddenType++;
      if (rows.some(r=>r.optionId==='H-02-A' && !r.primary)) bucket.chatSecondary++;
    }
    if (['143112','214223','143113','134121','344134'].includes(code))
      (examples[code]??=[]).push({key,score:rank[0][1],primary,shown,heading,action});
  }
  assert.equal((next.html.match(/data-decision-source/g)||[]).length,cited,code);
  assert.equal(next.html.includes('历史只显示通用建议'), personal>0);
  counts.personalEntries+=personal;
  counts.personalSheets+=Number(personal>0);
  counts.multiplePersonal+=Number(personal>1);
}
assert.equal(new Set(Object.values(classes).map(row=>row.example)).size,3);
if (citations) {
  assert.equal(citations.cited,classes.mixed.hiddenType);
  assert.equal(citations.cited,370);
  assert.equal(citations.cited+citations.absent,counts.winners);
}
console.log(JSON.stringify({before:a.manifest,after:b.manifest,questions:hash(JSON.stringify(qs)),
  counts,classes,examples,conflicts,citations},null,2));
if (conflicts.length) process.exitCode=1;
