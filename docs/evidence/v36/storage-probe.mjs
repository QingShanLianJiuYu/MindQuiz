import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const source=resolve(process.argv[2]);
const mod=name=>import(pathToFileURL(resolve(source,'js',name+'.js')));
const {getCandidateTest}=await mod('productContent');
const {saveCandidateReport,readCandidateHistory,removeCandidateSummaries}=await mod('productStorage');
const test=getCandidateTest('spirit-animal');
const report={testId:test.id,winners:[{key:'fox',name:'狐狸'}],version:test.versions};
const fox={...report,testName:test.name,completedAt:'2026-12-01T12:23:00Z'};
let data=null,changes=0;
globalThis.localStorage={getItem:()=>data,setItem:(_,v)=>{data=v;changes++},removeItem:()=>{data=null;changes++}};
const wrong={testId:'old',unknown:true};
const tests=[
 ['hidden row, save',[wrong],()=>saveCandidateReport(test,report)],
 ['valid with hidden, replace',[fox,wrong],()=>saveCandidateReport(test,report)],
 ['partial list, clear',[fox,wrong],()=>removeCandidateSummaries(readCandidateHistory({forClear:true}).raw ?? null)],
 ['malformed result',[fox],()=>saveCandidateReport(test,{...report,winners:[{}]})],
 ['already full',Array.from({length:30},(_,i)=>({...fox,testId:'old-'+i})),()=>saveCandidateReport(test,report)],
 ['stale list',[fox,{...fox,testId:'another'}],()=>removeCandidateSummaries(JSON.stringify([fox]))]
];
for(const [testName,list,run] of tests){
 const before=data=JSON.stringify(list);
 changes=0;
 const result=await run();
 const passed=!result&&!changes&&before===data;
 console.log(JSON.stringify({testName,passed,result,changes,before:list.length,remaining:data?JSON.parse(data).length:0}));
 if(!passed)process.exitCode=1;
}
