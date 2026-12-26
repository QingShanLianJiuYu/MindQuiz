# 默认五项的窄屏文字和焦点

受测源码为干净分离检出 `20e116ef0ea8744bed799e6aacaf8d19943722a8`。five 的 `artifact-manifest.json` SHA-256 为 `254335d3fcc89ea0b8dd8d4fffb46644af33b6bc0398a75902047a8f13a76866`。新建浏览器上下文，只开放本机源，使用虚构选择与真实表单事件。无机型、真机键盘或操作系统缩放结论。

## 问题

320×568 根字号 200%，保存以下并列报告的摘要，关闭报告，移到本机历史，按 Enter 打开该记录。焦点位于标题，弹窗停在顶部。标题本可以完整放入视口，打开时尾部却在屏下，必须再滚动才能读齐。这里的历史记录和排名均完整，页面可继续操作。

| 答卷 | 浏览器 | 聚焦标题位置 | 首屏以下 | 实屏 |
| --- | --- | --- | --- | --- |
| 团队协作 11111，五向并列 | Chromium 141 | 236 至 680 | 112 px | [团队](chromium-320-200-meeting-role-reader-test-modal-title.png) |
| 团队协作 11111，五向并列 | WebKit 26 | 237 至 678 | 110 px | [团队](webkit-320-200-meeting-role-reader-test-modal-title.png) |
| 社交恢复 1111111，三向并列 | Chromium 141 | 236 至 744 | 176 px | [社交](chromium-320-200-ei-person-reader-test-modal-title.png) |
| 社交恢复 1111111，三向并列 | WebKit 26 | 237 至 741 | 173 px | [社交](webkit-320-200-ei-person-reader-test-modal-title.png) |

`quizModal.js` 中 `focusHeading` 重置滚动后调用 `focus({preventScroll:true})`，只有答题页题干才检查能否完整显示。建议历史摘要标题在容得下时只滚动必要距离，标题本身超高时保留开头。检查正常字号位置不动、标题不丢焦点、下一次 Tab 到「记录版本」，并保留其他视图行为。

## 检查范围

`fit.mjs` 依次完成团队协作 11111、灵魂动物 3421422313、幸福来源 214323、沟通风格 111111、社交恢复 1111111。覆盖首页、介绍、34 题、主动留进度、报告、分享预览、加入和撤回角色、保存历史、历史小行动展开及取消移除和清除。测试卡片除首次外直接定位后按 Enter，答题用 Tab 和空格，测焦点仅检查当前元素和实际命中，无主动滚动。对可显示的中文段落和操作文字，记录跨行文本最宽一行的近似 em 数，至少三行且最宽不足 2.2em 的标为疑似竖排。另测文档和弹窗横溢、控件自身横溢或高于一屏。此筛查未穷举所有答卷或手工展开全部计分细项。

两引擎在 320×568 各测 74 个页面状态、441 次焦点。最窄的多行片段出现在题号标签，约 3.1–3.2em，没有逐字排列。除上表的摘要标题，已测焦点和首中尾三点命中均正常。数值详见 [Chromium](chromium-320.jsonl) 与 [WebKit](webkit-320.jsonl)。

[桌面 Chromium 1366×768](chromium-1366.jsonl) 常规字号下同样实测 74 个状态、441 次焦点，未见截断、溢出或竖排。见[桌面团队摘要](chromium-1366-100-meeting-role-reader-test-modal-title.png)。

## 复现脚本

`tie-reader.mjs` 单独检查上述两份历史摘要及其第一个 Tab 后落点。在 320×568 和 568×320 双倍字号下，两引擎均只能看见末项顶部，按 Tab 后标题整体已经移至屏幕上方。1366×768 常规与双倍字号下可完整显示。见[定向 Chromium](tie-chromium.jsonl) 和[定向 WebKit](tie-webkit.jsonl)。red 表示验证改前现象。fit 以扫描为目的，有几何异常时输出 issue 与截图，完成扫描不等于无异常。

在对应检出根目录配置独立 QA_BROWSER_DIR，设置 d 为本证据目录，dist 为匹配的 five 制品目录。

```sh
set -e
out=$(mktemp -d)
for e in chromium webkit
do
  node "$d/fit.mjs" "$dist" "$out" "$e" 320 200 > "$out/$e-320.jsonl"
  node "$d/tie-reader.mjs" "$dist" "$out" "$e" red > "$out/tie-$e.jsonl"
done
node "$d/fit.mjs" "$dist" "$out" chromium 1366 100 > "$out/chromium-1366.jsonl"
node "$d/sum.mjs" "$out"
```
