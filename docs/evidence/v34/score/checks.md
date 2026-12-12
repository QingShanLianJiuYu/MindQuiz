# MQD-156 与 MQD-157 复核

对照 `c1fabe2ef` 与修复版 `2d19c625d`。[提交与文件摘要](audit/commits.log)可用于核对输入。归档仅从日志中移除了本地工作目录前缀。

## 报告与答卷

用同一题库两份真实引擎答卷交叉传入结果和选项。[修复前](prior.log) 32 项单测有 2 项失败，沟通和幸福均接收了错配结果。[修复后](fixed.log) 全部通过。

| 检查 | 修复前 | 修复后 |
| --- | --- | --- |
| [源码、A、C 和两个 D 的 19 组加权题库](audit/audit.jsonl) | [173,232 组分项分数不同的组合中误收 50,838 组](audit/baseline.jsonl)，其中 44,736 组最高分名单不同 | 错配全拒绝，1,838 份正常卷分组报告摘要不变 |
| [沟通与幸福两项源码题库穷举](audit/neighbors.jsonl) | 只改一题的 147,456 组错配全部误收 | 错配全拒绝，8,192 份正常卷的引擎结果和报告逐份相同 |

两行有重叠，历史角色 v1 模拟输入另计。3,500 组作答不同而分项总分相同的组合按实际选项生成依据，复算无法识别是否同一会话。样本无法推断界面实际发生过混用或其发生率，未覆盖 B 和非加权题库。

## 小屏续答

A 在 320 × 568 同源双页作答 6 题后回到第 4 题。旧页重新读取进度和刷新页都能继续，六个选择保留，主动清除后从头开始。常规与 200% 根字号实测为 16 与 32 px。Chromium 调标准字号，WebKit 用根样式模拟，未测真机。

| 200% 首屏的清除按钮 | 旧文案须滚动 | “清除进度并重答” |
| --- | --- | --- |
| Chromium | [28 px](readback/before/1/chromium-after.png) | [0 px](readback/after/1/chromium-after.png) |
| WebKit | [26 px](readback/before/1/webkit-after.png) | [0 px](readback/after/1/webkit-after.png) |

前后各 4 次退出码均为 0。旧脚本允许放大后滚动再检查，修复版要求首屏可见。查看 `readback/{before,after}/*-1.jsonl` 中 `corrected-restart-initial` 和 `corrected-restart-in-view`，`*-0.jsonl` 为常规对照。

[补充交互](matrix/)两引擎各 6 组均退出 0，覆盖长报告跳转、重复触发、焦点与工作台状态，以及 C 两份按选项 ID 作答的四项并列预览。

## 复跑

在仓库根目录设置绝对路径 `OLD`、`NEW`，各含对应提交的 `source/`、`a/`、`c/`、`d/`（接回手头的事）与 `shop/`（夜市小店）。导出 `QA_BROWSER_DIR` 指向安装 Playwright 的项目目录。原测使用 Node 22.23.5、Playwright 1.56.1、Chromium 141.0.7390.37 和 WebKit 26.0。

```bash
E="$PWD/docs/evidence/v34/score"
OUT=$(mktemp -d)
(cd "$E/audit" && sha256sum -c checksums.txt && bash exact.sh "$OLD" "$NEW" "$OUT/audit")
(cd "$E/readback/before" && bash readback.sh "$OLD" "$OUT/before")
(cd "$E/readback/after" && bash readback.sh "$NEW" "$OUT/after")
bash "$E/matrix/run.sh" "$NEW" "$OUT/matrix"
```

[计分脚本退出码](audit/status)预期依次为 1、0、0。单测在两份独立源码副本中均采用新版测试文件，执行 `node --test tests/ci/product-content.test.mjs tests/ci/workbench-contract.test.mjs`，预期旧版退出 1、新版退出 0。
