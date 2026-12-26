# 移除确认范围抽查

受测 b4f36c0b89af037f01c6befa3170f1f97fb0f3d3，five 清单 SHA-256 为 609f289c3904f501d57b607123ea3effe64ca38bd65e0d1a22be987f3107e2a1。隔离两页，先做团队协作 11111 与幸福来源 243212，逐次等到保存摘要成功，另一页再进入本机历史。仅测试取消与确认的可见性，按 Escape 撤回。实际清空另见 flow.mjs 的 clear 分支。

[Chromium](chromium-delete.jsonl) 和 [Linux WebKit](webkit-delete.jsonl) 各 20 个状态。默认字号 390×844，200% 根字号 320×568、568×320、667×375、844×390。每组依次进入第 2 条团队摘要移除与全部清除，在「取消」和「确认」分别读取可视范围。40 个状态的移除对象、不可恢复和续答保留提示与焦点均在视口内。未发现新的删除障碍。抽查[窄屏单条](webkit-delete-320-200-one-confirm.png)、[横屏单条](chromium-delete-568-200-one-confirm.png)、[横屏全部](webkit-delete-568-200-all-confirm.png)。未覆盖真机和读屏软件。

复跑时设置 SOURCE、FIVE 指向配套源码和制品，使用 Playwright 1.56.1，设置 QA_BROWSER_DIR 及相应可执行路径，从独立目录运行。
```sh
node "$TOOL/deletion.mjs" "$SOURCE" "$FIVE" chromium > chromium-delete.jsonl
node "$TOOL/deletion.mjs" "$SOURCE" "$FIVE" webkit > webkit-delete.jsonl
```
