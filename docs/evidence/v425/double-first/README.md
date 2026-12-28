# 首轮修复仍会在 WebKit 触摸时清除进度

**6 组保留原文，1 组短时误清，1 组超窗清除。** 两个入口都实测两次点击实际命中入口和清除按钮。同址虚构答卷原始 201 字节，已答两题，回到第 3 题。所有保留原文的组都在主动单击后正常清除并进入第 1 题。每组无脚本异常。

|浏览器|入口与输入|滚动和点击坐标|两次按下间隔 ms|两次点击间隔 ms|第二次 detail|结果|
|---|---|---|---:|---:|---:|---|
|Chromium 141|目录鼠标|343 · (189, 191)|0.3|0.2|2|保留|
|Chromium 141|目录触摸|343 · (189, 191)|212|212|2|保留|
|Chromium 141|查找鼠标|1232 · (141, 191)|0.1|0.1|2|保留|
|Chromium 141|查找触摸|1232 · (141, 191)|213.4|213.5|2|保留|
|WebKit 26|目录鼠标|339 · (189, 190)|0|0|2|保留|
|WebKit 26|目录触摸|339 · (189, 190)|340|308|1|误清|
|WebKit 26|查找鼠标|1218 · (141, 190)|0|0|2|保留|
|WebKit 26|查找触摸|1218 · (141, 190)|478|406|1|超窗清除|

[Chromium 事件](chromium/events.jsonl) · [查找入口](chromium/lookup-touch-before.png) · [保护后](chromium/lookup-touch-after.png) · [主动清除](chromium/lookup-touch-deliberate.png)

[WebKit 事件](webkit/events.jsonl) · [目录触摸 308 ms 后](webkit/catalog-touch-after.png) · [查找触摸 406 ms 后](webkit/lookup-touch-after.png)

WebKit 两次触摸原始按下均为 touch，实际 click 均为 mouse。首轮探针只记录类型和坐标，未记录 pointerId，因此不能单靠这组数据断言 ID 不同。测得 0 ms 表示浏览器给出的事件时间戳相同。查找触摸的第二次 click 在 350 ms 之外且 detail 为 1，仅记录存储变化，不能据此判定保护失效。软件模拟输入无法推算真人误触概率。

## 复核

先用 `node check-after.mjs` 离线核对本轮原始记录，包括符合窗口的误清与超窗清除。该检查的预期是复核归档事实。重跑时间会浮动，实际保护判断请使用 `after.mjs`。该脚本仅在所有测试都受保护时退出 0，本轮 Chromium 退出 0，WebKit 退出 1。
受测修复版五项清单 SHA-256 为 `fe8d8a96eef5570b745db65ba198aac7b8a82d9b85a920bfa2bf4fdff0c695fa`。保留原目录入口，另从“本机历史”主动选择“查找本机进度”，用可滚动的 375 × 360 短视口测试查找结果。改前没有这一查找入口。

每组重新创建隔离环境，先由真实控件保存同一虚构答卷。读取同址介绍的清除按钮位置，回到目录或查找结果，用窗口滚动对齐，取按钮与入口实际重叠区域的中心。以真实事件确认命中，检查第二次 click 是否被阻止、原文及摘要是否完全一致、仍能继续且未跳到题目。等待至少 650 ms 后，再主动单击同一点，确认可以清除并进入第 1 题。未命中或间隔超过 350 ms 且第二次 click 的 detail 不足 2 时，不作为守卫验证成功。

每次只运行一个引擎。重放时 FIVE 指向修复版，SOURCE 为该版源码，WebKit 可由 MQ_WEBKIT_EXECUTABLE 指定。OUT 后加引擎名的两个目录需尚不存在。脚本完整保留各组截图，归档仅附代表图。单独复验时可追加用例筛选表达式，如 `'lookup-touch$'`。

```sh
DIGEST=fe8d8a96eef5570b745db65ba198aac7b8a82d9b85a920bfa2bf4fdff0c695fa
node after.mjs "$FIVE" "$SOURCE" "$OUT-chromium" "$DIGEST" chromium
node after.mjs "$FIVE" "$SOURCE" "$OUT-webkit" "$DIGEST" webkit
```
