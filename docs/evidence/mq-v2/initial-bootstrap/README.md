# 环回候选首屏依赖恢复

精确基线 `1b55a5dbbd2480826417d80f39887b079dbd6c01`。用 Chromium 156、真实环回 HTTP 延迟及 503 检查目录和直达大五各两种视口。`/js/data.js` 是主模块必须在启动前取得的旧数据依赖。仍在等待时，320×600 和 1440×900 均实际绘出旧站品牌和「随机开始一个测试」。真鼠标或触控点下按钮，候选没有开始。返回 503 后该界面一直保留。对照放行同一次请求，取得 200 后两个入口均可到第 1 题。此处已有的动态模块加载失败界面无法介入更早的静态依赖。 [旧版请求、绘制和点击记录](baseline-chromium.jsonl) · [320×600 旧失败截图](baseline-short-catalog.png)

在旧页面单独扣留候选布局 CSS，两种视口在响应前均没有首次绘制。旧样式原样阻塞加载时，单加一段静态等待文字也无法在 CSS 不可用期间显示。候选修订以可先绘制的局部页面提供等待、原生刷新和适当的目录返回。正式内容继续在现有关键样式加载后启动。旧默认静态站、候选入口许可及后端路径另行验证。 [样式基线](baseline-css-hold.jsonl)

## 精确修订 `194bb26`

守卫 HTML 先提供浏览器原生恢复链接并隐藏旧界面。关键样式支持独立加载，准备好后再执行现有主模块，当前研究的专用样式也属于此门槛。遇到静态依赖错误，停在可读恢复区。引导脚本本身不可用时，静态刷新和目录链接仍可操作。禁用脚本时明确说明需要 JavaScript。只有当前环回地址和精确候选标记进入新流程。

- Chromium 两视口共 26 条已过，包含正常入口、真实延迟、503、刷新、返回、关闭脚本与旧标记移除。另有 38 条实际路径及响应头检查，CSS 在同一次冷启动各只请求一次。既有加新启动用例共六条，默认老站 19 文件逐字节一致。 [范围和观测](chromium-observations.json) · [路径及响应头](registered-reload.json) · [永久回归](inherited-bootstrap.jsonl)
- 独立 WebKit 26.0 在 320×600 完成五条，有真实触控及键盘操作。真 503 后首屏焦点进入恢复标题，点击刷新恢复目录五项。候选 CSS 延迟时可见恢复链接，样式放行后焦点进入目录标题。引导脚本 503 时用 Tab 和 Enter 在同一路径正常获取新文档，回到正确的精品介绍。移除标记后加载原来 30 个旧卡片。一次冷加载中关键样式各一条实际 GET。源码哈希与 `194bb26` 匹配。 [独立观测](webkit.json) · [CSS 挂起截图](proposed-css-held.png) · [恢复截图](proposed-data-503.png)
- 上述源码组合到 `400a979`，精确 22 个进程退出 0，六条启动检查包括新恢复。旧默认实际发出 19 文件，候选启动模块 404。 [组合全量](final/final-regression.json) · [实际旧版制品](final/default-stage-browser.jsonl)

一次 Chromium 视觉捕获发生浏览器上下文关闭，另一次选择器未取得 `<noscript>` 文字，最初等候层也曾挡住去标记夹具。三次独立调整及证据哈希保留在总记录，最终使用真实绘制、原生链接与旧站正向验证。WebKit 的首次截图埋点也单独保留。完整运行版本以 QA 最后冻结记录为准。 [过程与复验](chromium-observations.json) · [WebKit 初次夹具](webkit-initial-instrumentation.json)

```sh
node --experimental-default-type=module tests/ci/product-standalone-bootstrap-browser.mjs
node --test tests/ci/public-files.test.mjs
```
