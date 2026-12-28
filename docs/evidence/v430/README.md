# MQD-248 · 另存后仍要由作者核对文件

在工作台填入「雨后书桌」和简介，校验失败后另存。错误区收起，把核对按钮移到原保存按钮下沿。在 [79ff2b1 的实测](before/README.md)中，浏览器拒绝下载，161 毫秒后的第二击却解除了离开保护。切换后两个字段都为空。把新增的 repeatedExport 用例先跑在原编辑器上，期望「请检查下载」，实际读到「未完成稿 v1 · 文件已核对」。

修复覆盖进度、完整稿、历史快照导出及两处核对按钮。记录触发导出的指针位置和发起下载的时间。半秒内的同点连按或浏览器已识别的多击，在距原点 6 个 CSS 像素以内都不能确认。若误触，焦点回到标题，继续按回车也不会误核对。键盘主动激活核对仍可用。不自动认定浏览器已把文件写到磁盘。

[独立回读及实屏](after/README.md)保持与改前相同的自然重叠点。下载被拒时，142 毫秒双击后仍有切换警告，取消后保留两个字段。允许下载的两组核对文件内容和进度标识后可切换。历史快照单独用滚动对齐复验。自动化用例也允许在不同字体环境下滚动对齐，并校验两个可信点击实际命中的按钮。未验证真实手机或操作系统关窗。

## 可复核证据

[Chromium](chromium.json) 和 [WebKit](webkit.json) 工作台进度测试均通过，包括同版本不同进度、取消覆盖、重导、计分预览和隔离。五份 Node 测试共 31 项通过。首条命令校验原始记录和受测源码，将来对照旧记录可省略 --source。复验使用 Node 22、Playwright 1.56.1 和清单为 2e42260a 开头的十二项底座。OUT 必须是新目录。

```sh
node docs/evidence/v430/assert.mjs --source
node --test --test-concurrency=1 tests/ci/{candidate-guide,workbench-contract,workbench-isolation,workbench-runtime,workbench-build}.test.mjs
node tests/ci/workbench-progress-browser.mjs "$V32"
MQ_INTERNAL_WEBKIT=1 node tests/ci/workbench-progress-browser.mjs "$V32"
node docs/evidence/v430/after/verify.mjs . "$V32" "$OUT"
```

## MQD-249 · 交付取舍

[六套差异](../v429/compare.json)和[旧版回退](../v429/rollback/README.md)已实测。79ff2b1 仍会误确认未完成稿，暂不固定这个中间版本。先核对修复后的工作台与六套制品，再把分享、进度和工作台修复放进同一条可复建命令。Windows 托管、Linux 试启与本人实机各自记录。

[52b3aaa](https://github.com/QingShanLianJiuYu/MindQuiz/commit/52b3aaa3f5ac62206858c3bdd241721dcb84f7fd) 干净检出后，核对记录和源码、启动指南两项、六套构建与校验输出。[六套比较](compare.json)中 252 个文件（含清单）逐一与 79ff2b1 相同。实际服务响应中只改变工作台 editor.js。另在 Chromium 实跑 [26 组历史迁移及预览](source-chromium.json)。命令为 `node tests/ci/workbench-source-browser.mjs "$V32"`。

[MQD-250](../v431/README.md) 在相同的五项入口上复现了长按重新展开。继续使用 MQD-249 跟踪合并交付，52b3aaa 仅作工作台与制品隔离基线。

## 修复提交的托管检查

[52312677841](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52312677841) 六组通过。独立制品 [161786954249](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52312677841/job/161786954249) 的[工作台进度](progress.json)两内核均记录 unchecked 和 cancelledSwitch，完整字段分别与本地记录相同。另核 [26 组迁移及报告](views.json)、[冲突](hosted.json)、[查找和移除](lookup.json)与[五项分享](preview.json)。签收范围止于 MQD-248。
