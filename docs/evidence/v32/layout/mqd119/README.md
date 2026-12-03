# MQD-119 限 V3.2 的焦点恢复试作

基准为 c43418cad4ea7b05b8f0207129012478ddbf9097。这个试作仅在独立源码目录构建，当前发行提交和制品未使用试作。重建的五项制品与该发行提交逐字节相同。

入站为原生历史、正在退出且仍连接的旧触发卡所属测试与新详情一致时，保留旧触发按钮。其他打开方式继续用原来的捕获规则。对已恢复焦点仍被裁切的主题卡，滚动至视口中央。生成的两个变更位于候选入口与共享弹窗的 V3.2 投影中。

用 Chromium 141.0.7390.37 和 Linux WebKit 26.0 验证 320×600 触控与 1280×800 键盘，各一轮。四轮在首次 Back 后都观察到主题 H3 暂时成为焦点，Forward 发生在旧弹窗退出计时过程中。到原计时期满，新弹窗仍可操作并从题 1、0 答案开始。第二次 Back 的原卡在视口内完整出现，焦点回到该卡。没有本机存储或 API 请求。

两种浏览器另外各通过两个边界。使用真实触控先打开灵魂动物并退回其卡片，再打开幸福来源，第二次关闭回到新卡片。全新的浏览器上下文直接打开故事详情时，关闭后回目录标题且标题可见。

试作补丁为 candidate-only.patch，可在准确提交 c43418c 的隔离源码通过 git apply --check 后再应用。正式纳入前仍需检查已设本机续答时的恢复、刷新详情以及产品范围回归。当前此为非发行候选。


后续原型留在本机隔离提交 `4badf89af2e42db9552c02a9fe36c99324c27167`（`codex/mindquiz-mqd119-review`），与此补丁一致。实际重建制品和先前试作逐字节一致。Chromium 的主动续答、返回焦点、两次刷新和清除草稿均成功。Linux WebKit 在原型和被冻结的 V3.2 均于 Forward 后第一次刷新触发页面进程崩溃，连续验证仍可重现。保留进程错误并单独运行最小环回夹具。待查清该边界再考虑合入。 [Chrome](draft-chromium.jsonl) · [WebKit 首次](draft-webkit-initial-failure.log) · [WebKit 重试](draft-webkit-confirmed-failure.log) · [冻结源码对照](draft-webkit-frozen-control-failure.log)

最终最小夹具只提供环回 HTML、一个按钮、合成存储值和浏览器原生历史。与产品脚本无关，WebKit 26 的 Forward 后刷新仍报同样的页面进程崩溃，命令退出 1。真实 Safari 和实际设备行为待验证。 [最小夹具](webkit-minimal.mjs) · [独立失败](minimal-history-reload-failure.log) · [退出码](minimal-history-reload.exit)
