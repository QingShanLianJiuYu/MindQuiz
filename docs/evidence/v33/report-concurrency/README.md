# MQD-134 · 替换确认期间另一页清除摘要

在 `de88472a6404d957073015675bbe8dde5a4d4f09` 的独立构建目录应用 [MQD-133](../report-replace/confirm.patch)。Chromium 141、Linux WebKit 26 分别用同一上下文的两个标签页实测。未修改五项源码、工作台和正式制品，未注入或手工删除存储记录。

甲页实际完成海豚并主动保存，再完成狐狸，点击保存后保留原生确认框。乙页看到同一海豚摘要，真实点击清除。在接受甲页对话框之前，乙页记录按钮已消失且存储键为空。清除动作限时 2.5 秒，观察窗口 3.5 秒，超时单列退出 2。本次均观察到清除。

| 试作 | Chromium / WebKit 退出码 | 甲页确认后 |
| --- | --- | --- |
| MQD-133 | 1 / 1 | 两页都出现狐狸，违反保留清除的断言。 |
| [同步重读](synchronous.patch) | 1 / 1 | 仍写入狐狸，确认返回后立即重读不足以发现另一页的变化。 |
| [下一任务重读](recheck.patch) | 0 / 0 | 两页保持空，提示摘要有变化且此次未保存，用户重新主动点击后才保存狐狸。 |
| 下一任务重读，单页回归 | 0 / 0 | 首次无提示，取消保持旧字节和按钮焦点。确认后仅留新摘要，回退后可读、可清除。 |

下一任务重读让浏览器有机会处理阻塞确认期间的跨页更新。等待期间暂时禁用按钮，恢复后复核答题会话和对应条目。仅在内存比较原摘要，不扩充持久字段。**未验收乙页替换同一测试、两页同时首次保存或最终检查与写入之间的竞争。没有事务或原子性保证。** 下一项应验证另一页替换以及并行首次保存。

## 复验

[命令、原始错误、页面读数、提示及摘要](processes.json)包含四次构建，其中第二次未带参数仍为原试作。首次同步试验时重读文件为 synchronous.patch。最终浏览器脚本在确认后增加等待保存状态的语句，所有原断言保留。[单页回归差异](single.patch)只更新试作清单摘要并等待确认操作完成。各版均通过自己的制品校验。

从仓库根目录设置 `E="$PWD/docs/evidence/v33/report-concurrency"`、新的外部绝对目录 OUT 和已安装 Playwright 的 QA_BROWSER_DIR。S 指向包含原五项 beeb059 干净源码 source 和制品 a 的目录。

```sh
mkdir "$OUT/async"
bash "$E/prepare.sh" "$OUT/async" --guard
cp "$E/../report-replace/check.mjs" "$OUT/single.mjs"
(cd "$OUT" && git apply "$E/single.patch")
for engine in chromium webkit; do
  timeout 40s node "$E/two-tabs.mjs" "$OUT/async" "$engine"
  timeout 40s node "$OUT/single.mjs" "$S/source" "$S/a" "$OUT/async" "$engine"
done
```
