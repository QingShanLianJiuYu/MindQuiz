# MQD-119 · 同一文档中多级返回后刷新

V4.36 的预览增加了一层浏览器历史。在 183e4c3 的质量运行 52563659768，作业 162637176423 两次关系练习都在第 190 行 page.reload 崩溃。90a86d5 干净检出同样复现。[初始日志](before.tap)与[等待报告后重试](continuous.tap)保留首错，移除本机前缀和颜色控制符。

## 最小对照

用同一套 Playwright 1.56.1 与 Linux WebKit 26.0。QA_BROWSER_DIR 设为安装 Playwright 的包目录，在仓库根执行以下命令。静态页只提供三个按钮，既不加载心测，也不读写存储。脚本分别记录每种组合的结果，需读 crash 字段，退出码不能视为浏览器通过。

```sh
node docs/evidence/v436/webkit/control.mjs
node docs/evidence/v436/webkit/variants.mjs
node docs/evidence/v436/webkit/boundary.mjs
```

[第一组](control.jsonl)直接进入详情再做两轮预览返回，或从目录重开详情但不预览，均可刷新。从目录重开后增加一轮或两轮预览返回，再刷新就崩溃。换成页面内 reload 或重新导航到该 URL 仍崩溃。[第二组](variants.jsonl)只打开一次详情也可复现。空状态、片段、不同路径和 replaceState 均未消除。[第三组](boundary.jsonl)在开始两轮预览前从同一上下文重新访问详情地址通过，用刷新代替这次访问仍崩溃。这些结果只说明纯静态页也受影响，无法推断设备 Safari 的表现。

## 关系练习

```sh
node --test tests/ci/product-relationship-browser.mjs
MQ_INTERNAL_WEBKIT=1 node --test tests/ci/product-relationship-browser.mjs
MQ_UNINTERRUPTED_HISTORY=1 MQ_INTERNAL_WEBKIT=1 node --test tests/ci/product-relationship-browser.mjs
```

[Chromium 原路径](chromium.tap)保留从目录进入、退出、再次进入、两份不同报告、同一邀请图、实际下载字节、分享返回、刷新和无存储的连续验证。只有锁定的 Linux WebKit 26.0 默认在重开介绍后核对路径和写入，再直接访问同一详情地址。继续用原浏览器上下文实答两遍、下载并核对、返回、刷新。两内核都在刷新前额外确认四向并列报告和焦点已恢复。[WebKit 分段](direct.tap)单列，最后一条命令运行完整连续路径。

原组合继续 BLOCKED。待支持的 WebKit 可通过连续路径后移除分段，同时单独验证 Safari。测试调整不改变用户的浏览器，不表示崩溃已修复。完整报告只在当前页面可读，刷新前请完成阅读。
