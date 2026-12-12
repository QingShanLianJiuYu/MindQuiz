# 连点开始、续答或重测后，先让人看题

**MQD-178**　[体验步骤](../../RC15.md) · [五份制品清单](profiles.json) · [两版对照](arrival/comparison.json) · [本机命令](regression/results.json) · [退出状态](exits.json) · [命令原文校验](owner-guide.json) · [Linux 和 Windows 托管运行](hosted.json)

在 375×667 的模拟触摸屏上，点「开始答题」后，第四个选项刚好出现在手指下。旧版原位再点一次，题目就变成「已答 1 题」。在固定版 `7f4de09`，两个浏览器都记录到第二下命中了第四项，答题计数仍为 0。换个位置立即点选或稍后再点原位置都能作答。

<img src="arrival/old/chromium-375-single.jpg" width="205" alt="早期版本单击开始后，第一题未答"> <img src="arrival/old/chromium-375-repeat.jpg" width="205" alt="同一早期版本连点开始后，第四项被误选">

两图均来自更早的 [`e26d037`](../v39/profiles.json)，由 [Chromium 探查脚本](arrival/cross.mjs)记录[单点和连点](arrival/old/chromium.log)。本轮前后对照使用下表中的两个版本。所有答卷均为合成数据，使用 Playwright 触控模拟，不能据此推算真机发生率或代替负责人签收。

## 两个浏览器各做七次独立操作

| 五项制品 | Chromium 141 | WebKit 26 | 两个引擎各自的结果 |
| --- | --- | --- | --- |
| [旧版 75f82bd](../v40/profiles.json) | [原日志](arrival/chromium-prior.log) | [原日志](arrival/webkit-prior.log) | 四次误选，三次对照通过 |
| [固定版 7f4de09](profiles.json) | [原日志](arrival/chromium-live.log) | [原日志](arrival/webkit-live.log) | 七次均通过 |

- 375×667 检查单点、短时原位连点、立即换位置选 B 和等待至少 500 毫秒后选 D。旧版两个引擎原位连点均选中 D，固定版均保留未答。
- 320×568 从界面开启本机保存，答第一题后分别让第二题留空或选 B。刷新并在「继续答题」靠下位置原地连触。旧版把两种情况都写成 A，固定版保留原选择，前后本机记录逐字节相同。
- 320×500 以虚构答卷完成测试，滑到报告末尾，原位连点「重新测试」。旧版自动选中 D，固定版回到第一题且未答。

[对照脚本](arrival/transitions.mjs)检查两次触摸的真实落点、时间差和选中状态。短时重复设定等待 100 毫秒，实际间隔见各行 `gap`。判断范围取自固定版的 350 毫秒和 6 像素。记录中的 `presses` 是浏览器派发的触摸事件，`selected` 是最终选项。续答只读比对存储，未直接写入。

## 复查与失败记录

- 固定源码 `7f4de093f84b969c1d3ff0341b31466f6b470125`。试验五项、固定源码构建和[本次 ZIP](source.digest)独立解压后的 46 个文件逐路径核对 SHA-256，全部一致。五份制品与上轮相比均只改变 `js/productView.js` 和 `js/quizModal.js`。
- 新增的连点断言在旧制品上均失败，见 [Chromium](arrival/old-0.log) 和 [WebKit](arrival/old-1.log)。续答测试的初稿在翻题后仍等首次开启保存时的提示，[Chromium](arrival/plus-0.log) 和 [WebKit](arrival/plus-1.log) 均等待超时。修订后只在开启时等提示，之后等写入完成并核对实际记录。试验版 [Chromium 默认字体](arrival/touch-0-default.log)、[Chromium 文泉驿](arrival/touch-0-wqy.log)、[WebKit 默认字体](arrival/touch-1-default.log)、[WebKit 文泉驿](arrival/touch-1-wqy.log)均通过。
- 固定版本机 79 条命令退出码均为 0，逐项核对日志摘要。[核心测试](regression/core.log)通过 259 项。连点回归见 [Chromium](regression/chromium-product-candidate-touch-browser-a.log) 和 [WebKit](regression/webkit-product-candidate-touch-browser-a.log)。另查[短屏键盘](regression/chromium-product-short-screen-browser-a.log)、[转屏](regression/webkit-product-short-screen-browser-a.log)、[五项草稿](regression/chromium-product-draft-conflicts-browser-a.log)、[十二项草稿](regression/webkit-product-draft-conflicts-browser-c.log)与[交付演练](regression/release.log)。
- [独立解压演练](tour.mjs)检查邀请卡、角色卡、历史摘要等操作，见 [Chromium](tour/chromium.jsonl) 和 [WebKit](tour/webkit.jsonl)。另有 [Windows 记录](windows.json)和[本机七个入口](local.json)。工作台首次尝试时 Git 返回 HTTP 503，服务未启动，无法检查 Ctrl+C。[首轮异常摘要和原样重跑](first/workbench-stop.json)显示重跑响应 200，Ctrl+C 后监听已关闭。异常栈去除本机绝对路径和终端控制符。

## 复跑

使用 Node 22.23.5、Playwright 1.56.1。将 `E` 指向本证据目录，`QA_BROWSER_DIR` 指向安装 Playwright 的项目。分别为两版准备独立根目录 `R`，其中 `source` 为对应提交的干净检出，`a` 为新的输出目录。路径均使用绝对路径。旧版脚本会在记录完七种情况后以 1 退出，两个引擎分别运行。

```sh
cd "$R/source"
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-candidate.mjs ../a
node "$E/arrival/transitions.mjs" "$R" chromium
node "$E/arrival/transitions.mjs" "$R" webkit
```

仅在固定版 `source` 中运行本轮新增的回归。若已独立解压五项包，可将 `PACKAGE` 指向包含 `start.mjs` 的目录复核演练。

```sh
node tests/ci/product-candidate-touch-browser.mjs ../a
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-candidate-touch-browser.mjs ../a
node "$E/tour.mjs" "$PACKAGE" chromium
node "$E/tour.mjs" "$PACKAGE" webkit
```

## 此版本的已知问题

[任务队列](../../TASK_QUEUE.json)另记两项多页风险。复核本版本时，同一项测试只在一页操作，使用虚构答卷。

- **MQD-179**　另一页刚保存进度时，旧介绍页上的「开始」可能在首次触摸后变成清除进度并重答。同位置连点仍可能清除另一页的新进度。
- **MQD-180**　退出确认框打开后，如果另一页清除或改写进度，原提示可能失效。此时先取消退出，保留本页选择。
