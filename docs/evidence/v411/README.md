# V4.11 · 中断后能继续

e5d580d 的[真实工作台](before/README.md)有两个明确恢复障碍。先修另存时无法定位的权重，再核对同一稿件改名后无法重导。这两项影响作者保留已填内容，使用相同复现和校验模块，能独立验证。另查读者答题期间「返回」和续答说明，保留系统后退、关闭与隐私策略。正式评分依据、设备与发行仍待外部条件。

源码基线 3476b6d，与固定产品的编辑、校验及运行时代码相同。下载回执只代表当时的固定版本，后续开发重新检出并重建。

## MQD-206、207 · 另存和识别未完成稿

9ff835177ef57f99558bbe3e866240539b10ba35。原版有两处错误但没有定位按钮，新版允许空白、先列两处、改完只剩一处。未完成稿改名后给出恢复后缀提示，仍拒绝当作完整草稿。32 个单测通过。两次实跑检查导出、摘要、重导和准入隔离，见 [Chromium](after/progress-0.jsonl)、[WebKit](after/progress-1.jsonl)。[独立复核](after/README.md)从真实键盘与模拟触控输入，四份文件与基线内容相同，取消切换不丢修改。按 [QA](../../QA.md) 在对应检出重建 v32 后运行。

## MQD-208、209 · 按影响继续

先处理[读者退出时的风险说明](navigation/README.md)。保存动作和数据不变。独立复查的[纠错后键盘路径](paths/README.md)另列 MQD-209。小稿 14 次 Tab，较长稿 31 次，均包含一次 BODY。原来实按一次 Tab 到了「新增选项」。目标是从纠错处返回另存，保留再次明确按键才下载的要求。

## 扩大实测

- [工作台第一次修正](returns/README.md)在 a07a937 已经能返回并阻止误下载。独立 12 组实屏仍发现双倍字下的纠错定位问题。撤下原错误列表后，WebKit 还会为输入光标滚动一次。先在输入事件内滚动仍失败，改在下一帧核对当前输入焦点和可见区。
- [退出前被裁切的警告](exit/README.md)在 179dba2 的 568×320 根字号 32 像素下复现。[9adba73 复核](exit/after/README.md)同点双击、拒写和跨页清除。保留进入时默认的继续答题焦点、外页改变后的再次确认和主动退出。
- [179dba2 Linux](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51898027244) 五组通过，一组失败。Chromium 的短屏 largeType 退出 1。使用同版 five 重现，375×667、根字号 24px，滚到末项时按钮底边落在 667.375px，原判据要求不超出屏幕。[实图](short/before.png)和[测量](short/before.jsonl)显示文字与中心命中无缺失，边框缺少留白。此前滚动余量只在已键盘聚焦后生效。改为滚到选项时一并保留 7px，不降低原断言。独立 [Windows 检查](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51898027302) 检查的仍是固定启动入口。

[短屏定位驱动](short/probe.mjs)由当时质量门的 rotate 和 largeType 提取。在相应产品根目录运行 `OUT=$(mktemp -d) node "$E/short/probe.mjs" "$DIST/five"`，E 为本页目录，QA_BROWSER_DIR 和 DIST 的准备见 [QA](../../QA.md)。正式质量门单独用 `node tests/ci/product-short-screen-browser.mjs "$DIST/five"`，换 WebKit 时传 MQ_INTERNAL_WEBKIT=1。

## MQD-214 · 更新内部体验

[Windows 命令](../../RC15.md) · [各范围清单](profiles.json) · [实际下载记录](owner-guide.json)。从空制品目录创建六套，内容与独立构建再次校验，五项为 46 个文件。第一次准备路径时缺少父目录，构建在写入前停止。创建空父目录后重跑通过。核对工作台的模板、五个静态资源和填入目录后的实际响应。产品 b4f36c0，脚本 345b80a，更新指南前两项断言按预期失败。只使用虚构答卷。设备与负责人签收仍待外部验证。

## MQD-208、209、211 至 213 · 分项复验

- [529c654 的复核](returns/after/README.md)对照 12 组键盘和触控路径与 WebKit 延迟采样。修正后一次 Tab 可返回，按住 Enter 不会误下载。首次跳到错误值时返回按钮仍被遮挡，随后在 [b4f36c0 双倍字号](returns/final/README.md) 将按钮底边从 593、596px 移到 486、488px。两个引擎的[恢复](returns/final/progress-0.jsonl)与[重导](returns/final/progress-1.jsonl)均保留权重、原题序和离开保护。
- 529c654 的[同版测量](short/after.jsonl)显示最后选项在根字号 24px 下从 667.375 移到 660.375px。[24px](short/visible-24.png)和[32px](short/visible-32.png)已查看。原短屏套件 [Chromium](short/full-0.jsonl) 和 [WebKit](short/full-1.jsonl) 各 8 组，独立小店在 b4f36c0 [另跑](short/night-0.jsonl)[两组](short/night-1.jsonl)各 8 条。未调低边缘和中心命中要求。
- 529c654 横屏 568×320 下保留框顶部在 235.375px，回执底部在 386.844px。b4f36c0 [独立核验](receipt/README.md)的 20 个位置同时看到复选框和回执，切题后才失败的写入没有夺取焦点。新增长回执用例后，多页、退出和回执对 [five](receipt/0-five.jsonl) 及 [v32](receipt/0-v32.jsonl) 再用 [WebKit five](receipt/1-five.jsonl)、[WebKit v32](receipt/1-v32.jsonl) 复核，4 组各 21 条。并发执行其他浏览器任务时 v32 WebKit 首次有两条定位「继续答题」超出 4 秒，见[初次记录](receipt/timeouts.json)。减少并发后在同一检出和制品重跑全组，保持超时与断言，未证明超时的根因。
- 两个禁存练习的改前失败只摘录浏览器事件与原出错文案，[关系场景](receipt/practices/private-before.jsonl)、[车站](receipt/practices/twilight-before.jsonl)。[改后关系场景](receipt/practices/webkit-v32-private-q2.png)明确上一题。[退出车站](receipt/practices/chromium-v32-twilight-exit.png)不再暗示可以找回进度。关系场景只提高提示内容版本，计分和报告无变更。两项独立入口及工作台[测试项](receipt/tests.json)另列。v32 实跑 [Chromium](receipt/practices/chromium-v32.jsonl) 和 [WebKit](receipt/practices/webkit-v32.jsonl) 各检查 5 条路径，也包含保留、清除与拒写。
- 在 b4f36c0 检出执行 [QA](../../QA.md) 的回归命令。独立的[练习复核](receipt/practices/recheck.mjs)可用 `node "$E/receipt/practices/recheck.mjs" "$PWD" "$OUT/v32" "$SHOTS" webkit`，E 指向含驱动的本页目录，SHOTS 使用新的输出路径。核对[工作台实际返回](combined/served.json)时用 `node "$E/../v410/combined/served.mjs" "$OUT/v32"`。

### 固定入口与实屏

产品 `b4f36c0b89af037f01c6befa3170f1f97fb0f3d3`，脚本 `345b80addbc3d4942396079f77c47cd47924e6d5`，指南 `622ad94af0a6566ce4830ef28017ffcc7e2409b0`。仅同屏练习沿用独立来源。按 [RC15](../../RC15.md) 的命令操作，核对初始范围 five、完整提交和清单，用完按 Ctrl+C。

- [目录](screenshots/five-catalog-1366.png) · [介绍](screenshots/five-intro-390.png) · [答题](screenshots/five-answer-390.png) · [续答](screenshots/five-resume-390.png) · [狐狸](screenshots/five-report-390.png) · [展开报告](screenshots/five-report-expanded-1366.png) · [历史](screenshots/five-history-390.png) · [下载邀请](screenshots/心测-邀请卡-灵魂动物.png) · [主动加入角色](screenshots/心测-角色卡-灵魂动物.png) · [十二项](screenshots/v32-catalog-1366.png) · [工作台](screenshots/workbench-1366.png) · [雨天并列](screenshots/tied.png) · [摘要清单](screenshots/index.json)
- [八个入口](owner-guide.json)均从 GitHub 实际下载固定脚本，在 Linux PowerShell 7.4.19 和含中文、空格的独立路径启动。核对入口 HTTP 200、摘要、Ctrl+C 退出和端口关闭。scratchRemoved 由验证程序清理隔离目录产生。用户须自行清理本次临时目录。工作台另校验填入目录的响应。
- [Chromium](combined/tour-chromium.jsonl)、[WebKit](combined/tour-webkit.jsonl) 核对实际页面、返回与请求内容。[各 12 份](combined/reports-chromium.jsonl)[固定答卷](combined/reports-webkit.jsonl)通过。另跑[工作台](combined/workbench-chromium.jsonl)、[内部目录](combined/v32-tour-chromium.jsonl)和[独立原创](combined/rain-radio-listen-chromium.jsonl)。
- 在受测源码执行 `node docs/evidence/v46/gates/check.mjs "$OUT/five"` 和 `node tests/ci/candidate-deployment-rehearsal.mjs "$OUT"`。[资源检查](combined/gates.json)在允许或拒绝存储时各验 45 个文件，20 个排除路径拒绝。[恢复演练](combined/recovery.json)六项通过，覆盖缺件、入口、同源重启与图标对照切换回滚。仅在隔离目录进行。
- 用 `node docs/evidence/v44/sharing/product-share-revocation-browser.mjs "$OUT/five" "$OUT/share"`，再令 MQ_INTERNAL_WEBKIT=1 复验。[每个引擎](combined/revoke-0.jsonl)[各 20 张 PNG](combined/revoke-1.jsonl)匹配实际预览，各有四次及时撤回拦截。独立[离线图册验收](combined/offline.json)对应工作区文件，未打入默认体验。
- [托管回执](hosted.json)分别对应 [529c654](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51899258530)、[b4f36c0](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51899704814) 两个 Linux 六组和 [622ad94](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51900237846) 的 Windows 检查，均通过。未签收 MQD-116、真实设备、读屏或发行。
