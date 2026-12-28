# 不能把第二击当成确认删除

MQD-244，P1。上次修复保护的是答题进度。这次从「本机历史」移除摘要。出现确认面板时页面会滚动，底部的确认按钮可能移到刚才的手指下方。已有操作只验证了先按移除、再按取消或确认，没有覆盖连续点按。误删后无法恢复，影响五项与内部十二项目录，比优化文案优先。保留主动清除与取消，沿用旧的存储比对和跨页冲突处理。

[6aff0ba](https://github.com/QingShanLianJiuYu/MindQuiz/commit/6aff0ba8b1738bc0ff7945dda67d9bee96fdfb80) 五项清单 1c637369。在 Chromium 用两份虚构摘要、一份进度和一个无关键检查。7 种窗口 × 3 个字号 × 两类按钮的 [42 次布局探测](positions.jsonl)中，26 次存在可重合区域。探测是滚动到视窗底端、按 Enter 后计算新旧矩形的交集，不能推算真实误删率。

[真实事件序列](before.jsonl)用 375 × 812，滚到底边再向下滚 22 像素。普通字号 (131, 762) [第一击前](before/clear-history-mouse-before.png)有两条，[双击后](before/clear-history-mouse-result.png)全部消失。200% 字号 (293, 753) 双击移除第一条，也[只剩一条](before/remove-one-mouse-result.png)。双触结果相同。四组第二次均实际按中确认，其他键未变。受信输入来自浏览器自动化。

从仓库根目录用此前的五项制品复核，QA_BROWSER_DIR 指向已安装 Playwright 的目录，SHOTS 为新建的空目录。

```sh
node docs/evidence/v427/align.mjs "$FIVE" .
SHOTS="$SHOTS" node docs/evidence/v427/strike.mjs "$FIVE" .
```

## 确认支持取消，三连按仍需核对

把原操作加入 product-history-remove-browser，在当前浏览器先测确认面板的实际位置，取消后调整滚动，再发出鼠标双击。检查两次受信点击的真实目标。在 1c637369 上于 (131, 760) 复现全清，确认面板应仍显示的断言失败，退出 1。独立测量的大字单条位置为 (295, 752)。

[第一稿](first/five-after.jsonl)让移除确认沿用清除进度的按下与点击配对方法。只在当前删除面板记住开启动作的位置和时间。移动不超过 6 像素，且不超过 500 毫秒或被浏览器认作连击时，拦下确认并把焦点放回取消。其他按钮不锁定，键盘操作不必等待。存储、授权、锁和比对方式不变。五项 dbab0427、十二项 3d4ab570 的 [Chromium 两页](first/five-single.jsonl)与[WebKit 两页](first/v32-single.jsonl)和[两种输入](first/v32-after.jsonl)通过。

独立审查提出连续三次点按的风险，实测为真。WebKit 的连续触摸随后产生三个独立的鼠标点击，detail 都是 1。[全清](first/clear-history-touch-result.png)相邻相差 280 和 468 毫秒，[单条](first/remove-one-touch-result.png)相差 283 和 274 毫秒。第二击被拦，第三击距首次已过 500 毫秒，[两份均误删](first/triple.jsonl)。加入实际时间序列后，八项单测中第三击用例失败，退出 1。

[目录的沟通卡](first/intro/catalog-touch-before.png)与进度查找也能用同一原理误清。真实作答前两题，主动保存后得到 201 字节。两次都在第二击拦住后由第三击触发「清除进度并重答」，[目录](first/intro/catalog-touch-after.png)和[查找](first/intro/lookup-touch-after.png)重回第一题，[记录消失](first/intro/events.jsonl)。三触回归退出 1。MQD-241 的两击记录仍成立，三击此前未验。

## 连续误触也要有机会取消

只在拦截清除动作时更新比对时刻。保留最初的坐标，后续点击不能把保护区逐步带到另一个按钮。超过相邻时间范围且浏览器不判为连击、或在其他位置发出的操作仍按普通输入处理。答题等操作原来的 350 毫秒范围不变。

- 十二项 WebKit [三触](final/triple.jsonl)，[全部](final/clear-history-touch-result.png)及[单条](final/remove-one-touch-result.png)都保留两份原始摘要，下一次 Enter 取消。键盘重新开启并确认仍可移除。
- 五项 WebKit [实测事件](final/intro/events.jsonl)核对三次均为可信点按，第二、三次均落在清除上，两次间隔各不超过 500 毫秒，首尾超过 500 毫秒。三击后再按 Enter，[目录](final/intro/catalog-touch-enter.png)和[查找](final/intro/lookup-touch-enter.png)都停在介绍，仍能续答，201 字节的进度原文及其 SHA-256 均未变。之后[单独主动清除](final/intro/lookup-touch-deliberate.png)进入第 1 题。
- 五项 Chromium 与十二项 WebKit 的 [双击与双触](final/five-after.jsonl)按[同一组坐标](final/v32-after.jsonl)复测，第二击确实落在确认按钮上，[全清](final/clear-history-mouse-result.png)与[大字单条](final/remove-one-touch-result.png)均可取消。

### 复验

以改后清单为准，五项 cff588e6、十二项 13ed27af。使用已安装的 Playwright，ROOT 为仓库根目录，FIVE、V32 为对应制品，DIGEST 为五项清单 SHA-256，OUT 为新建的空目录。WebKit 自动化不能代替 Safari、设备或读屏。跨越时间范围的手动点击、设备输入法与个人操作习惯仍需分别验证。

```sh
cd "$ROOT"
node tests/ci/product-history-remove-browser.mjs "$FIVE" .
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-history-remove-browser.mjs "$V32" .
mkdir "$OUT/five" "$OUT/v32" "$OUT/triple"
PROTECTED=1 SHOTS="$OUT/five" node docs/evidence/v427/strike.mjs "$FIVE" .
PROTECTED=1 MQ_INTERNAL_WEBKIT=1 SHOTS="$OUT/v32" node docs/evidence/v427/strike.mjs "$V32" .
PROTECTED=1 MQ_INTERNAL_WEBKIT=1 SHOTS="$OUT/triple" node docs/evidence/v427/triple.mjs "$V32" .
node docs/evidence/v427/intro-three.mjs "$FIVE" . "$OUT/intro" "$DIGEST" webkit '.*' 310
node docs/evidence/v427/assert.mjs
```

最后一条读取入仓的受测记录。复跑前三触时需核对各次真实间隔与命中位置，时钟随机器负载变化。没有命中、两次相隔超过 500 毫秒或从第一击到第三击总长不足的样本不能作为上述边界通过的证据。

[五项 Chromium 两页](final/five-single.jsonl)与[十二项 WebKit 两页](final/v32-single.jsonl)均通过。包括另一页同数目替换时取消删除、刷新回焦、首次读取前不查进度、过期撤回和续答。十个文件 184 项通过，包括独立工作台隔离和连续点击的时刻与位置。独立复核检查了键盘、按下后取消、原始触点与 WebKit 产生的鼠标点击。未改变正式计分、保存结构或跨页存储比对。

```sh
node --test --test-concurrency=1 tests/ci/{quiz-attempt-lifecycle,product-storage,product-content,product-expansion,candidate-guide,candidate-build,workbench-contract,workbench-isolation,workbench-runtime,workbench-build}.test.mjs
```

## 同址回退

[五项两轮实测](rollback/README.md)从 6bdeba8 升到 0fcd48d 再退回、重进。团队和沟通的新版摘要均能在旧版读取，重新升级后显示对应通用建议。8 次续答，72 次浏览器响应及另行发出的 360 次资源请求通过核对。用 `python3 -B docs/evidence/v427/rollback/validate.py` 核对精简记录。有效期按保存时间核算。最初两次工具异常见[记录](rollback/attempts.json)。

## 托管复验

[52302289886](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52302289886) 对应 0fcd48d，六组通过。五项和十二项各跑 Chromium、WebKit，[每组 44 种草稿操作](hosted.json)。连续两次操作命中确认时仍可取消，双页更改被截住。[查找](lookup.json)首次进入不读进度，主动查询五项，无写入。四组清单与[报告、复制和工作台](views.json)一致，两个内核各核对 26 份迁移。此处未覆盖后来发现的保存回执和生成中下载。

## 固定体验的来源

从干净的 [0fcd48d](https://github.com/QingShanLianJiuYu/MindQuiz/commit/0fcd48d78d82debf7073eaaa824b8e966c83016c) 独立构建并校验[六套制品](profiles.json)。五项和十二项与受测目录逐个文件相同。工作台页面从十二项对应的编辑器和模板生成，独立同屏练习仍用 be2e3ad。对比 6bdeba8 的清单时，首次检查没有预期到 imports 变化。核对历史模块确实引入了 quizModal 的两项确认保护后，三套目录均只准这一个新增依赖，其余依赖不变。复验团队 3125 种组合、沟通 4096 种组合、旧稿迁移与拒绝样本。组合计数不代表使用人数。

[脚本 cee9cf2](https://github.com/QingShanLianJiuYu/MindQuiz/commit/cee9cf22516bc58d85d6d86998378f510c4693bc) SHA-256 为 `0fc8987c373af4a7be5e63f0a7e05ce9162bb5174ca030f2b6bdf9ad58c787cf`。[说明](../../RC15.md)和[体验验证记录](owner-guide.json)另记原命令、Windows 和停止。MQD-116 保持外部待验。

该体验不含后续[分享修复](../v428/README.md)和[保存回执改动](../v429/README.md)。请等预览加载完成后再下载，改选后通过站内退出核对进度，避免在两页同时编辑同一题。

[Windows 52307156702](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52307156702) 实际检出 [79c912f](https://github.com/QingShanLianJiuYu/MindQuiz/commit/79c912faf5ad6f0f8f4cdee5b80b394b07f7d475)。PowerShell 7.6.11，核对[八组输出](windows.json)的产品、清单、入口、文件数及 HTTP 200、403、405。默认五项构建的是 0fcd48d，46 个文件。未代签负责人实机。

## 原命令实启

对照 [79c912f 指南](https://github.com/QingShanLianJiuYu/MindQuiz/blob/79c912faf5ad6f0f8f4cdee5b80b394b07f7d475/docs/RC15.md)。Linux PowerShell 7 在三个新的临时目录按原命令下载并核对脚本，用普通启动参数，分别选择 five、v32、workbench。每次确认检出、制品清单、资源字节和页面，最后向原终端发送 Ctrl+C。三组均退出码 0，监听关闭并清理临时目录，见[实启回执](owner-guide.json)。

- 五项 [Chromium](launch/five-chromium.jsonl)、[WebKit](launch/five-webkit.jsonl) 与[内部十二项](launch/v32-chromium.jsonl)实答、分享、撤回、历史及续答。对照清单核对实际脚本和样式。另查[沟通](launch/five-communication-v5.jsonl)、[社交恢复](launch/five-social.jsonl)、[团队和进度](launch/five-team-progress.jsonl)、[连点确认](launch/five-history-confirm.jsonl)。
- [工作台编辑器资源](launch/workbench-assets.json)及[旧稿迁移](launch/workbench-v5.jsonl)已核对。本次交付不含后续发现的[误核对保护](../v430/before/README.md)。另存时避免连续点击，切换前请实际打开导出文件检查。
