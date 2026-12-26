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
