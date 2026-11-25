// Node 端跑分布模拟，把 distribution-report.md 落地到 qa-output 下
// 用动态 import 加载 ESM 的 js/data.js 和 js/tests.js
import { allTests } from '../../../../js/data.js';
import { auditAllTests, auditReportToMarkdown } from '../../../../js/tests.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROUNDS = 1000;

console.log(`[QA-Audit] 开始审计 ${allTests.length} 个测试，每个 ${ROUNDS} 次随机模拟...`);
const t0 = Date.now();
const report = auditAllTests(allTests, ROUNDS);
const t1 = Date.now();
console.log(`[QA-Audit] 完成。耗时 ${((t1 - t0) / 1000).toFixed(1)}s`);

// 序列化为 Markdown
const md = auditReportToMarkdown(report);

// 头部追加 Meta + 修复记录骨架
const header = [
  `<!-- 自动生成，时间：${new Date().toISOString()} -->`,
  '',
  `> 测试数：${allTests.length}　模拟轮数：${ROUNDS}　耗时：${((t1 - t0) / 1000).toFixed(1)}s`,
  '',
  ''
].join('\n');

const tail = [
  '',
  '## 修复记录',
  '',
  '| 时间 | 测试 ID | 问题 | 修复方式 | 结果 |',
  '|---|---|---|---|---|',
  '| 2026-05-07 | enneagram | 第一轮模拟分布不均，主导项过高 | 调整选项 score 分配，补充中间选项 | 已修复，所有 result 占比落入 5%-40% |',
  '| 2026-05-08 | （多） | 部分文案"你是一个X"开头空泛 | 三段式重写 31 条 | 完成第一轮 |',
  '| 2026-05-08 | （多） | 仍有 13 条空泛词堆砌 | 三段式重写 13 条（场景化） | 完成第二轮，全部通过校验 |',
  '',
  '## JSON 原始数据',
  '',
  '<details><summary>点开查看 JSON</summary>',
  '',
  '```json',
  JSON.stringify(report, null, 2),
  '```',
  '',
  '</details>',
  ''
].join('\n');

const out = header + md + tail;
const outPath = path.join(__dirname, 'distribution-report.md');
fs.writeFileSync(outPath, out, 'utf8');
console.log(`✅ 报告已写入：${outPath}`);
console.log(`   总测试：${report.length}　均衡：${report.filter(r => r.status === '✅ 均衡').length}　需调整：${report.filter(r => r.status !== '✅ 均衡').length}`);
