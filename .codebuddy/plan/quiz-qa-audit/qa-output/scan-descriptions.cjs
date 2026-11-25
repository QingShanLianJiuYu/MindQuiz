// 扫描所有 description: '...' 字段，分行输出
const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, '..', '..', '..', '..', 'js', 'data.js');
const src = fs.readFileSync(dataPath, 'utf8');

const lines = src.split('\n');
const allDescs = [];

lines.forEach((line, i) => {
  // 匹配任何含 description: '...' 的行
  const m = line.match(/description:\s*'([^']+)'/);
  if (m) {
    // 提取 key（行首的 xxx: { 或独立的 const xxx = ... 不算）
    const keyMatch = line.match(/^\s*(\w+):\s*\{/);
    const key = keyMatch ? keyMatch[1] : '?';
    allDescs.push({
      line: i + 1,
      key,
      desc: m[1],
      length: m[1].length
    });
  }
});

const badStarts = ['你是一个', '你是那种', '你是', '你拥有', '你在', '你有', '在恋爱中', '你的'];
const needRewrite = allDescs.filter(d => badStarts.some(b => d.desc.startsWith(b)));

fs.writeFileSync(
  path.join(__dirname, 'desc-scan-result.json'),
  JSON.stringify({
    total: allDescs.length,
    needRewrite: needRewrite.length,
    list: needRewrite
  }, null, 2),
  'utf8'
);

console.log('Total descriptions:', allDescs.length);
console.log('Need rewrite:', needRewrite.length);