// 趣味测试站 - 文案快速体检脚本
// 用法：node qa-output/quick-text-check.mjs
// 目标：扫描 js/data.js 里全部 30 个测试，找出明显的文案问题
// 不依赖浏览器，纯文本检查

import { allTests } from '../js/data.js';

const issues = [];

function add(testId, level, where, msg, sample) {
  issues.push({ testId, level, where, msg, sample });
}

// 常见错别字 / 病句关键词库（基于中文测试站常见错误）
const TYPO_PATTERNS = [
  { re: /的的/g, msg: '重复的"的"' },
  { re: /了了/g, msg: '重复的"了"' },
  { re: /和和/g, msg: '重复的"和"' },
  { re: /\s{2,}/g, msg: '多余空格' },
  { re: /，，|。。|！！|？？/g, msg: '重复标点' },
  { re: /\{[a-zA-Z_]+\}/g, msg: '未替换的占位符' },  // 比如 {name}
  { re: /undefined|NaN|null/gi, msg: '出现 undefined/NaN/null 字面量' },
  { re: /TODO|FIXME|XXX/g, msg: '残留 TODO 标记' },
  { re: /待补充|敬请期待|暂无|loading|Loading|Lorem/g, msg: '出现占位/未完成文案' },
];

// 简单的空字段 / 长度检查
function checkText(testId, where, text) {
  if (text === undefined || text === null) {
    add(testId, '🔴', where, '字段缺失（undefined/null）');
    return;
  }
  if (typeof text !== 'string') return;
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    add(testId, '🔴', where, '空字符串');
    return;
  }
  // 错别字 / 病句 / 占位符扫描
  for (const { re, msg } of TYPO_PATTERNS) {
    const m = text.match(re);
    if (m) {
      add(testId, '🟡', where, msg, `命中："${m[0]}"  原文："${text.slice(0, 80)}${text.length > 80 ? '...' : ''}"`);
    }
  }
  // 长度异常
  if (where.includes('option.text') && trimmed.length > 60) {
    add(testId, '🟡', where, '选项文案过长（>60 字）', `长度=${trimmed.length}, 原文："${trimmed.slice(0, 80)}..."`);
  }
  if (where.includes('result.description') && trimmed.length < 20) {
    add(testId, '🟡', where, '结果描述过短（<20 字）', `长度=${trimmed.length}, 原文："${trimmed}"`);
  }
}

// 用于跨测试题目雷同检查
const allQuestionTexts = []; // {testId, qi, text}

// 遍历所有测试
console.log(`\n========== 趣味测试站文案体检 ==========`);
console.log(`共 ${allTests.length} 个测试\n`);

for (const t of allTests) {
  const id = t.id;
  // 卡片层
  checkText(id, 'card.name', t.name);
  checkText(id, 'card.description', t.description);
  if (!t.emoji) add(id, '🟡', 'card.emoji', '未设置 emoji');
  if (!t.category) add(id, '🔴', 'card.category', '未设置分类');
  if (!t.questions || t.questions.length === 0) {
    add(id, '🔴', 'questions', '没有题目！');
    continue;
  }
  if (!t.results) {
    add(id, '🔴', 'results', '没有结果配置！');
  }

  // 卡片宣称的题目数 vs 实际题目数
  if (t.questionCount && t.questionCount !== t.questions.length) {
    add(id, '🔴', 'card.questionCount', 
      `卡片宣称 ${t.questionCount} 题，实际只有 ${t.questions.length} 题`);
  }

  // 题目层
  t.questions.forEach((q, qi) => {
    checkText(id, `Q${qi + 1}.question`, q.question);
    if (q.question) {
      allQuestionTexts.push({ testId: id, qi: qi + 1, text: q.question.trim() });
    }

    if (!q.options || q.options.length === 0) {
      add(id, '🔴', `Q${qi + 1}.options`, '没有选项');
      return;
    }
    // 选项的 letter 是否重复
    const letters = q.options.map(o => o.letter).filter(Boolean);
    const dup = letters.filter((x, i) => letters.indexOf(x) !== i);
    if (dup.length > 0) {
      add(id, '🔴', `Q${qi + 1}.options`, `选项 letter 重复：${dup.join(',')}`);
    }
    // 选项文案是否互相重复
    const texts = q.options.map(o => (o.text || '').trim());
    const seen = new Set();
    texts.forEach((tx, ti) => {
      if (tx && seen.has(tx)) {
        add(id, '🔴', `Q${qi + 1}.option${ti + 1}.text`, '选项文案与同题其他选项重复', `重复："${tx}"`);
      }
      seen.add(tx);
    });

    q.options.forEach((opt, oi) => {
      checkText(id, `Q${qi + 1}.option${oi + 1}.text`, opt.text);
      if (!opt.scores && !opt.value && !opt.type) {
        add(id, '🟡', `Q${qi + 1}.option${oi + 1}`, '没有 scores/value/type，结果可能算不出来');
      }
    });
  });

  // 结果层
  let resultCount = 0;
  if (t.results) {
    if (Array.isArray(t.results)) {
      resultCount = t.results.length;
      t.results.forEach((r, ri) => {
        checkText(id, `result[${ri}].title`, r.title || r.name);
        checkText(id, `result[${ri}].description`, r.description || r.desc);
      });
    } else if (typeof t.results === 'object') {
      const entries = Object.entries(t.results);
      resultCount = entries.length;
      entries.forEach(([key, r]) => {
        if (typeof r === 'object' && r !== null) {
          checkText(id, `result.${key}.title`, r.title || r.name);
          checkText(id, `result.${key}.description`, r.description || r.desc);
        }
      });
    }
  }
  if (resultCount === 0) {
    add(id, '🔴', 'results', '结果配置为空');
  } else if (resultCount === 1) {
    add(id, '🟡', 'results', '只有 1 种结果，无差异化');
  }
}

// 跨测试题目雷同检查
console.log('正在做跨测试题目相似度检查...');
const dupMap = {};
for (const a of allQuestionTexts) {
  if (!dupMap[a.text]) dupMap[a.text] = [];
  dupMap[a.text].push(a);
}
for (const [text, list] of Object.entries(dupMap)) {
  if (list.length > 1) {
    list.forEach(item => {
      const others = list.filter(x => x !== item).map(x => `${x.testId}/Q${x.qi}`).join(', ');
      add(item.testId, '🟡', `Q${item.qi}.question`, `题目与其他测试雷同`, `也出现于：${others}  原文："${text.slice(0, 60)}..."`);
    });
  }
}

// 输出报告
console.log(`========== 体检报告 ==========`);
console.log(`总问题数：${issues.length}`);
const red = issues.filter(i => i.level === '🔴');
const yellow = issues.filter(i => i.level === '🟡');
console.log(`🔴 必须修复：${red.length}`);
console.log(`🟡 建议修复：${yellow.length}\n`);

// 按测试 id 分组输出
const byTest = {};
for (const i of issues) {
  if (!byTest[i.testId]) byTest[i.testId] = [];
  byTest[i.testId].push(i);
}

for (const [testId, list] of Object.entries(byTest)) {
  console.log(`\n--- ${testId} (${list.length}) ---`);
  for (const i of list) {
    console.log(`  ${i.level} [${i.where}] ${i.msg}`);
    if (i.sample) console.log(`     ${i.sample}`);
  }
}

// 完美的测试
const allIds = allTests.map(t => t.id);
const cleanIds = allIds.filter(id => !byTest[id]);
console.log(`\n========== 干净的测试（${cleanIds.length}/${allIds.length}）==========`);
cleanIds.forEach(id => console.log(`  ✅ ${id}`));

// 把结果存成 json 方便后续修复
import { writeFileSync } from 'fs';
writeFileSync('qa-output/quick-text-check-result.json', JSON.stringify(issues, null, 2), 'utf8');
console.log(`\n📄 详细结果已写入: qa-output/quick-text-check-result.json`);
