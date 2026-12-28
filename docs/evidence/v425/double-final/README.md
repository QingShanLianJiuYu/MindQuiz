# 拦截连点后，按 Enter 不会清除进度

受测默认五项制品的清单 SHA-256 为 `02a1d6a0d4a2966935829bfb083dad7e29e64a665559863204cfbd23e8e892bc`。两引擎依次运行，使用全新隔离环境与同址虚构答卷。每组完成沟通测试前两题并主动保存。实测清除按钮和目录卡片或查找结果的重合位置，滚动对齐后在同一坐标双击或连续双触。以实际 click 时间戳判断 500 ms 窗口，另记按下间隔与浏览器给出的 detail。脚本没有在两次输入间增加延时。

|引擎与入口|输入|坐标|按下间隔 ms|点击间隔 ms|第二击 detail|随后主动单击间隔 ms|
|---|---|---|---:|---:|---:|---:|
|WebKit 26 目录|鼠标|(189, 190)|8|4|2|3522|
|WebKit 26 目录|触摸|(189, 190)|509|493|1|3424|
|WebKit 26 查找|鼠标|(141, 190)|0|12|2|3975|
|WebKit 26 查找|触摸|(141, 190)|322|296|1|3042|
|Chromium 141 目录|鼠标|(189, 191)|0.2|0|2|2338.8|
|Chromium 141 目录|触摸|(189, 191)|228.5|228.3|2|1987.3|
|Chromium 141 查找|鼠标|(141, 191)|0|0.3|2|1384.6|
|Chromium 141 查找|触摸|(141, 191)|161.7|161.6|2|1496.1|

**8 组均在首轮通过。** 目录为 375 × 812，查找为 375 × 360，单位为 CSS 像素。表中 0 表示两次事件时间戳相同。每组第二击都实际落在清除按钮并被拦截。拦截后及直接按 Enter 后，document.activeElement 均为介绍的 H2 标题。受信键盘按下与释放也均落在该标题，没有触发额外点击。两次核对均保留 201 字节进度原文，可继续答题。随后同点单击可主动清除并进入第 1 题。焦点由元素与事件共同确认，实屏用于核对可见内容。受测为 Playwright 驱动的浏览器，未覆盖真实设备或真人误触概率。

[WebKit 记录](webkit/events.jsonl) · [目录双触后按 Enter](webkit/catalog-touch-enter.png) · [Chromium 记录](chromium/events.jsonl) · [查找双触后按 Enter](chromium/lookup-touch-enter.png)

在本目录运行。提供受测五项制品 FIVE、同版源码 SOURCE、安装 Playwright 的 QA_BROWSER_DIR，WebKit 可由 MQ_WEBKIT_EXECUTABLE 指定。两个输出目录需尚不存在。第一个命令仅离线核对本次归档，后续命令为真实复验。重跑时间和摘要会变化，超窗或未命中的记录不能据以断言守卫成功。

```sh
node check-after.mjs
DIGEST=02a1d6a0d4a2966935829bfb083dad7e29e64a665559863204cfbd23e8e892bc
node after.mjs "$FIVE" "$SOURCE" "$OUT-webkit" "$DIGEST" webkit
node after.mjs "$FIVE" "$SOURCE" "$OUT-chromium" "$DIGEST" chromium
node check-after.mjs "$OUT-webkit/events.jsonl" "$OUT-chromium/events.jsonl"
```
