# 量表来源说明的键盘焦点

独立地用 Chromium 检查冻结 `c5fdc5a`，覆盖目录及六个研究首屏在普通、强制色模式下的真实 Tab，模拟 200% CSS 缩放。14 条首屏检查无横向溢出，落在交互控件上的焦点框可见。大五和职业兴趣在折叠的来源说明后将焦点移出 `aria-modal` 活动区。独立入口自身的页面 Tab 循环正常，图形逻辑的对话框首屏也能循环。 [首检数据](initial-focus.jsonl) · [定向错误](before.log)

大五此前未把 `summary` 包含在活动对话框的控件列表中。职业入口虽包含 `summary`，折叠后仍可能把带布局框但实际不可 Tab 的来源链接当作末项。修复用量表的共用标记纳入 `summary`，排除闭合详情正文里的链接。实际键盘检查两种视口各一条大五及职业，共四条。断言折叠后正反循环，展开时每条来源链接可逐项到达，`Escape` 能真实返回目录。 [修复实跑](passed.jsonl) · [质量门脚本](../../../../tests/ci/product-research-focus-browser.mjs)

当前是 Chromium 键盘、强制色及 CSS 缩放模拟。实体设备和完整读屏仍在独立验收范围。

`fc8a0c7` 后续全部 21 个冻结进程退出 0。独立 WebKit 还验证了两套量表各三种桌面、缩放和强制色组合，共六条，实际按键走过四个大五及两个职业来源链接。 [完整回归](final/final-regression.json) · [退出码](final/final-exits.jsonl) · [实际 WebKit](../compatibility/webkit/focus-webkit.jsonl)
