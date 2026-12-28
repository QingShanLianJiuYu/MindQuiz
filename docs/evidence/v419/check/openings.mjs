// A second, hand-reviewed description of each primary option. The checks
// constrain subject and intent; they do not measure real conversational quality.
import assert from 'node:assert/strict';

const order = ['direct','analytical','expressive','amiable'];
const topics = ['群里分工','数字有出入','朋友倾诉','方案受阻','收到礼物','观点不同'];
// One-based ABCD positions of the primary direction, in the order above.
const matrix = ['ABCD','BADC','CDAB','DCBA','ADBC','DABC'];
// Per option: source wording, example context and practice wording.
const cues = {
  'C-01-A': [/方案.*时间/,/能做什么.*什么时候做完.*来不来得及/,/今晚|明早|几点|明天|提纲|时间/],
  'C-01-B': [/记录.*备选/,/记录|比较|两/,/还是|或者|两种/],
  'C-01-C': [/接手.*为什么/,/为什么|愿意|接手/,/我.*(来|想|愿意|可以)/],
  'C-01-D': [/受影响.*回到群/,/私下|带回群|转述/,/影响|怎么跟大家|安排/],
  'C-02-A': [/核对来源/,/出处|资料|来源|记录/,/版本|哪版|那版|出处|原表|来源/],
  'C-02-B': [/当场.*数字/,/数字|决定/,/数字.*(确认|核对|对一下)/],
  'C-02-C': [/讨论结束.*私下/,/散会后|私下|单独|结束后/,/方便|有空/],
  'C-02-D': [/差异.*举例/,/差异|不同/,/比如|一栏|这栏|这项/],
  'C-03-A': [/自己.*感受/,/感受|感到/,/我.*(心疼|难过|担心|感到)/],
  'C-03-B': [/听完.*支持/,/讲完|需要|听完/,/听.*(还是|一起|商量)/],
  'C-03-C': [/一起想.*下一步/,/征求|意见|一起/,/要不要|愿意|一起想/],
  'C-03-D': [/经过.*细节/,/问明白|没听清|经过|细节/,/听岔|理解|先后|当时|后来/],
  'C-04-A': [/担心.*调整/,/担心|顾虑|影响/,/担心.*(改|调整)/],
  'C-04-B': [/感受.*意图/,/心情|用意|感受/,/我.*(着急|担心|感到).*我想/],
  'C-04-C': [/约定.*理解/,/约定|理解/,/理解|你当时/],
  'C-04-D': [/先改的一点/,/改|挑/,/改一|改哪/],
  'C-05-A': [/感谢.*用不上/,/好意|需要|坦白/,/谢.*(用不上|不需要)/],
  'C-05-B': [/心意.*感受/,/收到|心意|感受/,/惊喜|开心|高兴|感动|暖心|意外/],
  'C-05-C': [/道谢.*私下/,/单独|私下/,/谢.*(用不上|需要|单独)/],
  'C-05-D': [/用途.*怎么用/,/怎么用|用途|问题/,/做什么|怎么用|用途|用来/],
  'C-06-A': [/查.*资料.*问题/,/资料|查|来源/,/资料|研究|依据|适用|结论/],
  'C-06-B': [/不认同.*例子/,/保留|举例|例子/,/比如|举个例子|例如/],
  'C-06-C': [/结束后.*私下/,/结束|私下|会后/,/方便|聊两句|请教/],
  'C-06-D': [/当场.*分歧/,/分歧|不同/,/不同|分歧|不认同/],
};
const distinct = new Map();
const counts = {presets:0,pickers:0,events:0,entries:0,lines:0,extraPrimary:0,coWinners:0,secondaryShownExcluded:0};
const issues=[];
const labels = topics.map((topic,i)=>(i+1)+'. '+topic);
const choice = {labels,revealed:0,alreadyVisible:0,clearedOnReturn:0,byOption:{}};
function primaryOptions(answers,key) {
  return answers.filter((option,i)=>option.id.endsWith('-'+matrix[i][order.indexOf(key)]));
}
function inspect(line, choice) {
  const label=line.optionId;
  for(const field of ['action','example','strength','limitation']) assert.ok(line[field]?.trim(),label);
  for(const [index,txt] of [choice.text,line.example,line.action].entries()) {
    if(!cues[label][index].test(txt)) issues.push({label,field:['choice','example','action'][index],text:txt});
  }
  assert.notEqual(line.action,line.example);
  if(/另一份研究只看了|我这份多算了|我还没用过|手头还有当时的笔记|记得我提过/.test(line.action))
    issues.push({label,field:'assumedFact',text:line.action});
}
export function examine({t,w,rows,code,answers,top,claimed,article,decode}) {
  const expected = primaryOptions(answers,w.key);
  const ids=expected.map(o=>o.id);
  assert.deepEqual(ids,rows.filter(r=>r.primary).map(r=>r.optionId),code);
  assert.ok(expected.length && w.personalAction,code);
  assert.deepEqual(w.openings.map(o=>o.optionId),ids,code);
  const head=w.openings[0];
  for(const key of ['example','action','strength','limitation'])assert.equal(w[key],head[key],code);
  const select=[...article.matchAll(/<select[^>]*class="mq-conversation"[^>]*>([\s\S]*?)<\/select>/g)];
  assert.equal(select.length,Number(ids.length>1),code);
  assert.equal((article.match(/data-practice-choice/g)||[]).length,Number(ids.length>1),code);
  if(ids.length>1){
    const expectedTags=expected.map(o=>[o.id,labels[answers.indexOf(o)]]);
    assert.ok(article.includes('<h4>选个场景试着说</h4>'+select[0][0]+
      '<span class="mq-hint" data-practice-choice hidden></span>'),code);
    const tags=[...select[0][1].matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)]
      .map(m=>[m[1],decode(m[2])]);
    assert.deepEqual(tags,expectedTags,code);
    counts.pickers++;
  }else{
    const num=answers.indexOf(expected[0])+1;
    assert.ok(article.includes('<h4>第 '+num+' 题 · '+topics[num-1]+'</h4>'),code);
    counts.presets++;
  }
  for(const field of ['example','action','strength','limitation']){
    const text=article.split('data-report-block="'+field+'"')[1].match(/<p(?: [^>]*)?>([^<]*)<\/p>/);
    assert.equal(decode(text[1]),head[field],code);
  }
  assert.equal((article.match(/data-action="candidate-copy-action"/g)||[]).length,1,code);
  assert.ok(article.includes('<h4>试读一句，换成自己的话</h4>'),code);
  if(ids.length>1) assert.ok(select[0][0].includes('aria-label="选个场景试着说 · '+w.name+'"'),code);
  const weights=[...article.matchAll(/<li><div><small>第 (\d+) 题<\/small><b>(主分|辅分) \+(\d)<\/b><\/div><span>([^<]*)<\/span>(.*?)<\/li>/g)];
  assert.deepEqual(weights.map(m=>[+m[1],m[2],+m[3],decode(m[4]),decode(m[5])]),
     rows.map(r=>{
       const mainKey=order[matrix[r.questionNumber-1].indexOf(r.optionId.at(-1))];
       const other=r.primary?'':'<small>同一选择还给「'+t.results[mainKey].name+'」<strong>主分 +3</strong></small>';
       return [r.questionNumber,r.primary?'主分':'辅分',r.weight,r.text,other];
     }),code);
  counts.entries++;
  counts.coWinners+=Number(top.length>1);
  counts.extraPrimary+=Math.max(0,ids.length-2);
  const aux=rows.slice(0,2).filter(row=>!row.primary).length;
  counts.secondaryShownExcluded+=aux;
  assert.equal((article.match(/按规则给这一方式加辅分。/g)||[]).length,aux,code);
  for(const [i,line] of w.openings.entries()) {
    counts.lines++;
    const choice=expected[i],num=answers.indexOf(choice)+1;
    assert.equal(line.questionNumber,num,code);
    assert.equal(line.topic,topics[num-1],code);
    assert.equal(choice.scores[w.key],3,code);
    assert.ok(!claimed.has(choice.id),code);
    claimed.add(choice.id);
    const previous=distinct.get(choice.id);
    if(previous){
      assert.deepEqual(previous.line,line,code);
      previous.count++;
    }else{
      inspect(line,choice);
      distinct.set(choice.id,{direction:w.key,choice:choice.text,line,count:1,witness:code});
    }
  }
}
export function finish(options) {
  assert.equal(distinct.size,24);
  const ordered=[...distinct.values()].sort((a,b)=>a.line.optionId.localeCompare(b.line.optionId,'en'));
  for(const field of ['action','example'])assert.equal(new Set(ordered.map(x=>x.line[field])).size,24);
  for(const {line,count} of ordered) {
    const src=options[line.optionId];
    assert.equal(src.first+src.second+src.hidden,count);
  }
  assert.deepEqual([counts.entries,counts.lines,counts.extraPrimary,counts.secondaryShownExcluded],
                   [5104,13636,3440,12]);
  if (issues.length) process.exitCode=1;
  assert.equal(choice.revealed,counts.extraPrimary);
  assert.equal(choice.alreadyVisible,counts.events-counts.extraPrimary);
  assert.equal(choice.clearedOnReturn,2744);
  for(const [id,row] of Object.entries(options))
    assert.equal(choice.byOption[id]?.count??0,row.hidden,id);
  return {counts,choice,issues,reviewed:ordered};
}

// Run the actual change listeners on isolated in-memory text nodes. The
// presence, labels and values of real HTML controls are checked separately.
export function render(makeView,t,report,shell,code,answers) {
  const fields = ['example','action','strength','limitation'];
  const nodes=report.winners.map(w=>{
    const paragraphs=Object.fromEntries(fields.map(f=>[f,{textContent:w[f]}]));
    const picker=w.openings.length>1 ? {addEventListener(type,handler) {
      assert.equal(type,'change');this.change=handler;
    }} : null;
    const status={textContent:''};
    const cue=picker?{textContent:'',hidden:true}:null;
    return {dataset:{resultKey:w.key},picker,paragraphs,status,cue,querySelector(sel) {
      if(sel==='[data-practice-choice]')return cue;
      if(sel==='.mq-conversation')return picker;
      if(sel.includes('role="status"'))return status;
      return paragraphs[sel.match(/data-report-block="(\w+)"/)[1]];
    }};
  });
  shell.querySelectorAll=sel=>sel==='[data-result-key]'?nodes:[];
  const api=makeView(shell,()=>{});
  api.show({test:t,report,screen:'answers'});
  const expected=report.winners.map(w=>w.openings[0]);
  const expectedCues=nodes.map(()=> '');
  for(const [i,node] of nodes.entries())if(node.picker) {
    const w=report.winners[i];
    const chosen=primaryOptions(answers,w.key);
    function change(index) {
      const option=chosen[index],num=answers.indexOf(option)+1;
      const quote=index<2?'':'第 '+num+' 题你选了「'+option.text+'」。';
      node.status.textContent='old';
      node.picker.value=option.id;
      node.picker.change();
      assert.equal(node.status.textContent,'');
      expected[i]=w.openings[index];
      expectedCues[i]=quote;
      nodes.forEach((entry,j)=>{
        for(const key of fields)assert.equal(entry.paragraphs[key].textContent,expected[j][key],code);
        if(entry.cue){
          assert.equal(entry.cue.hidden,!expectedCues[j],code);
          assert.equal(entry.cue.textContent,expectedCues[j],code);
        }
      });
      if(quote){
        const record=choice.byOption[option.id]??={quote,count:0,witness:code};
        assert.equal(record.quote,quote,code);
        record.count++;
      }
    }
    for(let j=0;j<chosen.length;j++){
      change(j);
      if(j<2)choice.alreadyVisible++;
      else choice.revealed++;
      counts.events++;
    }
    if(chosen.length>2){
      change(0);
      choice.clearedOnReturn++;
    }
  }
}
