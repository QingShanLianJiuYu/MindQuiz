/**
 * 一次性自检脚本：在 Node.js 中 import js/data.js 与 js/tests.js，
 * 对 allTests 跑 1000 次随机模拟，产出 Markdown 报告到 qa-output/distribution-report.md
 *
 * 运行方式：
 *   cd i:\个人\趣味测试
 *   node qa-output/run-audit.mjs
 *
 * 追加：任务 4 深度验证——对 4 个代表性测试做"全选同一字母"确定性答题，
 *       产出 qa-output/smoke-test-report.md
 */

import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '..');

const dataUrl  = pathToFileURL(resolve(projectRoot, 'js/data.js')).href;
const testsUrl = pathToFileURL(resolve(projectRoot, 'js/tests.js')).href;

const { allTests } = await import(dataUrl);
const { TestEngine, auditAllTests, auditReportToMarkdown, simulateDistribution } = await import(testsUrl);

console.log(`[QA-Audit] 读取到 ${allTests.length} 个测试，开始模拟...`);
const rounds = 1000;
const report = auditAllTests(allTests, rounds);

const md = auditReportToMarkdown(report);

// 额外追加"运行时元信息"到文件开头
const header = [
  `<!-- 由 qa-output/run-audit.mjs 于 ${new Date().toISOString()} 自动生成 -->`,
  `<!-- 测试数=${allTests.length}, 每测试模拟=${rounds} 次, Node=${process.version} -->`,
  ''
].join('\n');

const outPath = resolve(__dirname, 'distribution-report.md');
writeFileSync(outPath, header + md, 'utf8');
console.log(`[QA-Audit] 报告已写入：${outPath}`);

// 控制台再输出一份简表
const bad = report.filter(r => r.warnings.length > 0);
console.log('\n=== 汇总 ===');
console.log(`总计：${report.length} 个测试`);
console.log(`均衡：${report.length - bad.length} 个`);
console.log(`需调整：${bad.length} 个`);
if (bad.length > 0) {
  console.log('\n需调整清单：');
  bad.forEach(r => {
    const worst = [...r.warnings].sort((a, b) =>
      Math.abs(b.pct - 20) - Math.abs(a.pct - 20)
    )[0];
    console.log(`  - ${r.id} (${r.name}) ${r.status} — ${worst.key}=${worst.pct}%`);
  });
}

/* =========================================================
 * 任务 4：深度真人验证（合并进本脚本以减少执行开销）
 * ========================================================= */
function playDeterministic(testData, optionIndex) {
  const engine = new TestEngine();
  engine.startTest(testData);
  for (let qi = 0; qi < testData.questions.length; qi++) {
    const opts = testData.questions[qi].options;
    const pick = Math.min(optionIndex, opts.length - 1);
    engine.selectAnswer(qi, pick);
  }
  return engine.calculateResult();
}

console.log('\n[Deep-Validate] 开始深度验证 4 个代表性测试...');
const letters = ['A', 'B', 'C', 'D'];
const targets = ['mbti-simple', 'ei-person', 'enneagram-simple', 'past-life'];

const deepLines = [];
deepLines.push('# 深度真人验证报告（任务 4 交付）');
deepLines.push('');
deepLines.push(`> 生成：${new Date().toISOString()}`);
deepLines.push('> 方法：对每个关键测试用"全选同一字母"做 4 次确定性答题 + 1000 次随机模拟');
deepLines.push('');

const verdicts = [];

for (const id of targets) {
  const t = allTests.find(x => x.id === id);
  if (!t) continue;
  deepLines.push(`## ${t.name} \`${id}\``);
  deepLines.push('');
  deepLines.push(`- 题目数：${t.questions.length}`);
  deepLines.push(`- 结果数：${Object.keys(t.results).length}`);
  deepLines.push('');
  deepLines.push('### 确定性答题（"全选同一字母"）');
  deepLines.push('');
  deepLines.push('| 答法 | 结果 Key | 结果名称 | 匹配度 | 首位占比 |');
  deepLines.push('|---|---|---|---|---|');

  const deterResults = {};
  for (let i = 0; i < Math.min(4, letters.length); i++) {
    const allHaveThisIdx = t.questions.every(q => q.options.length > i);
    if (!allHaveThisIdx) continue;
    const res = playDeterministic(t, i);
    deterResults[letters[i]] = res;
    deepLines.push(`| 全 ${letters[i]} | \`${res.key}\` | ${res.name} | ${res.matchPercent}% | ${res.allScores[0].percent}% |`);
  }
  deepLines.push('');

  if (id === 'mbti-simple') {
    const keyA = deterResults['A']?.key;
    const keyD = deterResults['D']?.key;
    const pass = keyA && keyD && keyA !== keyD;
    deepLines.push(`- **MBTI 双向检验**：全 A=\`${keyA}\`，全 D=\`${keyD}\`，${pass ? '✅ 两次结果不同' : '❌ 两次结果相同（P0 Bug）'}`);
    verdicts.push({ id, check: 'MBTI 全 A vs 全 D 结果不同', pass });
  }
  if (id === 'ei-person') {
    const keyA = deterResults['A']?.key;
    const keyB = deterResults['B']?.key;
    const passA = keyA === 'extrovert';
    const passB = keyB === 'introvert';
    deepLines.push(`- **E-I 方向检验**：全 A=\`${keyA}\` 预期 extrovert ${passA ? '✅' : '❌'}`);
    deepLines.push(`- **E-I 方向检验**：全 B=\`${keyB}\` 预期 introvert ${passB ? '✅' : '❌'}`);
    verdicts.push({ id, check: '全 A → E 人', pass: passA });
    verdicts.push({ id, check: '全 B → I 人', pass: passB });
  }
  if (id === 'enneagram-simple') {
    const allValid = Object.values(deterResults).every(r => /^type[1-9]$/.test(r?.key ?? ''));
    deepLines.push(`- **九型结果归属**：所有 4 种答法返回的 key 都在 type1~type9 之内 ${allValid ? '✅' : '❌'}`);
    verdicts.push({ id, check: '结果 key 在 type1~9 之内', pass: allValid });
  }
  if (id === 'past-life') {
    const keys = Object.values(deterResults).map(r => r?.key);
    const unique = new Set(keys);
    const diverse = unique.size >= 3;
    deepLines.push(`- **前世结果多样性**：4 种答法得到 ${unique.size} 种不同结果（${[...unique].join(', ')}） ${diverse ? '✅ 价值观分流有效' : '❌ 价值观分流不足'}`);
    verdicts.push({ id, check: '≥3 种不同结果（分流有效）', pass: diverse });
  }

  const { distribution } = simulateDistribution(t, 1000);
  deepLines.push('');
  deepLines.push('### 1000 次随机模拟分布');
  deepLines.push('');
  deepLines.push('| 结果 | 占比 (%) |');
  deepLines.push('|---|---|');
  Object.entries(distribution).forEach(([k, pct]) => {
    deepLines.push(`| ${k} | ${pct} |`);
  });
  deepLines.push('');
  deepLines.push('---');
  deepLines.push('');
}

deepLines.push('## 验证结论');
deepLines.push('');
deepLines.push('| 测试 | 检查项 | 结果 |');
deepLines.push('|---|---|---|');
verdicts.forEach(v => deepLines.push(`| \`${v.id}\` | ${v.check} | ${v.pass ? '✅ 通过' : '❌ 失败'} |`));
const allPass = verdicts.every(v => v.pass);
deepLines.push('');
deepLines.push(allPass
  ? '🎉 **全部检查项通过**，4 个代表性测试的核心算法真实有效。'
  : '⚠️ 存在未通过项，需要回到 `js/data.js` 修复对应测试的选项权重。');

const smokePath = resolve(__dirname, 'smoke-test-report.md');
writeFileSync(smokePath, deepLines.join('\n') + '\n', 'utf8');
console.log(`[Deep-Validate] 报告已写入：${smokePath}`);
console.log('\n=== 深度验证结论 ===');
verdicts.forEach(v => console.log(`  ${v.pass ? '✅' : '❌'} [${v.id}] ${v.check}`));
console.log(allPass ? '🎉 全部通过' : '⚠️ 有未通过项');

/* =========================================================
 * 任务 5：全链路冒烟 — 数据完整性校验（静态前端的端到端前提）
 * 任务 6：文案质量扫描 — 结果 description 长度、空字段、空泛开头
 * ========================================================= */
console.log('\n[Smoke+Copy] 开始数据完整性与文案质量扫描...');

const smokeLines = [];
smokeLines.push('# 全链路冒烟与文案质量报告（任务 5/6 交付）');
smokeLines.push('');
smokeLines.push(`> 生成：${new Date().toISOString()}`);
smokeLines.push('');

// —— 5.1 数据完整性 ——
smokeLines.push('## 5. 数据完整性校验（19 个测试）');
smokeLines.push('');
smokeLines.push('| 测试 ID | 题目数 | 题都有选项 | 选项都有 scores | 每题都能算出赢家 | 结果都有 name/emoji/description | 状态 |');
smokeLines.push('|---|---|---|---|---|---|---|');

const smokeIssues = [];
for (const t of allTests) {
  const qCount = t.questions.length;
  const allQHaveOpts = t.questions.every(q => Array.isArray(q.options) && q.options.length >= 2);
  const allOptsHaveScores = t.questions.every(q =>
    q.options.every(o => o.scores && Object.keys(o.scores).length > 0)
  );
  // 每题都能算出赢家：选第 0 个选项后 scores 里必有得分
  let allQCanScore = true;
  for (let i = 0; i < t.questions.length; i++) {
    const e = new TestEngine();
    e.startTest(t);
    e.selectAnswer(i, 0);
    if (Object.values(e.scores).reduce((s, v) => s + v, 0) <= 0) {
      allQCanScore = false; break;
    }
  }
  const allResultsHaveFields = Object.values(t.results).every(r =>
    r.name && r.emoji && r.description && r.description.length > 30
  );
  const ok = allQHaveOpts && allOptsHaveScores && allQCanScore && allResultsHaveFields;
  if (!ok) {
    smokeIssues.push({ id: t.id, allQHaveOpts, allOptsHaveScores, allQCanScore, allResultsHaveFields });
  }
  smokeLines.push(`| \`${t.id}\` | ${qCount} | ${allQHaveOpts ? '✅' : '❌'} | ${allOptsHaveScores ? '✅' : '❌'} | ${allQCanScore ? '✅' : '❌'} | ${allResultsHaveFields ? '✅' : '❌'} | ${ok ? '✅ 通过' : '❌ 有问题'} |`);
}
smokeLines.push('');
smokeLines.push(smokeIssues.length === 0
  ? '🎉 **19 个测试数据结构完整**，端到端渲染前提满足。'
  : `⚠️ 有 ${smokeIssues.length} 个测试存在数据问题，详见上表。`);
smokeLines.push('');

// —— 6.1 文案质量 ——
smokeLines.push('## 6. 文案质量扫描（结果描述）');
smokeLines.push('');
smokeLines.push('**标准：** description 长度 80-200 字（偏短=过简，偏长=啰嗦）；不以"你是一个"开头（空泛）。');
smokeLines.push('');
smokeLines.push('| 测试 | 结果 | 字数 | 开头空泛？ | 建议 |');
smokeLines.push('|---|---|---|---|---|');

const copyIssues = [];
for (const t of allTests) {
  for (const [k, r] of Object.entries(t.results)) {
    const len = (r.description || '').length;
    const startsGeneric = /^你是一个|^你拥有|^你是个/.test(r.description || '');
    const tooShort = len < 80;
    const tooLong = len > 200;
    const bad = tooShort || tooLong || startsGeneric;
    if (bad) {
      copyIssues.push({ id: t.id, key: k, len, startsGeneric, tooShort, tooLong });
      const advice = [
        tooShort && '过短，补"典型场景"和"可执行建议"',
        tooLong && '过长，压缩到 150 字以内',
        startsGeneric && '开头空泛，换成具体动作/场景'
      ].filter(Boolean).join('；');
      smokeLines.push(`| \`${t.id}\` | ${k} | ${len} | ${startsGeneric ? '⚠️ 是' : '否'} | ${advice} |`);
    }
  }
}
if (copyIssues.length === 0) {
  smokeLines.push('| — | — | — | — | 🎉 全部文案符合标准 |');
}
smokeLines.push('');
smokeLines.push(`**统计：** 共 ${allTests.reduce((s, t) => s + Object.keys(t.results).length, 0)} 条结果文案，其中 ${copyIssues.length} 条待优化。`);
smokeLines.push('');

// 把报告写入 smoke-test-report.md 的末尾（追加而非覆盖）
import('node:fs').then(fs => {
  const smokePath = resolve(__dirname, 'smoke-test-report.md');
  const existed = fs.existsSync(smokePath) ? fs.readFileSync(smokePath, 'utf8') : '';
  fs.writeFileSync(smokePath, existed + '\n\n---\n\n' + smokeLines.join('\n') + '\n', 'utf8');
  console.log(`[Smoke+Copy] 已追加到：${smokePath}`);
  console.log(`[Smoke+Copy] 数据完整性问题：${smokeIssues.length}；文案待优化：${copyIssues.length}`);

  // 把 copyIssues 落成机器可读的 JSON，供下一步修复参考
  fs.writeFileSync(
    resolve(__dirname, 'copy-issues.json'),
    JSON.stringify(copyIssues, null, 2),
    'utf8'
  );
});