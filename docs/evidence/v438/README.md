# 横屏大字下的焦点框

从固定制品 8d2ccf1 发起。先在 320 × 568、150% 字号实答各项、选两题保存、刷新续答、核对两次选择、完成报告、打开邀请并按 Esc，再打开另外四张介绍并返回报告。[首次记录](initial.jsonl)中社交恢复误传八位，等待不存在的第八题超时。[七题补测](seven.jsonl)单独覆盖 Chromium 和 WebKit。合并可核 10 条路径、50 次返回，原报告正文一致，焦点命中，未出现下载或多余存储。

## MQD-261

用狐狸 3421422313 改测 568 × 320、200% 字号。焦点框为 3 px 外轮廓加 3 px 间隔。预览返回和四处介绍的第一个 Tab 均将按钮下沿贴在屏幕边缘。[改前](before/events.jsonl)两个内核十次均遇到，控件能点击但边框被截断。新回归中的 focus-ring 独立跑旧版，留白 0.140625 px 小于 6 px。仅对分享按钮和返回上一份报告按钮加 7 px 滚动边距，不改字号、布局或计分。[改后](after/events.jsonl)留白 7 px，仍能 Tab 到开始，回到同一报告。

| 场景 | 改前 | 改后 |
| --- | --- | --- |
| Chromium 分享 | [预览邀请卡](before/chromium-spirit-animal-share.png) | [完整下边](after/chromium-spirit-animal-share.png) |
| WebKit 继续探索 | [返回上一份报告](before/webkit-spirit-animal-return-communication-style.png) | [完整下边](after/webkit-spirit-animal-return-communication-style.png) |

在仓库根目录设置 QA_BROWSER_DIR、FIVE 和空的实屏目录 OUT。两次采样整理为同一个脚本，竖屏按七题并补记轮廓样式，CI 文件另有断言。以截图、坐标、各行的 error 和 done 为准。

```sh
node docs/evidence/v438/ring.mjs "$FIVE" "$OUT" --portrait
node docs/evidence/v438/ring.mjs "$FIVE" "$OUT"
node tests/ci/product-report-return-browser.mjs "$FIVE"
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-report-return-browser.mjs "$V32"
```

完整的 product-report-return-browser 文件在 five 和 v32 分别跑 Chromium（0）和 WebKit（1）。四份 after/*.jsonl 中 focus-ring 的实测净空最小为 6.96875 px，超过外框所需 6 px。另跑 product-role-journey-browser 的两个内核，after/touch-* 摘录真实鼠标和触摸的六个重复点击与大字撤回。

## MQD-256 · 完成前离开的测试未暂停

[9132d66](locks/run36.json) 的独立制品作业在安装 Playwright 系统依赖时取消，日志最后一次包请求为 Ubuntu gfortran-14-x86-64-linux-gnu。未进入浏览器测试。[8d2ccf1](locks/run37.json) 的制品字节相同，已跑到 v32 WebKit，作业 162658312466 在 [pauseFinish](locks/hosted.log) 三次超时。两个运行均不可签为全绿。

在 8d2ccf1 的干净 v32 上仅取 exits 和 removed-at-finish。原样执行[未复现](locks/ordinary.jsonl)。改动只在安装一次性 request 拦截后、按末题按钮前调用 first.requestGC()，分别记录 Object.hasOwn(navigator.locks, 'request')、是否暂停、题号、状态和草稿是否存在。[四组均在回收后失去拦截](locks/collection.log)。浏览器继续走正常提交路径，测试未能进入需要模拟的竞态。托管日志无法证明发生回收的具体时刻。

改用 evaluateHandle 持有原生对象的包装引用至按键结束，再于 finally 释放。每次设置拦截后都主动请求回收，确认仍为同一对象且保有自己的方法。触发后恢复原生方法，保留 4000 ms 时限、提交时退出、跨页、期限及逐字节断言。不改本机存储逻辑。

```sh
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-draft-conflicts-browser.mjs "$V32"
node tests/ci/product-draft-conflicts-browser.mjs "$FIVE"
```

## MQD-262

实答 3421422313 后在[预览](return/start.png)按两次右上角。2019c6e 下，第二次可信点击落到返回测试目录，500 ms 后四组均已[退出](return/before.png)，本地没有记录可找回。仅为从分享页回报告的过渡复用同点判定。相同位置的第二下仍命中退出控件，改后四组均[保留狐狸报告](return/after.png)。对照 [改前](return/before.jsonl) 和 [改后](return/after.jsonl)。从对应源码运行 `node docs/evidence/v438/return.mjs "$FIVE" "$OUT"`，目录须已创建。两内核[回车长按](return/key.jsonl)未重开预览。

独立回归 product-role-journey-browser.mjs 在 V4.37 旧制品未通过报告标题焦点断言。工作区 five、v32 各以 MQ_INTERNAL_WEBKIT=0、1 运行全文件均退出 0。repeatedReturn 分别以鼠标和触屏核对两次命中、报告标题焦点、回车后正文、550 ms 后主动返回、存储与下载。未更改计分和存储。

## 托管失败与内核对照

2019c6e 的草稿冲突用例补验 8d2ccf1 固定制品。[five Chromium](locks/five-chromium.jsonl) 和 [v32 WebKit](locks/v32-webkit.jsonl) 各 47 项，[专项](locks/targeted.jsonl) 10 项通过。

MQD-119 仍挂起。2019c6e 同清单，复用 [V4.36 脚本](../v436/webkit/) 单跑 WebKit。Playwright 1.56.1 WebKit 26 在 [继续探索后返回](webkit/pinned-related.jsonl)、[从刷新或前进回到父记录](webkit/pinned-reload-parent.jsonl) 再刷新共三例崩溃，历史焦点脚本的 --forward-reload 和 --reopen-reload 也在刷新崩溃。隔离 Playwright 1.66.0 WebKit 27.2 build 2405 [继续探索](webkit/second-related.jsonl)、[父记录](webkit/second-reload-parent.jsonl)、[前进](webkit/forward-reload.jsonl)、[重开](webkit/reopen-reload.jsonl) 均通过。没有替换锁定版本，尚缺 Safari 真机结论。

## MQD-263 固定体验

产品 b099ba6、脚本 beb3c30、指南 f1f4529。[六套清单](profiles.json)对比 V4.37，六套共享焦点样式，five、six、v32 另改分享返回。工作台入口和快照跟随十二项清单。独立同屏练习固定 be2e3ad。[Windows 52575268282](windows.json) 的八项与清单、文件数和访问限制一致。Linux PowerShell 从空目录按指南实启 [five](launch/five/result.json)、[v32](launch/v32/result.json)、[workbench](launch/workbench/result.json)，端口响应、脚本哈希、Ctrl+C、监听释放、临时清理见[回执](owner-guide.json)。只用虚构答卷，不代签本人或真机。

[同址进退](rollback/events.jsonl) 从 V4.37 升级、回退、再升级。首轮探针误用 V4.35 的预期，在预检第 505 行失败。将 [版本差异](rollback/previous.patch) 用 patch 应用于 V4.36 的 rollback.mjs，按实际两项变化且 main 相同重新核验。两条摘要、续答期限、按住时换页和四次下载均通过。

[质量检查](quality.json) 记录两次 workflow_dispatch 的 SHA、作业和关键用例。52568165084 有取消，52569703732 的 WebKit 草稿失败，均保留原结论。2019c6e 与 b099ba6 各六组成功。触摸和角色旅程专项在工作流中仅覆盖 five。[本地角色旅程](roles.json) 从原始四份日志提取，five、v32 的制品与固定复建逐文件一致，两个内核各含鼠标和触摸重复返回。node docs/evidence/v438/assert.mjs 仅校验归档。
