import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [src,root,...ids]=process.argv.slice(2);
const manifest=readFileSync(resolve(root,'artifact-manifest.json'));
const load=file=>import(pathToFileURL(resolve(root,'js',file)));
const {getCandidateTest,buildCandidateReport}=await load('productContent.js');
const {TestEngine}=await load('tests.js');
const output={commit:execFileSync('git',['-C',src,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),manifest:createHash('sha256').update(manifest).digest('hex'),node:process.version,tests:{}};
const check=(b)=>{if(!b)throw Error('Cross-check failed');};
const seq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const make=()=>({sole:0,tie:0,aheadByOne:0,examples:{}});
for (const id of ids.length?ids:JSON.parse(manifest).testIds){
  const test=getCandidateTest(id);
  const {questions,results}=test, keys=Object.keys(results), count=questions.length;
  const engine=new TestEngine(), picked=[], screen=[], totals=Object.fromEntries(keys.map(k=>[k,0]));
  const info=output.tests[id]={versions:test.versions,answers:0,sole:0,tied:0,highestEntries:0,nearEntries:0,primary:0,secondary:0,onlySecondary:0,smallestPrimary:count};
  if(id==='happiness-source'){
    info.patterns={};
    for(const key of keys)info.patterns[key]=Object.fromEntries(['all','onlyPreferences','onlyRecollections','recollectionsOnlySecondary','preferencesOnlySecondary','onlySecondaryPreferencesNoRecall','onlySecondaryRecollectionsNoPreference','H01D','H01DSoleRecall'].map(n=>[n,make()]));
    info.recalledBySecondary={};info.preferencesBySecondary={};
    info.byCombination={};
    info.special={};
  }
  if(id==='spirit-animal') info.joint={A10PrimaryEntries:0,A10OnlyPrimaryEntries:0,samePrimaryMultipleWinners:0,samePrimaryOnlyMultipleWinners:0,samples:[]};
  function visit(i){
    if(i!==count){
      for(const [index,option] of questions[i].options.entries()){
        picked[i]=option;screen[i]=index+1;
        for(const key in option.scores)totals[key]+=option.scores[key];
        visit(i+1);
        for(const key in option.scores)totals[key]-=option.scores[key];
      }
      return;
    }
    info.answers++;
    engine.startTest(test);
    for(let j=0;j<count;j++)check(engine.selectAnswer(j,screen[j]-1));
    const result=engine.calculateResult();
    check(result.allScores.length===keys.length&&result.allScores.every(row=>totals[row.key]===row.score));
    const report=buildCandidateReport(test,result,engine.answers);
    const max=Math.max(...keys.map(k=>totals[k]));
    const highest=keys.filter(k=>totals[k]===max);
    const near=keys.filter(k=>test.nearScoreGap===1&&highest.length===1&&max-totals[k]===1);
    check(seq(highest,report.winners.map(w=>w.key)));
    check(seq(near,(report.near||[]).map(w=>w.key)));
    info[highest.length>1?'tied':'sole']++;
    let shared=0,only=0;
    const selected=(k)=>picked.map((o,n)=>({id:o.id,text:o.text,n:n+1,w:o.scores[k]||0,main:!Object.values(o.scores).some(w=>w>o.scores[k])})).filter(r=>r.w>0).sort((a,b)=>b.w-a.w);
    for(const w of [...report.winners,...(report.near||[])]){
      const k=w.key,isNear=near.includes(k), rows=selected(k), primary=rows.filter(r=>r.main).length;
      check(w.basis.score===totals[k]&&w.basis.primary===primary&&w.basis.contributions.length===rows.length);
      check(w.basis.contributions.every(({questionNumber,questionId,optionId,text,weight,primary},j)=>{
        const r=rows[j];return questionNumber===r.n&&questionId===questions[r.n-1].id&&optionId===r.id&&text===r.text&&weight===r.w&&primary===r.main;
      }));
      check(w.evidence.length===Math.min(2,rows.length)&&new Set(w.evidence.map(e=>e.optionId)).size===w.evidence.length);
      check(w.evidence.every(e=>rows.some(r=>e.optionId===r.id&&e.questionId===questions[r.n-1].id&&e.text===r.text&&e.weight===r.w)));
      if(primary)check(w.evidence.some(e=>rows.some(r=>r.main&&e.optionId===r.id)));
      if(isNear){info.nearEntries++;continue;}
      info.highestEntries++;
      info.primary+=primary;info.secondary+=rows.length-primary;
      if(!primary)info.onlySecondary++;
      info.smallestPrimary=Math.min(info.smallestPrimary,primary);
      if(info.joint&&rows.some(r=>r.n===10&&r.main)){
        shared++;info.joint.A10PrimaryEntries++;
        if(primary===1){only++;info.joint.A10OnlyPrimaryEntries++;}
      }
      if(!info.patterns)continue;
      const recall=rows.filter(r=>[1,5,6].includes(r.n)),pref=rows.filter(r=>[2,3,4].includes(r.n));
      check(Boolean(w.preferenceOnly)===!recall.length);
      const byKey=info.patterns[k];
      const spec={screen:screen.join(''),letters:picked.map(o=>o.letter).join(''),scores:{...totals},key:k};
      const margin=max-Math.max(...keys.filter(o=>o!==k).map(o=>totals[o]));
      function add(bucket) {
        const state=margin>0?'sole':'tie';
        bucket[state]++;
        bucket.examples[state]??=spec;
        if(margin===1){bucket.aheadByOne++;bucket.examples.aheadByOne??=spec;}
      }
      add(byKey.all);
      const type=set=>!set.length?'none':set.some(r=>r.main)?'primary':'secondary';
      const group=type(recall)+'/'+type(pref);
      const matrix=info.byCombination[k]??={};
      matrix[group]=(matrix[group]||0)+1;
      if(!recall.length)add(byKey.onlyPreferences);
      if(!pref.length)add(byKey.onlyRecollections);
      for(const [subset,part,index] of [[recall,'recollectionsOnlySecondary',info.recalledBySecondary],[pref,'preferencesOnlySecondary',info.preferencesBySecondary]]){
        if(type(subset)!=='secondary')continue;
        add(byKey[part]);
        for(const r of subset) add(index[r.id+' -> '+k]??=make());
      }
      if(!recall.length&&type(pref)==='secondary')add(byKey.onlySecondaryPreferencesNoRecall);
      if(!pref.length&&type(recall)==='secondary')add(byKey.onlySecondaryRecollectionsNoPreference);
      if(k==='relational'&&picked[0].id==='H-01-D'){
        add(byKey.H01D);
        if(recall.length===1)add(byKey.H01DSoleRecall);
      }
      if(['332121','232121','334421','314121','134121'].includes(spec.screen)){
        const {questionId,optionId}=w.evidence[0];
        (info.special[spec.screen]??=[]).push({...spec,optionIds:picked.map(o=>o.id),rows,preferenceOnly:!!w.preferenceOnly});
      }
    }
    if(shared>=2)info.joint.samePrimaryMultipleWinners++;
    if(only>=2){
      info.joint.samePrimaryOnlyMultipleWinners++;
      if(info.joint.samples.length<2) info.joint.samples.push({screen:screen.join(''),letters:picked.map(o=>o.letter).join(''),scores:{...totals},highest});
    }
  }
  visit(0);
  assert.equal(info.answers,questions.reduce((n,q)=>n*q.options.length,1));
}
console.log(JSON.stringify(output,null,2));
