# 幸福来源报告 v3 迁移样本

两份原件来自 `1b5d9dbea3aa0e647ae59b408c7429f134831fd4` 的本机工作台，用 Chromium 141.0.7390.37 下载。该版 v32 清单 SHA-256 为 `c42d11bd46daea9c329173f193eab1cef0e5b23a0ca2b425ac99f834876f1397`。文件名中 v1、v2 表示草稿修订号，两份上游报告均为 `happiness-source-p02-r02-report-v3`。样本只用于测试，未登记为独立候选。

| 实际下载文件 | 操作 | SHA-256 |
| --- | --- | --- |
| happiness-source-v1.json | 在旧版选择幸福来源，点「修订原测试」「校验并存版」「导出 JSON」并核对下载 | `b058f6470075f3e23b729ee218ff1716b4ca4740a05df40cef799349e7c77c6b` |
| happiness-source-v2-6ec0ae05f0.progress.json | 在同一页清空测试名称，点「另存未完成稿」 | `4a9cdb0288a8ad2387058e5eec2ddb5ac1c3368021bac371db99142b8e07552d` |

[浏览器回归](../../workbench-source-browser.mjs)使用以上原件与[更早的样本](../workbench-53bcfe4/README.md)，按该页命令在当前源码与对应 v32 制品上执行。普通导入拒绝旧来源。「迁移旧版草稿或进度」经确认将报告来源更新到 v4，另存新修订。草稿保留原文、行动、选项、计分和待审状态。旧进度要补回测试名称再导出完整稿。重新导入时应与本次导出字节一致，从快照恢复会新建修订。
