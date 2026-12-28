# 报告的“继续探索”原位连点

**目标测试已有进度且两按钮位置重合时，修订前的第二下会直接清除进度。** 目标没有进度时，初稿的第二下会开始答题。两者都无法再从介绍返回上一份未保存的完整报告。加入保护后，这四次第二下均被拦截，停留在目标介绍，已有进度原文保留。按 Esc 后上一份报告正文一致，焦点回到原推荐卡。

|实测场景|初稿点击间隔|加入保护后的间隔|第二次命中|
|---|---|---|---|
|有进度，鼠标|235.6 毫秒|241.8 毫秒|清除进度并重答|
|有进度，触控|235.7 毫秒|232.5 毫秒|清除进度并重答|
|无进度，鼠标|168.2 毫秒|244.6 毫秒|开始答题|
|无进度，触控|240.6 毫秒|131.7 毫秒|开始答题|

两版各一次 Chromium 141 单进程、单页、390 × 844 触屏模拟视口。每次用虚构选择完成团队协作 14253，不保存摘要。目标是灵魂动物，有进度时先选第一题的第三项，到第二题主动保存并退出。清除前后仅保留存储原文的哈希或空值。由应用界面写入，全程未注入草稿、模拟时钟或派发脚本点击。

1. 先用键盘从[推荐卡](initial/saved-mouse-card.png)打开介绍量取按钮位置，按 Esc 确认报告可返回、焦点在推荐卡，草稿未变化。
2. 只滚动已生成的报告，让推荐卡覆盖目标介绍的按钮中心。原位快速点两次，已有进度落点为（196，352），无进度为（68，453）。记录两个可信指针事件及点击的原始坐标、时间戳、类型、动作与默认行为。未改变布局。
3. 初稿立即进入[第 1 题且已答 0](initial/saved-touch-after.png)，浏览器后退只到[原测试介绍](initial/saved-mouse-back.png)。加入保护后仍能[查看已有进度](focus-d/saved-mouse-enter.png)或[决定是否开始](focus-d/empty-touch-enter.png)，按 Esc 回到原报告。两版返回操作不同，因为初稿已离开介绍。

所有观测间隔均在 350 毫秒内，第二次 click 的 detail 均为 2。无法从这些样本单独证明 350 至 500 毫秒间的表现、设备上实际发生率或非重复点击行为。加入保护后焦点仍会落到第二击对应按钮，后续按键需单独核对。本组未验证历史入口。

## 第二击被拦后，接着按一次 Enter

这里另起单页场景，记录第二击被拦后实际聚焦的元素。保持原焦点，使用 Playwright 向 Chromium 发一次 Enter，核对可信 keydown、keyup、是否派生 click、存储是否变化，再测试返回。两次连点的落点、虚构答卷和保存步骤与上组一致。

|场景|[先拦第二击](focus-c/results.json)|[再把焦点移回介绍标题](focus-d/results.json)|
|---|---|---|
|有进度，鼠标|136.5 毫秒，按 Enter 清除了原稿|168.9 毫秒，按 Enter 原稿保留|
|有进度，触控|124.6 毫秒，按 Enter 清除了原稿|164.7 毫秒，按 Enter 原稿保留|
|无进度，鼠标|未单测后续 Enter|318.8 毫秒，按 Enter 仍在介绍|
|无进度，触控|未单测后续 Enter|243.5 毫秒，按 Enter 仍在介绍|

- 只拦第二击时，浏览器焦点已在“清除进度并重答”。接着按 Enter，两个样本均派发一次 detail 为 0 的键盘点击，已保存进度变为空。浏览器后退只到原测试介绍。
- 焦点修订后，四组按 Enter 均未派生点击，已有记录原文未变，无进度时仍无记录。[介绍画面](focus-d/saved-mouse-enter.png)中的按钮边框不能判断键盘焦点，实际活动元素是标题。随后四次 Esc 均[回到原推荐卡](focus-d/saved-mouse-back.png)，团队报告正文哈希和点击前一致。
- 焦点修订前后的按键试验各用一个新的 Chromium 上下文和单页。触控、鼠标及按键均是自动化输入，未使用物理手机或外接键盘。所有间隔都是实测点击间隔，不能据此推断更慢的重复动作或用户行为。

## 重放点击对照

[初稿记录](initial/results.json)与[加入保护后记录](protected/results.json)各保留 4 组结果及 10 张截图摘要。点击和按键两组共选留 6 张不重复的原图，重复画面由脚本逐一比对文件哈希。在本目录运行 `node assert.mjs` 可独立核对记录和选图。重放需安装 Playwright 和 Chromium，指定对应制品 FIRST、SECOND，源码 SOURCE，两个尚不存在的输出目录 OUT_A、OUT_B。可用 QA_BROWSER_DIR 指向依赖所在包根目录。

```sh
node probe.mjs "$FIRST" "$SOURCE" "$OUT_A" fe8d8a96eef5570b745db65ba198aac7b8a82d9b85a920bfa2bf4fdff0c695fa
node assert.mjs initial "$OUT_A"
node verify.mjs "$SECOND" "$SOURCE" "$OUT_B" 2956b08f7b400d7ff3e5b26b8b7aae6dc713a1c0dac498c123b24d05fad7e441
node assert.mjs protected "$OUT_B"
```

## 重放后续按键

先用 `node focus-assert.mjs` 离线检查焦点记录、键盘事件与选图。重放需第三版制品 FINAL 和两个未使用的输出目录 OUT_C、OUT_D。两条浏览器命令应顺序执行。

```sh
node focus.mjs "$SECOND" "$SOURCE" "$OUT_C" 2956b08f7b400d7ff3e5b26b8b7aae6dc713a1c0dac498c123b24d05fad7e441
node focus-assert.mjs focus-c "$OUT_C"
node focus-final.mjs "$FINAL" "$SOURCE" "$OUT_D" 02a1d6a0d4a2966935829bfb083dad7e29e64a665559863204cfbd23e8e892bc
node focus-assert.mjs focus-d "$OUT_D"
```
