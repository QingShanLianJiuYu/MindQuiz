// 紧急恢复脚本：把损坏的 L1093/L1094 重写为完整正确版本
const fs = require('fs');
const path = require('path');
const dataPath = path.join(__dirname, '..', '..', '..', '..', 'js', 'data.js');
let lines = fs.readFileSync(dataPath, 'utf8').split('\n');

// 先备份
fs.writeFileSync(dataPath + '.bak-emergency', lines.join('\n'), 'utf8');

// 新版 L1093 (extrovert) 和 L1094 (introvert)
const newExtrovert = `  extrovert: { emoji: '🎉', name: 'E人（外向型）', symbol: '社交与活力', description: '一个人在家待半天，你电量就会掉到10%；而只要进到人多的屋子里，20分钟后你就充满电又能战三百回合。你不是"爱表演"，而是真诚地喜欢他人的反应、喜欢观察人群里的微小互动。你的弱项是——独处时会急着"找点什么来填充"。给自己的小提醒：每周留1个"不出门的晚上"，训练自己和自己相处，这会让你的社交更有深度。', traits: ['社交达人', '充满活力', '善于表达', '喜欢分享', '带动气氛'] },`;

const newIntrovert = `  introvert: { emoji: '📚', name: 'I人（内向型）', symbol: '内省与深度', description: '聚会三小时之后你只想瘫回沙发发呆一整天、被点名发言时心跳直接顶到嗓子眼、最享受的瞬间是关上门戴上耳机的那一秒——你是典型的I人。你的能量来源于内心世界，喜欢独处与深度思考；善于倾听和观察，不急于表达但思考深刻；与少数知己的深度交流就够你充电一周。给自己的小提醒：不必勉强自己合群，安静专注是稀缺天赋；偶尔被对的人"打扰"，反而会让你觉得被珍藏。', traits: ['深度思考', '善于倾听', '注重质量', '内心丰富', '专注持久'] }`;

// 校验当前 L1093 确实是损坏的（以"  extrovert:"开头但不以"] },"结尾）
const cur1093 = lines[1092];
const cur1094 = lines[1093];

if (!cur1093.startsWith('  extrovert:')) {
  console.error('ABORT: L1093 不是 extrovert 行');
  process.exit(1);
}
if (!cur1094.startsWith('  introvert:')) {
  console.error('ABORT: L1094 不是 introvert 行');
  process.exit(1);
}

// 检查是否真的损坏
const isDamaged1093 = !cur1093.endsWith("] },");
const isDamaged1094 = !cur1094.endsWith("] }");
console.log('L1093 damaged:', isDamaged1093, '(length:', cur1093.length, ')');
console.log('L1094 damaged:', isDamaged1094, '(length:', cur1094.length, ')');

// 替换
lines[1092] = newExtrovert;
lines[1093] = newIntrovert;

fs.writeFileSync(dataPath, lines.join('\n'), 'utf8');
console.log('Restored. New L1093 length:', lines[1092].length);
console.log('New L1094 length:', lines[1093].length);
