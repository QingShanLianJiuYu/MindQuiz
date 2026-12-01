# WebKit 同点同意连触复验

WebKit 26.0 在 768×1024 触控模拟实际复现误答。同一坐标第一次触摸同意，第二次触摸成为新出现的原生单选标签。两次是可信触控，随后两个 click 的 `detail` 均为 1。旧保护依赖 `detail > 1`，第二次便触发浏览器附带的 radio click 及 `change`。测试实际复现两个不同目标 `DPA-01-defer` 与 `DPA-01-pattern`。320×600 的第二触点只落在普通文字节点，属于布局对照。 [旧版与新候选完整事件](../../mq-v2/compatibility/webkit/touch-edges-verified.json)

`602489d` 以同坐标的可信触摸 `pointerdown` 识别触控，跨阶段最近 350ms、6 CSS px 内的第二触在捕获阶段阻止原生默认激活。鼠标继续沿用自己的点击次数，键盘继续原生单选操作。延迟后同一点允许有意操作。 [实际控制器](../../../../js/productPairPlanController.js)

不覆盖任何文件的精确归档 WebKit 通过 8 条。快速重复间隔 130 与 155ms 的两条重叠标签均未勾选，也未触发 `change`；不同位置的主动点击在 71 和 87ms 后成功，同一位置在 489ms 后成功。两种视口的键盘 Tab／Space、记忆三次重复数字各自通过。Chromium 的七条完整双人路径也退出 0，包括同一位置等待后的主动操作。测试为模拟触控与同设备合成答卷。 [精确 WebKit](../../mq-v2/compatibility/webkit/touch-edges-strict-exact.jsonl) · [Chromium](chromium-active.jsonl)
