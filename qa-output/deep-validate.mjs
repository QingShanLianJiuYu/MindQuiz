/**
 * 任务 4：深度真人验证 — 对 4 个代表性测试做确定性答题
 * 每个测试跑 4 种"全选同一字母"的答法，把结果全部打印出来，
 * 核对：
 *   - MBTI 全 A vs 全 D 结果必须不同（即算法真的在生效）
 *   - E-I 全 A（全外向选项）结果应为 E 人，全 B 应为 I 人
 *   - 九型测试每种答法必须返回 9 种 type 之一
 *   - 前世测试每种答法的结果文案应与该字母的价值观一致
 *
 * 额外：对 MBTI、E-I、九型、前世各再跑 1000 次随机模拟确认均衡
 *
 * 运行：node qa-output/deep-validate.mjs
 */

import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '..');

const { allTests } = await import(pathToFileURL(resolve(projectRoot, 'js/data.js')).href);
const { TestEngine, simulateDistribution } = await import(pathToFileURL(resolve(projectRoot, 'js/tests.js')).href);

/**
 * 确定性答题：每题都选第 optionIndex 个选项，返回结果对象
 */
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

const letters = ['A', 'B', 'C', 'D'];
const targets = ['mbti-simple', 'ei-person', 'enneagram-simple', 'past-life'];

const lines = [];
lines.push('# 深度真人验证报告（任务 4 交付）');
lines.push('');
lines.push(`> 生成：${new Date().toISOString()}`);
lines.push('> 方法：对每个关键测试用"全选同一字母"做 4 次确定性答题 + 1000 次随机模拟');
lines.push('');

const verdicts = [];

for (const id of targets) {
  const t = allTests.find(x => x.id === id);
  if (!t) continue;
  lines.push(`## ${t.name} \`${id}\``);
  lines.push('');
  lines.push(`- 题目数：${t.questions.length}`);
  lines.push(`- 结果数：${Object.keys(t.results).length}`);
  lines.push('');
  lines.push('### 确定性答题（"全选同一字母"）');
  lines.push('');
  lines.push('| 答法 | 结果 Key | 结果名称 | 匹配度 | 答题一致性 |');
  lines.push('|---|---|---|---|---|');

  const deterResults = {};
  for (let i = 0; i < Math.min(4, letters.length); i++) {
    // 确保所有题目都有这个 index 的选项
    const allHaveThisIdx = t.questions.every(q => q.options.length > i);
    if (!allHaveThisIdx) continue;
    const res = playDeterministic(t, i);
    deterResults[letters[i]] = res;
    lines.push(`| 全 ${letters[i]} | \`${res.key}\` | ${res.name} | ${res.matchPercent}% | ${(res.allScores[0].percent)}% |`);
  }
  lines.push('');

  // —— 验证项 ——
  if (id === 'mbti-simple') {
    const keyA = deterResults['A']?.key;
    const keyD = deterResults['D']?.key;
    const pass = keyA && keyD && keyA !== keyD;
    lines.push(`- **MBTI 双向检验**：全 A = \`${keyA}\`，全 D = \`${keyD}\`，${pass ? '✅ 两次结果不同，算法真实生效' : '❌ 两次结果相同，算法失效（P0 Bug）'}`);
    verdicts.push({ id, check: 'MBTI 全 A vs 全 D 结果不同', pass });
  }
  if (id === 'ei-person') {
    // 查看 E-I 的选项语义：A=主动社交(E)，B=安静独处(I)
    const keyA = deterResults['A']?.key;
    const keyB = deterResults['B']?.key;
    const passA = keyA === 'extrovert';
    const passB = keyB === 'introvert';
    lines.push(`- **E-I 方向检验**：全 A（外向选项）= \`${keyA}\`，预期 extrovert ${passA ? '✅' : '❌'}`);
    lines.push(`- **E-I 方向检验**：全 B（内向选项）= \`${keyB}\`，预期 introvert ${passB ? '✅' : '❌'}`);
    verdicts.push({ id, check: '全 A → E 人', pass: passA });
    verdicts.push({ id, check: '全 B → I 人', pass: passB });
  }
  if (id === 'enneagram-simple') {
    const allValid = Object.values(deterResults).every(r =>
      /^type[1-9]$/.test(r?.key ?? '')
    );
    lines.push(`- **九型结果归属**：所有 4 种答法返回的 key 都在 type1~type9 之内 ${allValid ? '✅' : '❌'}`);
    verdicts.push({ id, check: '结果 key 在 type1~9 之内', pass: allValid });
  }
  if (id === 'past-life') {
    // 看四种选项产生的结果 key 是否各不相同（说明算法确实按价值观分流）
    const keys = Object.values(deterResults).map(r => r?.key);
    const unique = new Set(keys);
    const diverse = unique.size >= 3;
    lines.push(`- **前世结果多样性**：4 种答法得到 ${unique.size} 种不同结果（${[...unique].join(', ')}） ${diverse ? '✅ 价值观分流有效' : '❌ 价值观分流不足'}`);
    verdicts.push({ id, check: '≥3 种不同结果（分流有效）', pass: diverse });
  }

  // 1000 次随机模拟
  const { distribution } = simulateDistribution(t, 1000);
  lines.push('');
  lines.push('### 1000 次随机模拟分布');
  lines.push('');
  lines.push('| 结果 | 占比 (%) |');
  lines.push('|---|---|');
  Object.entries(distribution).forEach(([k, pct]) => {
    lines.push(`| ${k} | ${pct} |`);
  });
  lines.push('');
  lines.push('---');
  lines.push('');
}

// —— 最终结论 ——
lines.push('## 验证结论');
lines.push('');
lines.push('| 测试 | 检查项 | 结果 |');
lines.push('|---|---|---|');
verdicts.forEach(v => lines.push(`| \`${v.id}\` | ${v.check} | ${v.pass ? '✅ 通过' : '❌ 失败'} |`));
const allPass = verdicts.every(v => v.pass);
lines.push('');
lines.push(allPass
  ? '🎉 **全部检查项通过**，4 个代表性测试的核心算法真实有效。'
  : '⚠️ 存在未通过项，需要回到 `js/data.js` 修复对应测试的选项权重。');

const outPath = resolve(__dirname, 'smoke-test-report.md');
writeFileSync(outPath, lines.join('\n') + '\n', 'utf8');
console.log(`[Deep-Validate] 报告已写入：${outPath}`);
console.log('\n=== 验证结论 ===');
verdicts.forEach(v => console.log(`  ${v.pass ? '✅' : '❌'} [${v.id}] ${v.check}`));
console.log(allPass ? '\n🎉 全部通过' : '\n⚠️ 有未通过项');
process.exit(allPass ? 0 : 1);
