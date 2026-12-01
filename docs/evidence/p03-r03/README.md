# P03-R03 原创逻辑挑战

题库和独立计分提交 `56a468b`。首次完整功能提交 `a0d07ca`，修正首屏恢复后的验收提交为 `a0f7579`。以下图像拍自冻结 Git 版本的环回应用，所有作答均为自动化夹具。 [逐题内容与权利](item-review.json) · [独立答案和反例](independent-key.json) · [原始浏览器](logic-browser.jsonl)

```sh
node scripts/serve-product-candidate.mjs 5509 --logic
node --experimental-default-type=module --test tests/ci/product-correctness.test.mjs
node --experimental-default-type=module tests/ci/product-logic-browser.mjs
```

测试入口为 `http://127.0.0.1:5509/candidate/research/logic-challenge/`。可用 `--research --logic` 同时启用大五与逻辑两个研究路径。普通目录和五个详情在四种开关组合的 HTTP 文档字节一致，未启用时逻辑入口及四个文件返回 404。 [独立开关对照](independent-runner-matrix.jsonl)

| Chromium 视口 | 完整作答与增强检查 | 实际截图 |
| --- | --- | --- |
| 1440×900 | 键盘操作全部 16 题，答对 16，正确率 100%。 | [介绍](screens/desktop-intro.webp) · [答题](screens/desktop-q1.webp) · [报告](screens/desktop-report.webp) · [解析](screens/desktop-explanation.webp) |
| 768×1024 | 答对 0，正确率 0%。浏览器后退、前进后清除报告。 | [首题](screens/tablet-q1.webp) · [报告](screens/tablet-report.webp) |
| 390×844 | 答对 8，正确率 50%。尝试非法选项、返回更改并按最终选择复算。 | [介绍](screens/phone-intro.webp) · [首题](screens/phone-q1.webp) · [报告](screens/phone-report.webp) |
| 320×780 | 答对 3，正确率 19%。末题缺答时保持进度及当前题。 | [末题](screens/narrow-q16.webp) · [报告](screens/narrow-report.webp) |
| 320×600 | 答对 6，正确率 38%。下一题连点、取消退出、确认退出、重开和刷新均实测。 | [介绍](screens/short-touch-intro.webp) · [首题](screens/short-touch-q1.webp) · [图形文字](screens/short-touch-graphic-text.webp) · [报告](screens/short-touch-report.webp) · [解析](screens/short-touch-explanation.webp) |

五个视口逐题核对稳定选项、选择状态和实际报告中的正确项。每种路径完成 16 题，检查 7 张题面图的文字入口。累计 318 个同源静态 GET，API 请求、存储改写及私人下载均为 0。既有存储夹具及 Cookie 前后相同。 [浏览器实测](logic-browser.jsonl)

资源故障在短屏实跑时让题库模块返回 503。初版提示起始 y=718，同时保留旧控件。最终用可聚焦标题和两项真实恢复操作替换失效页面。独立的 320×600 和 390×844 均实际操作过刷新、返回五项及恢复首题。独立试跑也阻塞过窄屏样式，释放后开始完整答题。 [初版首屏](screens/short-touch-resource-failure-before.webp) · [最终首屏](screens/short-touch-resource-failure.webp) · [双视口前后对照](bootstrap-before-after.json) · [样式及独立答题](independent-wiring.log)

两次早期工作区测试在桌面答完整套题后失败。第一处测试选择器同时匹配外层解析和内层图形说明，改为解析的直接子标题。第二处测试在无触屏上下文调用触控退出，改用实际键盘退出。两次进程均退出 1，保留记录。最后一次工作区测试与冻结用例均退出 0。 [首次日志](first-warm-browser.log) · [第二次日志](second-warm-browser.log)

真机、Safari、完整读屏、真实难度、试测用时及生产尚未验证。报告以本套作答的结果为限。 [内容与风险](../../CONTENT.md) · [问题台账](../../ISSUES.md)
