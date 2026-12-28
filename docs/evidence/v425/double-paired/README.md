# 从目录与查找结果打开介绍后，防止同点连按误清进度

受测五项清单 SHA-256 为 `2956b08f7b400d7ff3e5b26b8b7aae6dc713a1c0dac498c123b24d05fad7e441`。旧版 350 ms 的同点保护已延长至 500 ms，仅考察打开介绍后第二击落在“清除进度并重答”的情境。浏览器明确认作重复点击时也应阻止。未在本轮验证推荐入口或其他跨页操作。

**8 组均实际命中，第二次点击被阻止，201 字节进度完整保留。** 之后每次主动单击均正常清除并进入第 1 题。两引擎各运行一遍，无重试。目录为 375 × 812，查找为 375 × 360，单位为 CSS 像素。

|浏览器|入口与输入|滚动和点击坐标|两次按下间隔 ms|两次点击间隔 ms|第二次 detail|随后单击间隔 ms|
|---|---|---|---:|---:|---:|---:|
|WebKit 26|目录鼠标|339 · (189, 190)|0|0|2|1755|
|WebKit 26|目录触摸|339 · (189, 190)|462|424|1|1770|
|WebKit 26|查找鼠标|1218 · (141, 190)|3|3|2|1897|
|WebKit 26|查找触摸|1218 · (141, 190)|229|240|1|934|
|Chromium 141|目录鼠标|343 · (189, 191)|0.3|0.1|2|1206.4|
|Chromium 141|目录触摸|343 · (189, 191)|162.6|162.5|2|1327.5|
|Chromium 141|查找鼠标|1232 · (141, 191)|11.5|11.5|2|1705.4|
|Chromium 141|查找触摸|1232 · (141, 191)|304.1|299.2|2|1594.8|

WebKit 的触摸按下事件均为 touch、编号 0，点击事件均为 mouse、编号 1。目录双触的 424 ms 落在 350 至 500 ms 之间，且第二次 detail 为 1，单靠系统双击判定无法覆盖。Chromium 连续两次触摸的按下与点击编号分别为 2 和 3，各自一致。

## 核对方法

每组新建隔离环境，使用已验证制品的本机同址页面、中文与减弱动态效果。用真实控件作答沟通测试前两题，到第 3 题勾选保存。先直达同址介绍测量清除按钮，再返回目录或从“本机历史”主动查找本机进度。只用窗口滚动将入口对齐清除按钮。实测两者边界，取重叠区中心，在目录卡片或查找结果上连续两次按下。中途无截图或脚本触发的页面操作。两次触摸依次发出，没有人为等候。全部时间差使用浏览器事件时间戳，0 表示时间戳相同。

只有受信事件实际命中入口与清除按钮、两次按下同点、两次 click 间隔符合保护窗口或第二次 detail 大于 1，才可验证保护。要求第二次 click 被阻止，已保存进度与原文逐字节相同，能继续且未开新题。至少等候 650 ms 后，在同一坐标再次主动单击，确认可清除并进入第 1 题。记录保留时间、指针类型、编号、目标、实际坐标、字节数和摘要，不保存进度原文。仅证明特定场景的软件模拟输入结果，未测真人触摸或真实设备。

[WebKit 原始事件](webkit/events.jsonl) · [目录双触后](webkit/catalog-touch-after.png) · [查找入口](webkit/lookup-touch-before.png) · [查找双触后](webkit/lookup-touch-after.png) · [主动清除](webkit/lookup-touch-deliberate.png)

[Chromium 原始事件](chromium/events.jsonl) · [目录双触后](chromium/catalog-touch-after.png) · [查找双触后](chromium/lookup-touch-after.png)

## 重放

在本目录运行。FIVE 指向本轮受测五项，SOURCE 指向含本地制品服务器的源码，QA_BROWSER_DIR 指向已安装 Playwright 的目录。WebKit 可用 MQ_WEBKIT_EXECUTABLE 指定。两个输出目录需尚不存在。浏览器按顺序运行。脚本仅在实际完成的每组均通过时退出 0。若实际事件超窗或未命中，原样保留回执，以可选参数筛选单组复验，例如追加 `'lookup-touch$'`。重跑时的时间、坐标和进度摘要以当次事件为准。

```sh
node check-after.mjs
DIGEST=2956b08f7b400d7ff3e5b26b8b7aae6dc713a1c0dac498c123b24d05fad7e441
node after.mjs "$FIVE" "$SOURCE" "$OUT-webkit" "$DIGEST" webkit
node after.mjs "$FIVE" "$SOURCE" "$OUT-chromium" "$DIGEST" chromium
node check-after.mjs "$OUT-webkit/events.jsonl" "$OUT-chromium/events.jsonl"
```
