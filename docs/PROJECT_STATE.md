# MindQuiz 持续研发状态

更新于 2026-12-02（上海时区）。P03-R08 已通过。当前并行核对 P04-R06 焦点及 WebKit，并验证 P05 独立制品的可维护入口。

## 当前检查点

- 研发线 `codex/mindquiz-development` 从远端候选 `07a1718c66cdcfe9ecd838131a0604b03060ce11` 开始。`main` 为 `7e929d5`。Git 祖先确认 PR #2 `d1481b3`、PR #3 `c604da0` 和 P03-R01 `102f802` 已包含在候选内。远端 PR #2、#3 均为 OPEN。
- 已核对 `07a1718` 业务代码和历史功能受测 `6f9d2d5` 一致。本次独立 Git 快照复验的 12 个进程均通过，覆盖既有五项、30 条游客及大五研究。 [复验及退出码](evidence/mq-v2/takeover/07a1718-verification.json)
- `5a0371f` 公共文件暂存已在环回静态服务器验证，首页游客五条路径通过。SQLite 使用真实迁移、合成数据和环回服务验证备份恢复，精确归档复验通过。 [本地演练及退出码](QA.md#v2-接管与发布准备)
- `a0f7579` 原创 16 题及首屏恢复完成。入口为 `/candidate/research/logic-challenge/`，启动时选 `--logic`。 [阶段证据](evidence/p03-r03/README.md) · [回归](evidence/p03-r03/final-regression.json)
- `1f4a111` 数字顺序练习五视口及继承回归通过。用 `--memory` 访问 `/candidate/research/sequence-memory/`。 [阶段证据](evidence/p03-r04/README.md)
- `3486afe` 职业活动兴趣六项浏览器及继承全量通过。用 `--career` 访问 `/candidate/research/career-interests/`。 [全量](evidence/p03-r05/final-regression.json)
- `e30423e` 同机双人计划五视口、独立同点触控及全量 17 个进程退出 0。用 `--pair-plan` 访问 `/candidate/research/pair-planning/`。 [阶段证据](evidence/p03-r06/README.md) · [全量](evidence/p03-r06/final-regression.json)
- `5562516` 决策前一问五视口及 18 个继承进程全部通过。用 `--decision-checklist` 访问 `/candidate/research/decision-checklist/`。 [定向证据](evidence/p03-r07/checklist/README.md) · [全量](evidence/p03-r07/checklist/final-regression.json)
- 最近完整受测功能 `c5fdc5a`。摘要身份及版本、三个独立入口共用启动、离线合同和两个存量显示修订通过全部 20 个进程。 [内容合同](evidence/p03-r08/content-contracts/README.md) · [全量](evidence/p03-r08/final/final-regression.json)
- 新冻结 `fc8a0c7` 已通过四个折叠来源说明的实际焦点流程，正在运行 21 个进程。独立 WebKit 在临时运行环境已启动，路径复测中。 [键盘回归](evidence/mq-v2/research-focus/README.md)

## 风险、审批和下一项

MQ-001 至 MQ-005 均开放。技术工作集中在准确候选版本回归、隔离保护、内容和报告口径；正式部署及资产处置、内容权利及测评、支付与权益、数据处理政策各按批准范围签收。PR 创建沿用既有拦截，当前云环境只配置 SSH 门户。 [问题台账](ISSUES.md) · [候选门槛](ROADMAP.md)

已核实旧 30 项的选项位置和重复权重。默认静态 17 文件仍下载完整旧库。独立的 32 文件精品制品在环回完成封闭验证，下一步移出一处共享控制器职责，避免维护两份运行实现。P03-R09 已保留静态写作研究和互动对照，真实增量价值待观察。进行中的依赖以队列为准。 [存量复核](evidence/p03-r07/position-audit/README.md) · [制品](evidence/mq-v2/candidate-closure/README.md) · [写作原型](evidence/p03-r09/discovery/README.md) · [队列](TASK_QUEUE.json) · [恢复](HANDOFF.md)

## 命令

```sh
git status --short --branch
git log -6 --oneline
node scripts/serve-product-candidate.mjs 5508 --research
node scripts/serve-product-candidate.mjs 5509 --logic
node scripts/serve-product-candidate.mjs 5510 --memory
node scripts/serve-product-candidate.mjs 5511 --career
node scripts/serve-product-candidate.mjs 5512 --pair-plan
node scripts/serve-product-candidate.mjs 5513 --decision-checklist
node --experimental-default-type=module scripts/inspect-content-contracts.mjs
node --experimental-default-type=module --test tests/ci/quiz.test.mjs tests/ci/product-content.test.mjs tests/ci/product-expansion.test.mjs tests/ci/product-scale.test.mjs
```

现有研究入口为 `http://127.0.0.1:5508/candidate/research/big-five/`。产品浏览器、目录、隔离 API 及账户回归按当前质量门运行。 [质量门](../.github/workflows/quality.yml) · [QA](QA.md)
