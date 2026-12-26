# 取消保留时只拒绝移除一次

干净基线 `2b7d26b509d56e7e1fc014e84a5db9d22f96a706`，默认 five，制品清单 SHA-256 为 `a06375c4996bd82e040704499b7c74b6582d4605c772225752df7e43ad9d1dbd`。Chromium 141 后 WebKit 26 依次运行。每个引擎新建空浏览器上下文，390×844，中文，键盘答题，仅使用本地校验制品。仅对团队协作草稿的首次取消调用模拟一次 removeItem 抛出 SecurityError，其他存取调用正常。原始草稿和摘要只在运行时逐字比较，日志记录相等、操作次数与界面内容。

- 虚构答卷 14253。答完第 2 题主动勾选，成功写入包含两项选择的草稿。按空格[取消勾选](baseline/chromium-refused.png)后明确提示未获清除许可，建议稍后重试。框已取消，剩余三题仍保留警告。答题页没有无需重新开启保存就能重试清除的按钮。
- 继续完成[明确议题报告](baseline/chromium-report.png)，失败告知消失。[主动保存摘要](baseline/chromium-summary.png)后提示摘要成功，仍无旧草稿警告。此时写入草稿只有第 2 题那一次，尝试移除一次，拒绝一次，原文未变。旧进度没有包含第 3 至 5 题选择。
- 返回目录打开[介绍](baseline/webkit-intro.png)，显示已答 2 / 5，没有失败告知。按[继续答题](baseline/webkit-old-return.png)实际恢复到第 2 题选项 D，保留框开启。由此确认仍能恢复旧选择。
- 间接补救路径有效。后退、前进回介绍，明确选择「清除进度并重答」，进入第 1 题且已答 0 题，草稿变为空。累计草稿写入 1 次，移除请求 2 次，仅第一次被拒，摘要原文未变。此例未发现新增写入或跨页覆盖。

代码定位见 `js/candidate-entry.js` 的 `setCandidateDraft` 与 `publishCandidateReport`。取消即停止新保存，交卷逻辑将停止保存视作无需清除。建议保留这次移除失败状态，提供针对原版本的显式清除重试，并与摘要回执分开呈现。处理期间如果其他页面已经变更草稿，应保留对方的版本。

[原始驱动](clear-once.mjs) · [串行运行](run.sh) · [Chromium 日志](baseline/chromium.jsonl) · [WebKit 日志](baseline/webkit.jsonl)

基线脚本断言旧行为，运行成功表示复现。若需迁移，请从已配置 Playwright 的环境运行 `node clear-once.mjs <只读源码> <five 根目录> <新证据目录> chromium`，再将末项改为 `webkit`。未使用真实用户或生产数据，未测试真机和持久拒绝。
