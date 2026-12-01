# P03-R04 数字顺序练习

冻结功能 `1f4a111`。五轮观察由用户自行收起。只在观察阶段显示当轮目标，进入回忆后改用固定的 1–9 数字键盘，核对完成后逐位解释。最后报告完整轮数和相同位置数。 [原创内容与版本](content.md) · [冻结浏览器原始记录](memory-browser.jsonl)

```sh
node scripts/serve-product-candidate.mjs 5510 --memory
node --experimental-default-type=module --test tests/ci/product-memory.test.mjs
node --experimental-default-type=module tests/ci/product-memory-browser.mjs
```

入口 `http://127.0.0.1:5510/candidate/research/sequence-memory/`。用 `--research --logic --memory` 可同时启用三个隔离入口。8 种 HTTP 开关组合、32 次不同顺序的实际 CLI 启动和五项目录的字节对比均通过。 [开关及资源](runner-matrix.jsonl)

| 实际 Chromium 视口 | 五轮实测 | 截图 |
| --- | --- | --- |
| 1440×900 | 数字键盘及按钮，全对 20 位、5 轮 | [介绍](screens/desktop-intro.webp) · [观察](screens/desktop-study.webp) · [回忆](screens/desktop-recall.webp) · [报告](screens/desktop-report.webp) |
| 768×1024 | 触屏连续相同键与原始分 0 位、0 轮，浏览器前进返回后清除 | [回忆](screens/tablet-recall.webp) · [报告](screens/tablet-report.webp) |
| 390×844 | 删除、清空、模拟后台遮盖，13 位、2 轮 | [观察](screens/phone-study.webp) · [回忆](screens/phone-recall.webp) · [逐位反馈](screens/phone-feedback.webp) · [报告](screens/phone-report.webp) |
| 320×780 | 触摸未填满时的禁用操作，保留回忆。13 位、2 轮 | [报告](screens/narrow-report.webp) |
| 320×600 | 同点连触、取消及确认退出、返回、连续两个 6、重开和刷新。20 位、5 轮 | [观察](screens/short-study.webp) · [回忆](screens/short-recall.webp) · [逐位反馈](screens/short-feedback.webp) · [报告](screens/short-report.webp) |

上述五条浏览器实跑验证了 25 轮、100 个位置，观察阶段和回忆阶段的 DOM 分开。页面报告无保存、分享和自由文本动作。360 个同源静态 GET 的请求正文及查询均为空，API 请求、网页存储修改及下载均为 0。预先放置的本机与会话存储夹具、缓存名称、IndexedDB 名称和 Cookie 保持原值。 [实跑](memory-browser.jsonl)

初版在 768×1024 和 320×600 复现一次观察按钮激活后， Chromium 把相邻数字键的三次真实触控标为 2、3、1。初版丢掉前两个，输入 `1`。终版仅忽略落在跨阶段前一点 6 CSS px 以内的连触。原有实际坐标和事件级别不需要改变，三个输入均保留，直接连触原点仍不误填。 [初版进程退出](warm-first-browser.log) · [原事件](repeat-before.jsonl) · [同动作复验](repeat-after.jsonl) · [提交归档复验](exact-trusted-touch.jsonl)

当前 Chromium 真实切换标签及模拟最小化窗口均未产生可信隐藏事件。观察遮盖与回忆保留以明确的 `visibilitychange` 注入单独验证。真实导航、前进、后退和刷新均清除本次数据。另在环回缓存夹具修改了文档缓存响应头，保持应用字节一致，实际 BFCache 返回同一文档且清除进度。正常候选服务保持 `no-store`。 [环境实测](browser-environment.jsonl) · [真实 BFCache 夹具](bfcache-header-fixture.jsonl)

控制器模块返回 503 时，使用继承的首屏错误恢复，并实际重试至介绍。320×600 单独延迟样式加载后完成五轮。阻断专用样式时，基础数字、操作、首轮反馈仍可用。 [资源失败](screens/short-unavailable.webp) · [独立浏览器](independent-wiring.jsonl)
