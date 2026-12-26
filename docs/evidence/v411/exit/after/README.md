# 大字退出确认复验

`9adba734942df395c5a5f1466e255684d4ae63bc` 干净检出，两个组合串行抽验，中文界面、根字号 32px，568×320 和 320×568。每次打开或更新退出框，检查标题、正文、两个按钮均在可见区，中心命中、无横向溢出、弹窗滚动位置为零，且按钮高度至少 44px。对照 [179dba2 旧证据](../README.md)，未重复运行基线。

- 灵魂动物第 2 题先保存选项 2，模拟该草稿键写入被拒后改选选项 1。用 Escape、Tab、Home，之后转为竖屏并按 Enter 确定退出。重新进入实际恢复的是改选前的选项 2，草稿原文不变。
- 团队协作先保存第 2 题，打开退出框并将焦点放到确定退出。另一标签页继续同一份答卷并实际清除。收到真实 storage 事件后在「确定退出」中心连续双击，校验两次都命中同一坐标、真实 click 事件和按钮改名。焦点回继续答题，未连续放弃。取消退出后保留当前选择，另行确认退出后重新进入为全新答卷，本机草稿保持为空。
- 托管 Linux 浏览器鼠标双击与键盘，不代替触屏及实体设备。此组聚焦退出框，未将答题页另一个保存回执的可见度计入。

[驱动](check.mjs) · [Chromium five 日志](proof/chromium-five.jsonl) · [WebKit v32 日志](proof/webkit-v32.jsonl)

[Chromium 横屏](proof/chromium-five-failure-exit.png) · [转为竖屏](proof/chromium-five-failure-portrait.png) · [WebKit 横屏](proof/webkit-v32-failure-exit.png) · [外部清空后的第二次决策](proof/webkit-v32-clear-second-decision.png)

从本次干净检出的根目录运行，先按 QA 准备 QA_BROWSER_DIR 和 DIST 下的 five 与 v32。E 为本页所在目录。

```sh
out=$(mktemp -d)
node "$E/check.mjs" "$PWD" "$DIST/five" "$out" chromium > "$out/chromium-five.jsonl"
node "$E/check.mjs" "$PWD" "$DIST/v32" "$out" webkit > "$out/webkit-v32.jsonl"
```
