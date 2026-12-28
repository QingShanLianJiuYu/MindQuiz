# V4.21 · 预览后回到报告

MQD-234。五项 87d6267，Chromium 375 × 812。沟通 444314 切到第六题开场、展开计分。从[分享](before/share-preview.png)和[探索](before/explore-preview.png)按屏幕按钮能返回，改按 Escape 两次分别落在[首页](before/share-escaped.png)和[目录](before/explore-escaped.png)。[改前记录](before.jsonl)中 returned 两次均为 false，localStorage 与 sessionStorage 为空，脚本退出 1。完整报告无法从历史再打开。此处比首页提示的影响更直接，已有两处明确的返回控件，复用原有行为即可。浏览器原生导航另行保留。

指定已备妥 Playwright 的 QA_BROWSER_DIR，从仓库根目录执行。FIVE 为制品目录，OUT 为尚不存在的截图目录。

```sh
node docs/evidence/v421/escape.mjs "$FIVE" "$OUT" chromium
```

## 同一操作复测

此前所有预览的 Escape 都直接关闭整个面板。独立检查设计 F08 及原有路由，只有真正从报告进入的下一项介绍才挂载「返回上一份报告」。现在先处理确认框，保留输入法和按住键的防护，再由当前预览的返回按钮恢复报告和焦点。普通报告依然可以用 Escape 离开。未改动浏览器后退、前进、刷新和开始下一项的行为。

- [Chromium](after.jsonl) 和 [WebKit](after-wk.jsonl) 的五项 5925acdc… 均恢复第六题开场、展开计分及原焦点，按住 Escape 只返回一次，松开再按可以退出。两种存储均为零条。实屏分别见[探索卡](after/explore-escaped.png)、[分享按钮](after/share-escaped.png)和 [WebKit](after/webkit-share.png)。
- 新增的狐狸键盘用例在改前五项等待分享触发按钮 6 秒后超时。只选取该场景，改后[五项 Chromium](fox-chromium.jsonl)、[十二项 WebKit](fox-webkit.jsonl)通过，展开和主动收起、先允许再关闭分享、重新打开默认未勾选、返回后的 Tab 与最终回到目录均核对。完整套件在托管环境另记。

## 托管复核

[969d6a4 的六组检查](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52285681268)全部通过。五项 5925acdc、十二项 be5a9ee4 在 Chromium 和 WebKit 各过 [9 条报告返回](navigation.json)和 [39 条草稿检查](hosted.json)。[交互记录](views.json)另含六组键盘焦点、场景切换和两内核各 20 个工作台升级。此处覆盖了沟通和暂忙回执的后续集成。保留 [dab4d2a 取消](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52280751845)和 [87d6267 等待失败](../v420/README.md)的独立记录。
