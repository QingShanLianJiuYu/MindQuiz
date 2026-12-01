# MindQuiz 持续研发状态

更新于 2026-12-02（上海时区）。P03-R08 与 P04-R06 量表焦点已通过。当前复验 P05 共享模态职责、P03-R06 连触与 P03-R07 旧报告表述。

## 当前检查点

- 研发线 `codex/mindquiz-development` 从远端候选 `07a1718c66cdcfe9ecd838131a0604b03060ce11` 开始。`main` 为 `7e929d5`。Git 祖先确认 PR #2 `d1481b3`、PR #3 `c604da0` 和 P03-R01 `102f802` 已包含在候选内。远端 PR #2、#3 均为 OPEN。
- 已核对 `07a1718` 业务代码和历史功能受测 `6f9d2d5` 一致。本次独立 Git 快照复验的 12 个进程均通过，覆盖既有五项、30 条游客及大五研究。 [复验及退出码](evidence/mq-v2/takeover/07a1718-verification.json)
- `5a0371f` 公共文件暂存已在环回静态服务器验证，首页游客五条路径通过。SQLite 使用真实迁移、合成数据和环回服务验证备份恢复，精确归档复验通过。 [本地演练及退出码](QA.md#v2-接管与发布准备)
- `a0f7579` 原创 16 题及首屏恢复完成。入口为 `/candidate/research/logic-challenge/`，启动时选 `--logic`。 [阶段证据](evidence/p03-r03/README.md) · [回归](evidence/p03-r03/final-regression.json)
- `1f4a111` 数字顺序练习五视口及继承回归通过。用 `--memory` 访问 `/candidate/research/sequence-memory/`。 [阶段证据](evidence/p03-r04/README.md)
- `3486afe` 职业活动兴趣六项浏览器及继承全量通过。用 `--career` 访问 `/candidate/research/career-interests/`。 [全量](evidence/p03-r05/final-regression.json)
- `e30423e` 同机双人计划五视口、独立同点触控及全量 17 个进程退出 0。用 `--pair-plan` 访问 `/candidate/research/pair-planning/`。 [阶段证据](evidence/p03-r06/README.md) · [全量](evidence/p03-r06/final-regression.json)
- `5562516` 决策前一问五视口及 18 个继承进程全部通过。用 `--decision-checklist` 访问 `/candidate/research/decision-checklist/`。 [定向证据](evidence/p03-r07/checklist/README.md) · [全量](evidence/p03-r07/checklist/final-regression.json)
- `c5fdc5a` 的摘要身份及版本、独立入口复用、离线合同和两个存量显示修订通过全部 20 个进程。 [内容合同](evidence/p03-r08/content-contracts/README.md) · [全量](evidence/p03-r08/final/final-regression.json)
- `fc8a0c7` 的 21 项均通过。隔离 WebKit 完成 16 条代表性流程和六条焦点。Safari、真实设备及完整读屏仍在独立验收范围。 [键盘回归](evidence/mq-v2/research-focus/README.md) · [WebKit](evidence/mq-v2/compatibility/webkit/README.md)
- 最近完整受测功能 `b6bb64e`，21 项退出 0，38 份实际精品 PNG 同原版。包括 `602489d` 的跨引擎连触和共用模态职责。新临时制品复用真实模块，33 文件和 10 条流程另有证据。 [连触](evidence/p03-r06/webkit-consent/README.md) · [模态回归](evidence/mq-v2/modal-slice/final/final-regression.json) · [制品验证](evidence/mq-v2/candidate-closure-modal/README.md)
- `6ecf3bd` 的旧锁定及完整报告定向通过。精确全量 20/21，唯一失败为定向复现的旧目录焦点时机，保留原始失败。 [完整报告](evidence/p03-r07/full-report/README.md) · [旧焦点](evidence/mq-v2/catalog-focus/README.md)
- `cce38ef` 移除旧百分比显示，完整报告列出原分。两套精确归档五条视觉操作复验已通过。 [原分复核](evidence/p03-r07/raw-points/README.md)
- `8adbf7f` 游客目录保留同一个开始控件及对话框返回焦点。`fbb5324` 另外抽取共用作答状态，并在 WebKit 复验焦点。新冻结 223 单元已过，13 条可靠性及继承套件继续运行。 [焦点](evidence/mq-v2/catalog-focus/README.md) · [作答模块](evidence/mq-v2/attempt-slice/README.md)

## 风险、审批和下一项

MQ-001 至 MQ-005 均开放。技术工作集中在准确候选版本回归、隔离保护、内容和报告口径；正式部署及资产处置、内容权利及测评、支付与权益、数据处理政策各按批准范围签收。PR 创建沿用既有拦截，当前云环境只配置 SSH 门户。 [问题台账](ISSUES.md) · [候选门槛](ROADMAP.md)

已核实旧 30 项的选项位置和重复权重。默认老站独立暂存 19 文件，仍下载完整旧库。34 文件精品制品复用作答和模态模块，已过环回封闭验证。下一步验证可维护的真实候选路由边界。P03-R09 的原创静态写作和互动对照待观察真实增量价值。 [存量复核](evidence/p03-r07/position-audit/README.md) · [34 文件制品](evidence/mq-v2/candidate-closure-attempt/README.md) · [写作原型](evidence/p03-r09/discovery/README.md) · [队列](TASK_QUEUE.json) · [恢复](HANDOFF.md)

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
