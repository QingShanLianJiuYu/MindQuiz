// Exercise the unmodified functions from a trusted, pinned local editor. UI and file button are stubs.
// Callers pass built-in trusted code, never an imported draft as JavaScript.
import assert from 'node:assert/strict';
export function editor(code, contract, tests, reserved) {
 const cut=(a,b)=>{
    const i=code.indexOf(a), j=code.indexOf(b,i);
    assert.ok(i>=0 && j>i,'Missing '+a);
    return code.slice(i,j);
 };
 const sources=[
   cut('const last = ','function snapshotControls('),
   cut('function openDraft(','function diff('),
   cut('async function readJson(','async function importDrafts('),
   cut('async function saveProgress(','function fieldErrors('),
   cut('async function check(','// Serialize file reads'),
 ];
 const injected = {
   ...contract,tests,reserved,
   source:()=>tests.find(test=>test.id==='meeting-role'),
   canLeave:()=>true,showChecks(){},indicate(){},drawHistory(){},draw(){},feedback(){},status(){},
   button(){},fieldErrors:report=>report.errors,keys:()=>[],equal:(a,b)=>JSON.stringify(a)===JSON.stringify(b),
   $:()=>({remove(){},append(){},replaceChildren(){}}),setTimeout:()=>{},
 };
 const invoke=Function(...Object.keys(injected),`
   'use strict';
   let draft,initial,partial=null,snapshots=[],dirty=false,qi,tab,result,ids,errors,focusAfter,validateFields;
   let accept=false,output=null;
   const fileState=new WeakMap(),progressChecksums=new WeakMap(),progressLabel=item=>progressChecksums.get(item).slice(0,10);
   const prompts=[];
   const URL={createObjectURL:blob=>blob};
   const document={createElement:()=>({click(){output={name:this.download,data:this.href}}})};
   const confirm=prompt=>{prompts.push(prompt); return accept};
   ${sources.join('\n')}
   return {
     create:()=>create('revise'),edit(fn){fn(draft);dirty=true},read:readDraft,open:openDraft,
     async export(progress=false){
       output=null;
       if(progress)await saveProgress();else await check('export');
       if(!output)throw Error('No export');
       return {name:output.name,buffer:Buffer.from(await output.data.arrayBuffer())};
     },
     inspect(){return structuredClone(draft)},
     prompts,
     async upgrade(file,approve=true){accept=approve;await upgradeReport(file);return this.inspect()}
   };`);
 return invoke(...Object.values(injected));
}
