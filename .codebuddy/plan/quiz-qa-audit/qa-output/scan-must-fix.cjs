// 精准扫描：只挑出真正"套路化开头"的文案（你是一个/你是那种/你是一位）
const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, '..', '..', '..', '..', 'js', 'data.js');
const src = fs.readFileSync(dataPath, 'utf8');
const lines = src.split('\n');

// 真正最套路的开头（按严重程度排序）
const veryBad = ['你是一个', '你是那种', '你是一位', '你是个'];

const hits = [];
lines.forEach((line, i) => {
  const m = line.match(/description:\s*'([^']+)'/);
  if (!m) return;
  const desc = m[1];
  if (veryBad.some(b => desc.startsWith(b))) {
    // 找出当前 key
    const keyMatch = line.match(/^\s*(\w+):\s*\{/);
    const key = keyMatch ? keyMatch[1] : '?';
    hits.push({ line: i + 1, key, start: desc.slice(0, 50), length: desc.length });
  }
});

fs.writeFileSync(
  path.join(__dirname, 'must-fix-list.json'),
  JSON.stringify({ count: hits.length, list: hits }, null, 2),
  'utf8'
);

console.log('Must-fix count:', hits.length);
hits.forEach(h => {
  console.log('L' + h.line + ' [' + h.key + '] ' + h.start);
});
