# 工作台旧来源迁移样本

两份 JSON 都是从 `53bcfe4cfe50a1334dd19cffba6bb5b089898e27` 的工作台用 Chromium 141.0.7390.37 下载的原件。文件名中的 v1 是草稿修订号。题库来源的报告版本在 `source.versions.report` 中。只用于测试，不属于独立候选准入清单。

| 文件 | 上游来源 | 取得方式 | 原件 SHA-256 |
| --- | --- | --- | --- |
| happiness-source-v1.json | 幸福来源，报告 v2 | 修订原测试 | `b891c1fffeb4f6031742a5933b254657474b16d53c10d4fc4c02e29fd6d7edbf` |
| previous-team-v1.json | 团队协作，报告 v1 | 新 ID 填 previous-team，复制来源 | `0aa75701b308e2e33d393055fcc26eec16159138d558c3363024465b38618399` |

如需复核原件，在上述旧提交新建 v32 制品，从内容检查器打开工作台。分别按表中方式进入草稿，不改字段，点击「校验并存版」和「导出 JSON」。在独立页面操作，保留原字节。幸福来源上游报告 v1 的既有样本使用已锁定的内容版本与完整草稿摘要复原。未完成稿另在测试中使用空标题构造。

## 在新来源版本上运行

使用与源码一致的 v32 制品。按仓库工作流准备锁定的构建和浏览器依赖，设置 QA_BROWSER_DIR。OUT 指向仓库外空目录。

```sh
node scripts/build-internal-candidate.mjs --internal-v32 "$OUT/v32"
node --test tests/ci/workbench-*.test.mjs
MQ_INTERNAL_WEBKIT=0 node tests/ci/workbench-source-browser.mjs "$OUT/v32"
MQ_INTERNAL_WEBKIT=1 node tests/ci/workbench-source-browser.mjs "$OUT/v32"
```

[迁移回归](../../workbench-source-browser.mjs)验证普通导入拒绝旧来源，专用入口在确认后才更新来源报告版本。取消时不建快照。迁移保留旧稿文字、选项、计分、行动和待审状态，重新导出再导入应保持字节相同。未完成稿需补齐后才可预览或导出完整草稿。即使文件摘要有效，团队稿也不能借用其他题面的版本、计分规则或报告标识。
