# 一份报告，两种去向

[在自己的电脑上体验](../../RC15.md) · [画面和玩法](../../../README.md) · [复现步骤](../../HANDOFF.md) · [待签收](../../RC21-RELEASE-DECISIONS.md)

完成「灵魂动物」，从报告下方选一个情境看介绍。想再查一笔加分，点「返回上一份报告」或用浏览器后退。想开始新一项，点介绍里的开始按钮。返回目录也会结束预览。

<img src="before/baseline/chromium-A-375-100-cards.png" width="225" alt="旧版只有题名"> <img src="visual/chromium-A-375-100-cards.png" width="225" alt="新版增加插图、具体情境、题量和时长"> <img src="visual/chromium-A-375-100-intro.png" width="225" alt="下一项介绍可返回或开始新测试">

## 哪一版何时可用

2026-12-13 上海时间。开工 `c46ce717df0e0d9becea4736b291bd22eb6693ae`。所有体验限于本机、内部候选和虚构答卷。目录条目和计分版本未变。三个版本来自不同的干净检出，均保留单独的清单、差异和复建命令。

| 功能源 | Windows 助手 | 本轮变化 | 复核 |
| --- | --- | --- | --- |
| `3433526` | `967ed34` | MQD-163 和 164，下一项预览可以撤回，增加情境卡 | [清单](profiles.json) · [65 项](regression/results.json) · [托管](hosted.json) |
| `86e0f4c` | `54de31e` | MQD-165，短屏预览提前放置开始操作 | [清单](compact/profiles.json) · [65 项](compact/regression/results.json) · [托管](compact/hosted.json) |
| **`f66d917`** | **`e926c31`** | MQD-166，返回目录后看得见原卡片 | [清单](anchor/profiles.json) · [65 项](anchor/regression/results.json) · [本机](anchor/local.json) · [Windows](anchor/windows.json) · [托管](anchor/hosted.json) |

最终体验源 `f66d9178676bb41db198bd3df9ef64459d838d98`。固定复建脚本 `e926c31b6a922d1c7c604fda1d3cb7f2eca10e65`，SHA-256 为 `f73ef2c31ca041911f66e505b604ac14a02b9d5e822c24645630bbfe2c5c2379`。独立同屏练习仍取 `be2e3ad0f3bf5b5bc866e0a87c3197d854cfc75b`。三个版本的 Linux 与 Windows 运行均通过。文档及证据归档与功能受测提交分开。

## MQD-163 · 保留选择依据

同一路径在旧五项版 `23aa99d` 中，[Chromium](before/baseline-chromium.jsonl) 和 [WebKit](before/baseline-webkit.jsonl) 合计 10 次原生后退均回到介绍。12 次主动回目录均回原卡，主动保存的两次也只能再看摘要。测试从推荐的介绍回退，原作答对象已经取消，浏览器只知道测试 ID。

修正保留当前页面的一份已生成报告和保存状态，随预览结束清除。没有新增存储键，不把报告写入地址、浏览器历史或下载文件。恢复时重新渲染，核对同测试、同版本和同获胜项的摘要，聚焦原情境卡。前进、重开、开始或续答另一项时均不能恢复旧报告。已有续答草稿按原规则独立处理。

- [最终五项 Chromium](return/chromium.jsonl) 和 [WebKit](return/webkit.jsonl) 中，10 次原生后退均回到报告和原情境卡，12 次主动返回目录均回到原卡片。检查了题目 ID、焦点、可见性、存储和同源请求。
- [六项](anchor/six-webkit.jsonl)仍单列《退潮邮亭》，未加入普通情境卡。五项、六项、十二项各两引擎，每个组合测试站内返回、原生后退、目录、新作答、刷新及小屏共 6 条路径。目录测试同时检查越界卡片恢复。
- [直达](direct/extra-webkit-a.jsonl)含重答、撤销、继续、清除及再次前进。分享预览首次默认邀请，主动勾选才带角色。版本说明在保存或返回后会折叠，正文和分数保留。两个 D 单项及工作台预览没有推荐出口。
- [两页交错](privacy/webkit-a.jsonl)中，另一页清除历史后原报告可读，重新保存需主动点击。关系和车站[四项并列](privacy/webkit-c.jsonl)可返回，不写入 DOM Storage，仅提供邀请卡。手工篡改或旧数据里已经存在的异常重复摘要不会在读取时自动合并。
- [离开页面](privacy/revisit-webkit-c.jsonl)以另一个同源文档为对照。切换标签页仍能回看，离开文档再后退则只回介绍。四次均未观测到浏览器从往返缓存恢复。跨站往返、真机 Safari 和完整读屏仍待实测。

## MQD-164 · 先看情境再决定

沿用本地插画，根据实际内容显示预计分钟和题量。黄昏车站按幕计数。首发五项互相列出其余四项，十二项目录沿用七个加权内容之间的编辑推荐，不根据得分猜测兴趣。

[窄屏、桌面和 200% 根字号](visual/webkit.jsonl)连同[最长车站标题](visual/long/chromium.jsonl)合计 18 条路径和 52 个按钮。检查题名、情境、与目录一致的图像和时间、实际目标、焦点、横向溢出和存储。早期 320×568 双倍字号时，长卡高 583 / 576 像素。把情境移到整行后，高度变为 489 / 483 像素。此处的大字只模拟网页根字号。

<img src="before/long/chromium-C-320-200-focus.png" width="215" alt="初版长标题挤压动作"> <img src="visual/long/chromium-C-320-200-focus.png" width="215" alt="大字长标题和动作完整显示">

## MQD-165 · 320 像素宽的开始按钮

[初次对照](height/before/summary.txt)中，目录 88 组完整，预览 82 组完整。A 的协作、社交恢复、沟通在两个引擎被新增的提示挤出首屏。将开始与隐私说明放在时长之后，继续答题仍在标题附近。适用范围和方法继续保留。320×568 和 375×667 的[最终 88 组](height/after/summary.txt)中，同目标的目录和预览按钮均能完整显示，上中下三个位置均可命中。测试脚本退出 0 只代表测量完成，可见性另按矩形和命中比较。

<img src="height/before/chromium-intro.png" width="215" alt="之前，团队协作的按钮完全在下方"> <img src="height/after/chromium-320-team.png" width="215" alt="现在，解压后的真实五项包中可直接点击开始">

## MQD-166 · 返回能继续操作的原卡

[短屏修正后](focus/earlier/webkit.jsonl)与[再次复测](focus/earlier/retest-webkit.jsonl)各有一次团队协作回到正确焦点，卡片却未完整入屏。原始观察只标记可见与否。加测 18 次时，`86e0f4c` 没再发生，`23aa99d` [出现一次](focus/earlier/23aa99dcb-raw.jsonl)，卡片顶部在屏下 135 像素。这些次数不能推算真实发生率。

在一项确定的对照中，聚焦卡片后滚轮把它移到屏外，按 Enter 进题，再从推荐的介绍回目录。旧版保持错误滚动位置，A/C 双引擎都在新断言失败。新版本只在越界时滚回原卡。触摸前明确记录打开来源。删除内部目录专用的两处重复修补。WebKit 375×812 的[部分离屏](focus/current/partial.jsonl)、[完全离屏](focus/current/outside.jsonl)各 3 次，最终都在 y=315 至 496，可再次点击。[原本可见](focus/current/tab.jsonl)的 3 次保持位置。另有 A/C 各两种指针验证。

<img src="focus/earlier/webkit-outside-86e0f4cab-1-settled.png" width="215" alt="焦点卡片在视口下方"> <img src="focus/current/outside-1-settled.png" width="215" alt="焦点卡片回到中部">

## 保留的异常与验收界限

首次在最终版本并行执行四组双页脚本时，[WebKit 五项](before/cold/webkit-a.jsonl)在等待目录时超出 6.5 秒，尚未答题，其他七个场景通过。未提高超时。[单独三次](privacy/isolated-3.jsonl)均通过，[再次并行](privacy/replay.log)八个场景全过。另起 20 组双页，[五项](privacy/cold-a.jsonl)与[十二项](privacy/cold-c.jsonl)共 40 页均正常，未捕获加载错误。等待超时原因仍未定位。它与 MQD-119 的独立历史刷新崩溃分开记录。

早期采样出现[源码与清单不匹配](before/run1/chromium-c.err)、[误把可手动下载当成自动下载](before/run2/first-check.diff)、[十二项目录一次超时](before/run3/webkit-c.jsonl)。测试改用对应源码，明确区分按钮存在和实际下载。另有一次[测试脚本上下文错误](before/leave-chromium-a.err)，改用支持双页的浏览器上下文后复测。未跳过产品断言。

[脚本实跑](anchor/owner-guide.json)先用改动过的副本验证拒绝，再用正确版本执行检查。实际本机解压后核对了[推荐返回](anchor/package-chromium.jsonl)和[卡片下载及撤回](anchor/actual-webkit.jsonl)。七个入口逐项复建、退出和核验监听关闭。没有分发 ZIP。未签署内容、隐私、权益或上线批准，也未将自动化、下载次数和内部评审换算为真实传播或复访。

## 复跑与回退

从[交接说明](../../HANDOFF.md)安装相同依赖。下列 shell 例子从仓库根执行，`R` 为绝对路径，包含干净的 `source` 和相应的 `a`、`b`、`c` 子目录。`OUT` 是新的临时目录，`QA_BROWSER_DIR` 指向 Playwright 的安装目录。Node.js 22.23.5、Playwright 1.56.1、Linux Chromium 141、WebKit 26。

```sh
E="$PWD/docs/evidence/v35"
node "$E/visual/probe.mjs" "$R/source" "$R/a" "$R/c" "$OUT/screens"
node "$E/visual/probe.mjs" "$R/source" "$R/a" "$R/c" "$OUT/large" --long
bash "$E/privacy/run.sh" "$R" "$OUT/tabs"
node "$E/privacy/cold.mjs" "$R" webkit a 10
node "$E/privacy/revisit.mjs" "$R" webkit a
node "$E/direct/extra.mjs" "$R" c webkit
node "$E/anchor/six.mjs" "$R/b" "$R/source"
node "$E/focus/outside.mjs" "$R" webkit partial 3 "$OUT/outside"
```

[专项退出码](process-status.json)按采样时文件名集中记录。早期故障的报错路径缩写为 repo 和 qa。通用测试的命令、原始退出码和日志摘要见表中各版 65 项检查。

需要回退时，按表中固定提交在新的独立目录重建。保留工作台导出的草稿，关闭运行中的本机服务，再换版本。上一版与当前版本无需迁移历史格式。早于 3433526 的版本不支持返回报告。不同端口的本机存储不互通。
