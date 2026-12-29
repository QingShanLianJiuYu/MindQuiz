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
