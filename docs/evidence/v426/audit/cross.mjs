// Verify the two final case catalogs against a v4 five and compare every report.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [oldDir,fiveDir,internalDir]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const manifests=[];
async function load(root,expected,internal=false){
  const read=path=>readFileSync(resolve(root,path));
  const bytes=read(internal?'internal-manifest.json':'artifact-manifest.json');
  assert.equal(sha(bytes),expected);manifests.push(expected);
  const manifest=JSON.parse(bytes);
  for(const f of manifest.files)assert.equal(sha(read(f.path)),f.sha256,f.path);
  return import(pathToFileURL(resolve(root,'js/productContent.js')));
}
const old=await load(oldDir,'02a1d6a0d4a2966935829bfb083dad7e29e64a665559863204cfbd23e8e892bc');
const hosts=[await load(fiveDir,'1c637369ca098c5218ac609e8619a854deb9804d4e58e3c68911745d475c8482'),
  await load(internalDir,'0f23f9a199d9623ae44c40da5788f626f15917aaa594b352d9dd5f8177ba1071',true)];
const id='communication-style',v4=old.getCandidateTest(id),v5=hosts[0].getCandidateTest(id);
assert.deepEqual(v5,{...v4,versions:{...v4.versions,report:'communication-style-p02-r02-report-v5'}});
const catalog=hosts[0].listCandidateTests();
assert.equal(catalog.length,5);
for(const t of catalog)assert.deepEqual(hosts[1].getCandidateTest(t.id),t,t.id);
// Independently selected cues in display order, for each winning primary option.
// A numbered phrase may not silently mention any other answer in that clause.
const cues=[
 [/方案.*时间/,/相关记录/,/愿意接手.*理由/,/受影响.*伙伴.*怎么看/],
 [/数据来源/,/哪个数字.*核对/,/商量.*核对数字/,/数字差在哪里/],
 [/听到.*倾诉.*感受/,/朋友需要.*支持/,/要不要一起想/,/经过.*疑点/],
 [/对方最担心/,/自己的感受.*意图/,/原来的约定/,/哪一点.*先改/],
 [/暂时用不上礼物/,/收到心意.*感受/,/礼物是否用得上/,/礼物的用途/],
 [/支持不同看法.*资料/,/为什么不认同/,/请教讲者/,/和讲者的分歧/],
];
const visits=Object.fromEntries(v4.questions.flatMap(q=>q.options.map(o=>[o.id,0])));
let count=0,primary=0;
for(let i=0;i<4096;i++){
  const indexes=[...i.toString(4).padStart(6,'0')].map(Number);
  const answers=indexes.map((optionIndex,questionIndex)=>({questionIndex,optionIndex}));
  const choices=indexes.map((p,q)=>v4.questions[q].options[p]);
  const allScores=Object.keys(v4.results).map(key=>({key,score:choices.reduce((n,o)=>n+(o.scores[key]||0),0)}));
  const original=old.buildCandidateReport(v4,{allScores},answers);
  const [five,internal]=hosts.map(h=>h.buildCandidateReport(h.getCandidateTest(id),{allScores},answers));
  assert.deepEqual(five,internal);
  const unchanged={...five,version:original.version,winners:five.winners.map(({conversation,...rest})=>rest)};
  assert.deepEqual(unchanged,original);
  for(const w of five.winners){
    count++;
    const actual=[];
    for(const clause of w.conversation.detail.split('。').filter(Boolean)){
      const parts=clause.match(/^第 ([\d、]+) 题，你(.+)$/u);
      assert(parts,clause);
      const numbers=parts[1].split('、').map(Number),phrases=parts[2].split('、');
      assert.equal(phrases.length,numbers.length,clause);
      for(const [n,p] of numbers.entries()){
        const q=p-1,choice=choices[q];
        assert.equal(choice.scores[w.key],3);
        assert.match(phrases[n],cues[q][indexes[q]],clause);
        actual.push(choice.id);visits[choice.id]++;primary++;
      }
    }
    assert.deepEqual(actual.sort(),choices.filter(o=>o.scores[w.key]===3).map(o=>o.id).sort());
  }
}
assert.equal(count,5104);
assert(Object.values(visits).every(n=>n>0));
console.log(JSON.stringify({manifests,catalogMatches:catalog.length,sheets:4096,winners:count,primary,visits},null,2));
