# MQD-246 · 改选时页面仍标记为已保存

在 Chromium 141 的全新隔离环境实答灵魂动物第一题。每组先用鼠标选 A 并勾选保留进度，等存储和提示均成功，再点 B。为重放中间状态，只将这一次 Web Locks 请求暂停在转交原生锁管理器之前。页面事件、勾选、选择标记、提示、草稿写入、刷新和续答均走原功能。三组都显示 B 与“本机已保存进度”，此时读取的草稿原文仍逐字节等于先前保存的 A。

| 后续操作 | 页面结算 | 刷新后继续 |
| --- | --- | --- |
| 放行该请求 | 提示已保存，存储更新为 B | B |
| 同址第二页先取得真实独占锁，再放行 | 提示本机进度正忙，取消勾选，保留 A | A |
| 未放行即刷新 | 待写页面已销毁，保留 A | A |

查看 [等待时已选 B](before/refresh-pending-B.png)、[刷新后恢复 A](before/refresh-resumed-A.png) 和 [另一页持锁时的提示](before/busy-settled.png)。[事件记录](before/events.jsonl) 含制品清单摘要、测试输入、每阶段显示文字及实际存储摘要。对照保留同组草稿完整字节的 SHA-256，不收集真实用户数据。每次运行都有不同的过期时间，存储摘要仅作组内比较。成功组的等待截屏和结算截屏具有同一 PNG 摘要，见 [原始截图摘要](before/screens.txt)。此处仅保留三张代表图。

这组实验证明回执可能领先于实际写入。它没有测量现实中等待时长和发生频率，也未覆盖站内退出确认。脚本退出码零表示观察到相应版本预期的现象。改前要求等待时仍能读到旧回执，改后要求等待阶段不再声称已保存，成功或占用的后续操作照旧。浏览器只访问验证过的本机候选制品，三组不复用存储空间。

## 复放

用 Node 22 及 Playwright 1.56.1。QA_BROWSER_DIR 指向已安装浏览器依赖的目录。第一个参数是受测的 five 或 v32 制品目录，第二个参数是含 scripts 的对应源码目录，第三个参数是尚不存在的输出目录。

```sh
node pending.mjs "$FIVE" "$SOURCE" before-replay before
node pending.mjs "$FIXED_FIVE" "$FIXED_SOURCE" after-replay after
```

WebKit 复核时使用 MQ_INTERNAL_WEBKIT=1 和对应的 MQ_WEBKIT_EXECUTABLE。此处改前仅运行 Chromium 一次。

## 取舍

优先处理可以让用户误以为可以放心刷新的旧提示。三组均可重放，原位更新即可，风险小于修改锁或存储。站内退出、另一页在锁释放后改写和同页导航时的行为分别核对。这里的等待提示限于已经显示回执的答题页。

## 修复与验证

从 [d2dd111](https://github.com/QingShanLianJiuYu/MindQuiz/commit/d2dd1112e1fc8a125feea75bcfc9c81f9ac9d0b3) 开始。改选时在原回执位置显示等待，等当前写入完成再确认。已有等待文字不重复替换，临时文字不跨题保留。没有回执的续答或换题场景沿用忙状态。未变更授权、有效期或评分。见[锁释放后的冲突](late/README.md)。

- 在五项旧制品执行新增 pending-off 断言，预期正在保存，实际为上一次的成功回执。最初用临时脚本单选一例时切错源代码位置，语法错误没有计入产品结论。修正截取位置后实测失败。最小修复后 Chromium 的六组中断和五组进行中撤回通过。之后把另一页写入后的复核一起验证。
- 最终 five 29055d4a Chromium 和 v32 2e42260a WebKit。[五项等待](five/refresh-pending-B.png)和[十二项等待](v32/refresh-pending-B.png)时仍选中 B，状态为正在保存，草稿仍是 A。[授权写入成功](five/success-settled.png)后恢复 B，[另一页持锁](v32/busy-settled.png)或[写入前刷新](five/refresh-resumed-A.png)都恢复 A。见[五项事件](five/events.jsonl)与[十二项事件](v32/events.jsonl)。
- WebKit 写入前探针在两个中间制品和最终制品各有一次 start-test 等待稳定超时（8000 ms），分别在第三、第一、第一组。保留[最终版失败页](v32/first-timeout.png)。原命令不和其他浏览器并行复跑，三个场景全部通过。没有证据据此推断日常耗时。
- 合入工作树时核对从 d2dd111 起产品与用例未变，结合 79c912f 的固定指南，Node 22 十文件 190 项通过。两种正式目录构建的清单与浏览器受测清单一致。

```sh
node --test --test-concurrency=1 tests/ci/{quiz-attempt-lifecycle,product-storage,product-content,product-expansion,candidate-guide,candidate-build,workbench-contract,workbench-isolation,workbench-runtime,workbench-build}.test.mjs
node docs/evidence/v429/pending.mjs "$FIVE" . "$OUT1" after
MQ_INTERNAL_WEBKIT=1 node docs/evidence/v429/pending.mjs "$V32" . "$OUT2" after
```

## 同址回退与干净检出

[79ff2b1](https://github.com/QingShanLianJiuYu/MindQuiz/commit/79ff2b11a16a5fe55a767e3e9bbbb50fb433fefb) 独立检出，复核两条指南断言及前三次验证记录。六套制品各重新构建并校验。[逐文件比较](compare.json)与 0fcd48d 相比，五项、六项和十二项各有四份静态资源改变，三份独立内容保持原样。五项和十二项与本次浏览器实测目录全部一致。

[同址四次接管](rollback/README.md)在五项中真实勾选、撤回、重新勾选，再由 A 改成 C。刷新、回退 V4.27、重新升级都读到 C，摘要和草稿期限未变。两版各两次下载和预览相符。另计 [V4.28 异常插画](../v428/README.md)的修复，不据此签收慢加载或解码失败。

## 托管核对

[52308323832](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52308323832) 在 79ff2b1 上六组通过。账号隔离首次检出超时，单独重跑 [161783742116](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52308323832/job/161783742116) 通过。独立制品数据来自首次通过的 [161772240452](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52308323832/job/161772240452)。两个目录及两内核各 [44 项冲突](hosted.json)，另见[查找与移除](lookup.json)、[报告与迁移](views.json)。[分享异常插画](preview.json)在五项的两个内核核对下载与同页预览。各环境 PNG 摘要分开保留。
