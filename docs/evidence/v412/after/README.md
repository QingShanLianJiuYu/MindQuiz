# 本机历史焦点修正复核

受测 2b7d26b509d56e7e1fc014e84a5db9d22f96a706，five 清单 SHA-256 为 a06375c4996bd82e040704499b7c74b6582d4605c772225752df7e43ad9d1dbd。390×844 视口，[Chromium 141](chromium-flow.jsonl) 和 [Linux WebKit 26](webkit-flow.jsonl) 串行。两引擎各两条路径通过。合成答卷，未使用真机或读屏软件。

1. 按显示顺序以 Enter 完成团队 11111 并主动保存摘要。另一同源页打开本机历史，展开「小行动 · 落实交接」。
2. 保存页分别清除全部，或改答 31425 并确认替换。阅读页已撤回原摘要与行动，焦点移至状态标题。未自动显示新结果。
3. 连按六次 Tab、一次 Shift+Tab，均聚焦于「返回本机历史」，焦点框可见。没有移动底页或误开测试。对照[清除后第一次 Tab](chromium-clear-tab1.png)和[替换后第六次 Tab](webkit-replace-tab6.png)。
4. 按 Enter 关闭弹窗。清空后聚焦[本机历史标题](webkit-clear-return.png)，替换后聚焦[新摘要行](chromium-replace-return.png)。两者都在视口内。

日志中 visible 表示弹窗没有 hidden 类，inside 表示当前焦点在弹窗内。结合 top、bottom 和实屏判断是否可见。脚本等待弹窗处于活动状态、字体完成和三帧绘制，等待上限放宽至 45 秒。仅通过键盘操作和正常的替换确认处理数据。

## 复跑

使用 Node 22 和 Playwright 1.56.1，设置 QA_BROWSER_DIR、相应浏览器可执行路径。TOOL 为本证据目录，SOURCE、FIVE 为上述受测源码和配套五项制品。以下在独立空目录执行。

```sh
for engine in chromium webkit
do
  node "$TOOL/flow.mjs" "$SOURCE" "$FIVE" "$engine" green > "$engine-flow.jsonl" || exit 1
done
node "$TOOL/verify.mjs"
```

在本目录直接运行 `node verify.mjs` 可复核已有日志的受测版本、焦点、背景滚动、关闭后位置和页面错误。
