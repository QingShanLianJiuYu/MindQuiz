# MQD-252 · 从测试链接直达介绍

以 [e418e06](https://github.com/QingShanLianJiuYu/MindQuiz/commit/e418e06acc184ad7d77c2bc3d17b352612bdd229) 的两个目录为起点。启动时目录在介绍下面，直接进入团队协作、灵魂动物仍会请求被盖住的其他封面。这会传输与当前内容无关的图。与偶发的自动化等待相比，可以直接度量、复核，且可保持原有图片、版式与计分。

## 实测

Chromium 141，各用新的浏览器上下文，从带尾斜线的团队协作和不带尾斜线的灵魂动物地址进入。实收每份 WebP 响应，与制品逐字节比对，按实际长度统计。表中额外字节不含当前介绍图、HTTP 头或其他资源。它不是耗时估计，不能据此归因 WebKit 的点击超时。

| 入口 | 视口 | 总图数 | 额外字节 |
| --- | --- | ---: | ---: |
| [五项](before/five/events.jsonl) · 团队协作 | 320 × 640 | 5 | 320322 |
| 五项 · 灵魂动物 | 1366 × 850 | 5 | 278824 |
| [十二项](before/v32/events.jsonl) · 团队协作 | 320 × 640 | 3 | 171192 |
| 十二项 · 灵魂动物 | 1366 × 850 | 6 | 350792 |

[窄屏介绍](before/five/intro.png)与返回后的[五项](before/five/catalog.png)、[十二项](before/v32/catalog.png)。按返回或 Escape 后焦点回到目录标题。页面滚动后，图片全部可解码。首轮测量将所有封面都视作 780 × 520，检查十二项时等待超时。核对文件后，对潮汐故事按 900 × 600 单独校验，其余仍按 780 × 520。将新版断言应用到旧五项时，预期目录中 0 个图片带 src，实际 5 个。

初稿曾误把推荐卡也设为延后加载，复查后恢复。第二版的四套 Node 测试共 54 项通过，另在内部六项入口延迟返回故事图 503，发现[页面异常](before/preview-six.jsonl)。启动脚本已给单独追加的故事图绑定回退。对整个目录再绑定一次会在图片已移除后访问其父节点。后续将处理范围限定在本次赋值的卡片。

## 返回路径和第一帧

目录先保留图片尺寸和卡片按钮。初始路由处理完，若面板仍在上层，只观察面板的 class。在真正隐藏后解除观察，五项启用全部目录封面，十二项按可见范围和原有优先级加载。介绍图、角色和推荐图片不经过此门槛。

初次网络断言通过后检查实屏，发现 WebKit [拍到的还是目录](intermediate/directory.png)。在 Chromium 的两个直达场景独立采样，[启动层移除时与随后一帧](intermediate/opacity.jsonl)介绍层都为 modal-enter，透明度 0。于是只把启动层仍在时打开的初始面板直接设为可见。普通目录点击仍执行原动画。

| 成品与引擎 | 首次与下一帧 | 两次直达的额外 WebP 字节 | 窄屏与桌面返回时带 src 的目录图 | 完整滚动后 |
|---|---|---:|---|---|
| [五项 Chromium](after/five-chromium/events.jsonl) | 1、1 | 0 | 5、5 | 5 |
| [五项 WebKit](after/five-webkit/events.jsonl) | 1、1 | 0 | 5、5 | 5 |
| [十二项 Chromium](after/v32-chromium/events.jsonl) | 1、1 | 0 | 2、6 | 12 |
| [十二项 WebKit](after/v32-webkit/events.jsonl) | 1、1 | 0 | 2、6 | 12 |

[五项介绍](after/five-webkit/intro.png)与[十二项介绍](after/v32-webkit/intro.png)都直接显示内容。两种返回方式都把焦点交还给目录标题，滚动后逐图检查实际像素尺寸。Chromium 两套窄屏的介绍与目录共四张图分别与原图逐字节相同。表中为独立冷启动现场记录，不代表缓存、网速或所有设备。

[内部六项](after/six-503.jsonl)和[禁用 IntersectionObserver 的十二项](after/v32-503.jsonl)在浏览器收到潮汐故事封面 503 时，卡片尺寸保持不变，原入口可用，其他图片全部解码，页面无异常。

```sh
node docs/evidence/v433/check.mjs "$FIVE" "$NEW1" after chromium
node docs/evidence/v433/check.mjs "$V32" "$NEW2" after webkit
node docs/evidence/v433/failure.mjs "$SIX" six
node docs/evidence/v433/failure.mjs "$V32" v32
```

以上在源码根目录运行，NEW1 和 NEW2 须为新路径，五项和十二项可交换内核。改前用 before 模式。改前初测脚本见 c78b47a。增补帧观察后的脚本会等待面板完全可见再截图。

## 回归

五套 Node 测试共 61 项通过。与 e418e06 的三份独立制品逐文件比较，只有共用面板脚本 quizModal.js 和清单改变。五项清单 adf58888，十二项 9f901f79，六项 099a0c9d。

从 product-report-return-browser 单取 reload 路径。由目录实答狐狸 7 分，核对推荐卡、介绍插画和回报告入口，刷新幸福来源，检查初始透明度、目录图占位和请求。后退再按 Escape，逐张确认可见目录图。[五项 Chromium](after/five-reload.jsonl) 与 [十二项 WebKit](after/v32-reload.jsonl) 均通过。修复透明首帧前，单跑十二项 WebKit 在第一张目录卡已定位后，按回车触发介绍时超过 6000 ms，未进入刷新分支。最终版本保留同一期限，不据此认定超时成因。

```sh
node --test --test-concurrency=1 tests/ci/{candidate-build,internal-candidate,workbench-runtime,workbench-build,product-content}.test.mjs
node tests/ci/product-report-return-browser.mjs "$FIVE" .
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-report-return-browser.mjs "$V32" .
```

## 托管复核

[2efd8c2 的 Windows 任务](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52323291784)八入口通过。[实际记录](windows.json)中默认五项仍固定为 7f9d26f，不能证明新版封面行为。

[Linux 首次](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52323305787/job/161823281013)另五项通过。五项 WebKit 的 held-lock 在等待开始按钮时超过 8000 ms，调用日志只记录等待定位器，尚未申请写锁。该内核同轮其他六组通过。保留原期限，单独重启[失败作业](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52323305787/job/161829307865)。

重试成功，六项均通过。托管五项 adf58888 和十二项 9f901f79 均与本地制品吻合，两内核各通过[44 组草稿交错](hosted.json)、[摘要写入与重新核对](disclosure.json)、[历史进度](lookup.json)和[建议及版本切换](views.json)。另核对[下载](preview.json)和[工作台导出](progress.json)。未改等待时间，未证实首次超时根因。
