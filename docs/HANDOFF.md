# MindQuiz 研发恢复

使用 `codex/mindquiz-development`。接管固定基线 `07a1718`，上一轮运行代码 `6f9d2d5`。收到中断后的第一步是检查 Git 分支、工作区和队列中 `RUNNING` 项。项目状态文件与 QA 记录决定最后实际验证的范围。 [状态](PROJECT_STATE.md) · [队列](TASK_QUEUE.json) · [回归记录](QA.md)

## 当前工作

- `MQD-002` 复跑接管基线已通过。逻辑题库、正误计分、真实研究入口及首屏恢复已通过。`MQD-006` 等待 `a0f7579` 继承浏览器从精确归档收尾。两次早期测试失败和初版故障提示首屏缺陷均保留。 [原始运行](evidence/p03-r03/README.md)
- 接管时工作区干净。各功能提交和测试退出均应记录精确版本。未完成的文件以 `git status --short` 为准。
- 上轮 320×600 大五研究触控重复点按已修复。保留同位置复验，不重做已经证实的修复。 [原失败和终版日志](evidence/p03-r02/README.md#50-题实跑与截图)
- `MQD-007` 和 `MQD-011` 两项发布准备的隔离演练已通过。精确归档的恢复从仓库根目录运行，失败保留并启用 Prisma 诊断复验。完成逻辑阶段全量回归后转 `MQD-008` 的记忆练习。MQ-001 至 MQ-005 的正式发行为另一项验收，全部继续开放。 [状态与证据](QA.md#v2-接管与发布准备)

```sh
git switch codex/mindquiz-development
git status --short --branch
node scripts/serve-product-candidate.mjs 5508 --research
node --experimental-default-type=module tests/ci/product-scale-browser.mjs
```

浏览器使用现行 Playwright 配置，依赖位置可用 `QA_BROWSER_DIR`。环境、Git 访问和预览问题使用云环境运行规范。新增界面可按前端设计与设计检查规范复核，仍以项目质量门和清晰的源证据为准。 [工程协作规范](../AGENTS.md) · [现行质量门](../.github/workflows/quality.yml)
