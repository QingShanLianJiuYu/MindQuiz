# MQD-268 · 横屏返回时保留可见的键盘焦点

320 × 568 打开已保存的进度介绍或历史摘要，转至 568 × 320，按 Esc。原逻辑恢复焦点时禁止滚动，只对目录卡片校正位置。现在对「查找本机进度」和对应历史按钮也检查可见范围。原本可见时保持滚动位置。

| 入口 | Chromium 修前 | 修后 |
| --- | --- | --- |
| 查找本机进度 | [屏幕上方](progress-before.png) | [按钮与焦点框](progress-after.png) |
| 灵魂动物摘要 | [文字不可见](history-before.png) | [摘要与焦点框](history-after.png) |

[同一脚本](focus.json) 在 V4.40 和修后制品分别执行 `MQ_INTERNAL_WEBKIT=0 node tests/ci/product-history-practice-browser.mjs "$artifact"` 及内核 1。五项和 v32 修前四组均因焦点不可见退出 1，修后均退出 0。检查实际焦点、中心点命中、Enter 再打开和存储原文。另用触摸保存两题再以键盘返回，四种原本可见的布局滚动位置均未变。

第一次将旧 v32 交给新服务时，两内核都因基础清单不符在启动前退出 1。没有计为复现。在相同命令末尾追加 dddcbfd 干净检出的源码目录，才得到上述旧版 v32 结果。仅为浏览器自动化。

[Windows 八入口](windows.json) 为 a69db83 的 push 52715823370 首次运行，托管作业 163149058186。固定产品 1c2b095 和脚本 db5e71a，独立同屏练习仍取 be2e3ad。[同址升降级](rollback/events.jsonl) 依次使用 V4.40、V4.41、V4.40、V4.41，核验历史、进度、期限和四次下载。脚本以 v436/rollback/rollback.mjs 为基础应用 [差异](rollback/previous.patch)。

[三入口前台实启](launch/plan.json) 逐个核对脚本摘要、实际制品、本机监听、Ctrl+C、退出 0、端口关闭和临时目录清理。运行 `node docs/evidence/v441/assert.mjs` 仅检查归档。实机、本人签收和发行批准仍独立。

[完整质量检查](quality-52715589663.json) 运行 52715589663 对应 1c2b095，首次触发六组成功。作业 163148276526 的进度与历史返回共 8 条，均聚焦、可见且中心命中。四组草稿冲突各 47 项通过。
