import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
for (const engine of ['chromium','webkit']) {
  const lines=readFileSync(engine+'-flow.jsonl','utf8').trim().split('\n').map(JSON.parse);
  assert.equal(lines[0].engine,engine);
  assert.equal(lines[0].mode,'green');
  assert.equal(lines[0].commit,'2b7d26b509d56e7e1fc014e84a5db9d22f96a706');
  assert.equal(lines[0].manifest,'a06375c4996bd82e040704499b7c74b6582d4605c772225752df7e43ad9d1dbd');
  assert.deepEqual(lines.at(-1),{item:'errors',errors:[]});
  const byItem=Object.fromEntries(lines.map(o=>[o.item,o]));
  for(const action of ['clear','replace']){
    const key=action+'-';
    const top=byItem[key+'revoked'];
    assert.equal(top.active,'H2');
    assert.ok(top.focused&&top.inside&&top.visible);
    for(const stage of ['tab1','tab2','tab3','tab4','tab5','tab6','reverse']){
      const state=byItem[key+stage];
      assert.equal(state.name,'返回本机历史');
      assert.equal(state.active,'BUTTON');
      assert.ok(state.focused&&state.inside&&state.visible);
      assert.ok(state.top>=0&&state.bottom<=844);
      assert.equal(state.shellScroll,top.shellScroll);
    }
    const after=byItem[key+'return'];
    assert.ok(after.focused&&!after.inside&&!after.visible);
    assert.ok(after.top>=0&&after.bottom<=844);
    assert.equal(after.name,action==='clear'?'本机历史':'团队协作时，你愿意先做什么？ · 核实信息');
    console.log(engine,action,'OK');
  }
}
