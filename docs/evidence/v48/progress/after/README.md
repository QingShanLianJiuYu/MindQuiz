# MQD-196 同版未完成稿独立复验

干净检出 `20e116ef0ea8744bed799e6aacaf8d19943722a8`，本地工作台与对应 v32，Chromium 141 和 WebKit 26.0 串行。四份 JSONL 的首行记录受测 SHA、清单和工作台脚本摘要。使用虚构稿，浏览器请求限于回环检查器同源。未代签真机。

## 结果

- 桌面 1180×820 用检出的 `same-progress.mjs` 跑 green。两次实际下载的建议文件名为 `lantern-route-v2-ea0e73afbb.progress.json` 和 `lantern-route-v2-cf16a37978.progress.json`，分别对应甲、乙。前后版本的甲、乙文件本体摘要相同。10 位标识取自文件内校验字段，和整个下载的 SHA-256 分列记录。
- 同文件复读零提示。切换另一份 v2 前提示一次，指出传入和本页的标识。未核对乙、已有未保存丙时，丢弃提醒在同一框内。取消均保留当前内容，完整 v1 快照列表不变。多份进度混选及 v2 在用期间导入 v1 仍被拒。多选拒绝后取消单文件切换时原多选提示仍留在页面，确认框原文以 JSONL 的 confirm 数组为准。桌面 earlier 图记录尝试改导较早文件后的取消结果，仍应为乙。
- 补测 `marker.mjs` 使用 320×568、根字号 200% 实测 32px。乙稿改用甲文件名重导，内容相同，无提示。旧格式文件名的甲稿被识别，取消保留乙，确认后恢复甲。编辑至未保存状态时标识隐藏，主动换回乙只需一次确认。两次恢复后再导出的文件分别与原甲、原乙逐字节一致。
- 已请求下载、已核对、取消切换、确认切换四态，滚至状态区后两种引擎的十位标识均单行可见。文档宽度 320，状态区客户宽度和滚动宽度均为 222。截图展示工具按钮在大字号下逐字换行，未观察到标识被裁剪或横向溢出。原生确认框用浏览器事件记录，截图展示操作后的页面。

## 复跑

在配置了 Playwright 的匹配源码根目录运行。将 d 与 dist 指向复核脚本所在目录和对应 v32 制品。

```sh
set -e
d=docs/evidence/v48/progress/after
dist=../dist/v32
out=$(mktemp -d)
for engine in chromium webkit
do
  node docs/evidence/v48/progress/same-progress.mjs "$dist" "$out" green "$engine" > "$out/$engine.jsonl"
  node "$d/marker.mjs" "$dist" "$out" "$engine" > "$out/marker-$engine.jsonl"
done
```
