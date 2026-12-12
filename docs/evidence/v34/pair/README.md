# MQD-158 · 你猜我会怎么选？

两人使用同一台设备，每次玩一道题。第一位收起选择，第二位猜。出现「两个人都在吗？」后才允许共同揭晓。用一个具体问题接着聊。五个场景取自首发五项的第一题，未新增题库、默契分、社交关系或用户标识。

<img src="screens/375-choose.png" width="196" alt="五个场景"> <img src="screens/375-pass.png" width="196" alt="换手"> <img src="screens/375-guess.png" width="196" alt="朋友猜测"> <img src="screens/375-reveal.png" width="196" alt="揭晓后讨论">

## 隔离和操作

取 `be2e3ad0f3bf5b5bc866e0a87c3197d854cfc75b`，Node 22 在源码根目录运行 `node scripts/serve-content-practice.mjs pair-turn`。也可使用[同一份 Windows 脚本](../../../RC15.md)。只打开终端打印的本机地址。退出时先清空，再在终端按 Ctrl+C。

练习只把两个选择保存在当前页内存。换手不保留选中节点，重新进入、刷新或清空后不续答。仅防无意看到，不能防止有人观察屏幕、截屏、查看调试器或直接点揭晓。此练习与共同拟订计划的旧研究活动分开。复用已有服务、品牌、首题和封面，独立界面不需要修改正式候选路由。恢复旧入口时退回该练习前的提交即可，无记录迁移。

## 结果与边界

- [服务检查](product-pair-turn.test.mjs.log)核对所有五题字面、选项顺序、封面和允许访问的路径。无权重、评分或个人答案。前两个练习也已[复跑](product-content-practice-browser.mjs.log)。[首次 WebKit](before/first-1.log)把刷新时本机图片请求报告为 ping。逐项查验[请求](before/webkit-request.log)后改成逐 URL 与 GET 校验，保留阻止未登记请求的断言。
- [Chromium](exact-0.log)与 [WebKit](exact-1.log)各验三种配置。320 × 568、200% 字号、键盘、猜中和猜错、改选、刷新、全部阶段退出及浏览器返回。按 320、375、1360 宽记录[画面](screen.log)，列表依次为视口宽、页面宽、高、图片数和两种存储项数。320 宽允许竖向滚动。
- [读屏与连击复核](ax/README.md)发现两轮相同的题干无法单独表达角色，现将角色说明与聚焦题干关联。实际读屏播报与真人体验仍待验证。
- [60 个进程](regression/results.json)均退出 0。逐目录 `diff -qr` 比对 A、B、C、两份 D 与 `2d19c62` 的[结果](diff.log)全为 0。双人练习不加入任何一个包。[Linux 与对应启动脚本 Windows 运行](hosted.json)。
- 复跑依次用 `node --test tests/ci/product-pair-turn.test.mjs`、`node tests/ci/product-pair-turn-browser.mjs` 和 `MQ_INTERNAL_WEBKIT=1 node tests/ci/product-pair-turn-browser.mjs`。浏览器使用 Playwright 1.56.1。`node docs/evidence/v34/pair/look.mjs . ../captures` 可重拍。复建及停止证据见[七入口](../turn/README.md)。
