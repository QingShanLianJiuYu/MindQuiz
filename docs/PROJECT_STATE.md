# MindQuiz 持续研发状态

更新于 2026-12-02（上海时区）。当前阶段为 P03-R05，正在接入六维职业活动兴趣研究候选。

## 当前检查点

- 研发线 `codex/mindquiz-development` 从远端候选 `07a1718c66cdcfe9ecd838131a0604b03060ce11` 开始。`main` 为 `7e929d5`。Git 祖先确认 PR #2 `d1481b3`、PR #3 `c604da0` 和 P03-R01 `102f802` 已包含在候选内。远端 PR #2、#3 均为 OPEN。
- 已核对 `07a1718` 业务代码和历史功能受测 `6f9d2d5` 一致。本次独立 Git 快照复验的 12 个进程均通过，覆盖既有五项、30 条游客及大五研究。 [复验及退出码](evidence/mq-v2/takeover/07a1718-verification.json)
- `5a0371f` 公共文件暂存已在环回静态服务器验证，首页游客五条路径通过。SQLite 使用真实迁移、合成数据和环回服务验证备份恢复，精确归档复验通过。 [本地演练及退出码](QA.md#v2-接管与发布准备)
- `a0f7579` 原创 16 题及首屏恢复完成。入口为 `/candidate/research/logic-challenge/`，启动时选 `--logic`。 [阶段证据](evidence/p03-r03/README.md) · [回归](evidence/p03-r03/final-regression.json)
- 最新完整受测功能提交 `1f4a111`，数字顺序练习五种视口、触控修复和独立开关已通过，15 个全量进程退出 0。入口为 `/candidate/research/sequence-memory/`，启动时选 `--memory`。 [阶段证据](evidence/p03-r04/README.md) · [回归](evidence/p03-r04/final-regression.json)
- `3486afe` 职业活动兴趣冻结版的六个浏览器检查已通过。用 `--career` 访问 `/candidate/research/career-interests/`。全量继承回归收尾。 [实跑](evidence/p03-r05/README.md)

## 风险、审批和下一项

MQ-001 至 MQ-005 均开放。技术工作集中在准确候选版本回归、隔离保护、内容和报告口径；正式部署及资产处置、内容权利及测评、支付与权益、数据处理政策各按批准范围签收。PR 创建沿用既有拦截，当前云环境只配置 SSH 门户。 [问题台账](ISSUES.md) · [候选门槛](ROADMAP.md)

进行中的工作和依赖以队列为准。P03-R05 已实际启动。O*NET 的工具改编包括翻译，引入改编产品前需要针对指定受众、用途的验证研究。采用独立原创活动题和已有多维计分，进一步进行题目复核和全量工程验收。 [来源与许可](evidence/p03-r05/ONET-preflight.md) · [队列](TASK_QUEUE.json) · [恢复](HANDOFF.md)

## 命令

```sh
git status --short --branch
git log -6 --oneline
node scripts/serve-product-candidate.mjs 5508 --research
node scripts/serve-product-candidate.mjs 5509 --logic
node scripts/serve-product-candidate.mjs 5510 --memory
node scripts/serve-product-candidate.mjs 5511 --career
node --experimental-default-type=module --test tests/ci/quiz.test.mjs tests/ci/product-content.test.mjs tests/ci/product-expansion.test.mjs tests/ci/product-scale.test.mjs
```

现有研究入口为 `http://127.0.0.1:5508/candidate/research/big-five/`。产品浏览器、目录、隔离 API 及账户回归按当前质量门运行。 [质量门](../.github/workflows/quality.yml) · [QA](QA.md)
