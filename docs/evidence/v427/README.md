# 不能把第二击当成确认删除

MQD-244，P1。上次修复保护的是答题进度。这次从「本机历史」移除摘要。出现确认面板时页面会滚动，底部的确认按钮可能移到刚才的手指下方。已有操作只验证了先按移除、再按取消或确认，没有覆盖连续点按。误删后无法恢复，影响五项与内部十二项目录，比优化文案优先。保留主动清除与取消，沿用旧的存储比对和跨页冲突处理。

[6aff0ba](https://github.com/QingShanLianJiuYu/MindQuiz/commit/6aff0ba8b1738bc0ff7945dda67d9bee96fdfb80) 五项清单 1c637369。在 Chromium 用两份虚构摘要、一份进度和一个无关键检查。7 种窗口 × 3 个字号 × 两类按钮的 [42 次布局探测](positions.jsonl)中，26 次存在可重合区域。探测是滚动到视窗底端、按 Enter 后计算新旧矩形的交集，不能推算真实误删率。

[真实事件序列](before.jsonl)用 375 × 812，滚到底边再向下滚 22 像素。普通字号 (131, 762) [第一击前](before/clear-history-mouse-before.png)有两条，[双击后](before/clear-history-mouse-result.png)全部消失。200% 字号 (293, 753) 双击移除第一条，也[只剩一条](before/remove-one-mouse-result.png)。双触结果相同。四组第二次均实际按中确认，其他键未变。受信输入来自浏览器自动化。

从仓库根目录用此前的五项制品复核，QA_BROWSER_DIR 指向已安装 Playwright 的目录，SHOTS 为新建的空目录。

```sh
node docs/evidence/v427/align.mjs "$FIVE" .
SHOTS="$SHOTS" node docs/evidence/v427/strike.mjs "$FIVE" .
```
