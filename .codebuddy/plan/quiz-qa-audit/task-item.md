# 实施计划：19 个已上线测试的准确性自检与优化

> 本清单把需求文档拆成 **10 个可独立交付的编码/验证任务**，每个任务必须产出真实证据（代码修改 / 日志 / 截图 / 报告文件）。全部任务只改前端 5 个文件：`js/data.js`、`js/tests.js`、`js/main.js`、`js/components.js`、`css/style.css`，以及在 `qa-output/` 目录下输出报告。

---

- [ ] 1. 搭建自检工具链：在 `js/tests.js` 中新增 `simulateDistribution` 与 `auditAllTests` 工具函数
   - 新增 `simulateDistribution(testId, rounds=1000)`：对指定测试随机答题模拟 1000 次，返回 `{resultId: 占比%}` 对象
   - 新增 `auditAllTests()`：遍历 `allTests`，调用上面的模拟函数，对任一结果 >40% 或 <5% 在 console 标红告警
   - 在浏览器 Console 绑定 `window.__quizAudit = { simulateDistribution, auditAllTests }` 以便手工触发
   - _需求：1.1、1.2、1.3、8.1_

- [ ] 2. 跑一轮 `auditAllTests()` 并产出 `qa-output/distribution-report.md`
   - 启动前端（VSCode Live Server 或 `python -m http.server`），在浏览器 Console 运行 `__quizAudit.auditAllTests()`
   - 把 19 个测试 × N 个结果的分布百分比整理成 Markdown 表格写入报告文件
   - 对每个测试判定：✅ 均衡 / ⚠️ 需调整 / ❌ 严重倾斜，并列出告警清单
   - _需求：1.1、1.5、8.1_

- [ ] 3. 修复分布不均衡的测试：调整 `js/data.js` 中权重/阈值/选项
   - 针对任务 2 报告中标 ⚠️ 或 ❌ 的测试，逐个优化：调整选项 score、补充中间选项、微调 result 判定阈值
   - 每改一个测试立即重跑 `simulateDistribution(testId, 1000)` 复验，直到所有 result 占比落在 5%-40% 区间
   - 修复记录追加到 `qa-output/distribution-report.md` 的"修复记录"章节
   - _需求：1.4、8.3_

- [ ] 4. 深度真人验证 4 个代表性测试（MBTI / E-I / 九型 / 前世身份）
   - 用浏览器真实答题，每个测试跑 2 轮（全正向 + 全反向），记录输入序列与结果
   - 验证 MBTI 两次结果必须不同、E-I 与 MBTI 首字母一致、九型返回 9 种之一、前世文案与答案价值观一致
   - 结果写入 `qa-output/smoke-test-report.md` 的"深度验证"章节，发现 P0 Bug 立即回 `js/data.js` 或 `js/tests.js` 修复
   - _需求：2.1、2.2、2.3、2.4、2.5、2.6_

- [ ] 5. 全链路冒烟：19 个测试端到端点击跑通 + Console 零 error
   - 使用浏览器自动化（agent-browser skill）或手动依次点击 19 张卡片，走完"点开 → 答完 → 结果页 → 分享"全流程
   - 每个测试截图结果页，打开 DevTools Console 截图确认 0 条红色 error
   - 结果清单写入 `qa-output/smoke-test-report.md`，任何断裂点记录"断裂点 + 原因 + 截图路径"
   - _需求：4.1、4.2、4.3、4.4、4.5、8.2_

- [ ] 6. 文案质量审阅：三段式改写低质结果文案
   - 用脚本或人工扫描 `js/data.js` 中所有 `results[].description`，标出不满足"三段式 + 80-150 字 + 无空泛开头"的条目
   - 逐条改写：核心特质（具体形容）+ 典型场景（一个生活片段）+ 可执行建议（一句话行动）
   - 对比 16personalities 文案风格，确保具体性、代入感、可操作性 ≥7/10 主观打分
   - _需求：3.1、3.2、3.3、3.4、3.5_

- [ ] 7. 验证账号 / 积分 / 订单 / admin 后台 5 面板
   - 启动后端（`backend/` 目录 npm start，3001 端口），注册新账号 → 完成一次测试 → 检查积分徽章刷新 → 进入充值页 → 打开 admin.html
   - 5 面板（用户/订单/积分/统计/风控）逐个截图确认加载正常
   - 结果写入 `qa-output/backend-report.md`，失败接口记录"URL + 状态码 + 请求体"；支付回调若无法真测明确标注"未验证+假设判定"
   - _需求：5.1、5.2、5.3、5.4、5.5、8.5_

- [ ] 8. UX 对标修复：至少落地 3 项优化到 `main.js` / `components.js` / `style.css`
   - 列出 ≥5 条"相对 16personalities 的差距"写入 `qa-output/final-report.md` 的"UX 差距"章节
   - 从中挑 ≥3 项实际修复：推荐优先级 — ①答题进度条加百分比 ②结果页补齐"再测一次/换一个/分享"三出口 ③答题支持回退上一题
   - 手机端视口（375×812）复验 19 个测试无布局错位，截图 2-3 张代表性页面存档
   - _需求：6.1、6.2、6.3、6.4、6.5_

- [ ] 9. 5 维度质量打分 + 3 条风险自查
   - 在 `qa-output/final-report.md` 中按功能完整性 / 稳定性 / 可维护性 / 安全性 / 用户体验 5 个维度逐项打分（1-10）并写理由
   - 任一维度 <7 分，回前面任务再优化一轮；若本轮不改需明确注明"原因 + 何时改"
   - 列出至少 3 条"最可能出问题的地方"（如：前端纯静态被爬、积分可被刷、支付回调伪造、admin 无鉴权等）
   - _需求：7.1、7.2、7.3_

- [ ] 10. 交付最终报告 `qa-output/final-report.md`
   - 用大白话回答 6 问：项目能做什么 / 测了啥 / 修了啥 / 优化了啥 / 打了多少分 / 还有什么风险
   - 汇总前 9 个任务的产出链接：distribution-report.md、smoke-test-report.md、backend-report.md、截图目录
   - 附"本次禁改清单"对照：确认未新增到 30 个、未改 Prisma schema、未接 LLM、未动支付接入
   - _需求：7.4、7.5、9.1、9.2、9.3、9.4、9.5_
