# MindQuiz 持续研发状态

更新于 2026-12-02（上海时区）。当前阶段为 P03-R03，目标是交付环回研究用的原创不限时图形与逻辑挑战。

## 当前检查点

- 研发线 `codex/mindquiz-development` 从远端候选 `07a1718c66cdcfe9ecd838131a0604b03060ce11` 开始。`main` 为 `7e929d5`。Git 祖先确认 PR #2 `d1481b3`、PR #3 `c604da0` 和 P03-R01 `102f802` 已包含在候选内。远端 PR #2、#3 均为 OPEN。
- 已核对 `07a1718` 业务代码和历史功能受测 `6f9d2d5` 一致。既有 P03-R02 记录保留为历史验证，当前接管的全量固定快照复跑已开始，结论待实际退出。 [继承基线](BASELINE.md#p03-r02-·-继承与研究入口) · [上一轮证据](P03-R02.review.json)
- 正在独立编写与复核原创题库、正误计分、候选接入与报告。预定独立路径为 `/candidate/research/logic-challenge/`。默认五项和大五研究入口继续依据各自质量门验收。

## 风险、审批和下一项

MQ-001 至 MQ-005 均开放。技术工作集中在准确候选版本回归、隔离保护、内容和报告口径；正式部署及资产处置、内容权利及测评、支付与权益、数据处理政策各按批准范围签收。PR 创建沿用既有拦截，当前云环境只配置 SSH 门户。 [问题台账](ISSUES.md) · [候选门槛](ROADMAP.md)

进行中的工作和依赖以队列为准。独立项先检查实际发布文件清单和本地演练范围；逻辑挑战通过完整工程门后，切换到 P03-R04 的一个无计时记忆练习。 [任务队列](TASK_QUEUE.json) · [恢复入口](HANDOFF.md)

## 命令

```sh
git status --short --branch
git log -6 --oneline
node scripts/serve-product-candidate.mjs 5508 --research
node --experimental-default-type=module --test tests/ci/quiz.test.mjs tests/ci/product-content.test.mjs tests/ci/product-expansion.test.mjs tests/ci/product-scale.test.mjs
```

现有研究入口为 `http://127.0.0.1:5508/candidate/research/big-five/`。产品浏览器、目录、隔离 API 及账户回归按当前质量门运行。 [质量门](../.github/workflows/quality.yml) · [QA](QA.md)
