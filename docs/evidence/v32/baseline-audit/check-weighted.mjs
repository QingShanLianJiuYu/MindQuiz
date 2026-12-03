import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const at='/workspace/work/mq-v32/audit';
const {listCandidateTests}=await import(at+'/v31/js/productContent.js');
const tests=new Map(listCandidateTests().map(bank=>[bank.id,bank]));
const rows=(await readFile(at+'/trips-chromium.jsonl','utf8')).trim().split('\n').map(line=>JSON.parse(line));
for(const row of rows.filter(item=>tests.has(item.id))){
  const bank=tests.get(row.id);
  assert.equal(bank.questions.length,row.selected.length);
  const counts=Object.fromEntries(Object.keys(bank.results).map(key=>[key,0]));
  for(const [position,question] of bank.questions.entries()){
    const chosen=question.options.find(option=>option.id===row.selected[position]);
    assert.ok(chosen,question.id);
    for(const [key,value] of Object.entries(chosen.scores))counts[key]+=value;
  }
  const highest=Math.max(...Object.values(counts));
  const winning=Object.keys(counts).filter(key=>counts[key]===highest);
  const expected=winning.length===1?bank.results[winning[0]].name:
    row.id==='twilight-station-story'?'今夜不止一个尾声':'并列结果';
  assert.equal(row.report,expected,row.id);
  console.log(JSON.stringify({id:row.id,totals:counts,winning,expected,actual:row.report,result:'pass'}));
}
