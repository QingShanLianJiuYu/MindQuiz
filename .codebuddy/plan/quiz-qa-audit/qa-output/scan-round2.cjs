// 第二轮扫描：找出"虽然不以你是一个开头，但仍然空泛模板化"的文案
const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, '..', '..', '..', '..', 'js', 'data.js');
const src = fs.readFileSync(dataPath, 'utf8');
const lines = src.split('\n');

// 模板化特征词（出现 ≥3 个就算空泛）
const vagueWords = [
  '充满', '善于', '具有', '富有', '拥有', '展现', '体现', '彰显',
  '独特的', '强大的', '丰富的', '深邃的', '神秘的', '迷人的',
  '让人', '令人', '使人',
  '你是', '你的', '你能',
  '内心', '本质', '气质', '魅力',
];

// 已改过的 key 列表（避免重复扫到）
const alreadyFixed = new Set([
  'type1','type2','type3','type4','type5','type6','type7','type8','type9',
  'red','blue','yellow','green','purple',
  'extrovert','introvert',
  // 思维风格在 thinkingStyleResults
  // 决策风格在 decisionStyleResults
  // 学习风格在 learningStyleResults
  // 压力应对在 stressResponseResults
]);

const hits = [];
let currentSection = '';

lines.forEach((line, i) => {
  // 追踪当前所在的 result 对象
  const sectionMatch = line.match(/^(?:export\s+)?const\s+(\w+Results?)\s*=/);
  if (sectionMatch) {
    currentSection = sectionMatch[1];
    return;
  }

  const m = line.match(/description:\s*'([^']+)'/);
  if (!m) return;
  const desc = m[1];
  if (desc.length < 80) return; // 太短的不算

  const keyMatch = line.match(/^\s*(\w+):\s*\{/);
  const key = keyMatch ? keyMatch[1] : '?';

  // 跳过已修复
  const sectionKey = currentSection + '.' + key;
  
  // 计算空泛词命中数
  let vagueCount = 0;
  vagueWords.forEach(w => {
    if (desc.includes(w)) vagueCount++;
  });

  // 计算具体场景指标（越多越好）：标点 / 数字 / 引号
  const concreteSignals =
    (desc.match(/——/g) || []).length +
    (desc.match(/[0-9]/g) || []).length +
    (desc.match(/[""]/g) || []).length +
    (desc.match(/。/g) || []).length / 5; // 句子多说明描写多

  // 是否套路化：空泛词≥6 且 具体信号<2
  const isVague = vagueCount >= 6 && concreteSignals < 2;

  // 或者直接以空泛短语开头
  const vagueStarts = ['你拥有', '你展现', '你具有', '你富有', '你充满'];
  const isVagueStart = vagueStarts.some(s => desc.startsWith(s));

  if (isVague || isVagueStart) {
    hits.push({
      line: i + 1,
      section: currentSection,
      key,
      vagueCount,
      concreteSignals: concreteSignals.toFixed(1),
      reason: isVagueStart ? 'vague_start' : 'too_many_vague_words',
      preview: desc.slice(0, 60)
    });
  }
});

fs.writeFileSync(
  path.join(__dirname, 'round2-list.json'),
  JSON.stringify({ count: hits.length, list: hits }, null, 2),
  'utf8'
);
console.log('Round 2 hits:', hits.length);
hits.forEach(h => console.log(`L${h.line} [${h.section}.${h.key}] vague=${h.vagueCount} concrete=${h.concreteSignals} reason=${h.reason}`));
