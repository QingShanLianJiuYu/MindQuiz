# MQD-272 · 看清要保存或下载的内容

灵魂动物 3421422313 的报告上按 Tab，聚焦保存摘要。把 320×568 竖屏转为 568×320，键盘焦点仍在按钮，屏幕上却只剩计分说明。两倍字号时还可影响打开预览、加入角色和下载。在报告和预览中，只有这四个操作获得键盘焦点且越界时，才把控件或带说明的复选框移进视口。不写摘要，不修改分享选择，不代替用户触发下载。

| Chromium 实屏 | 651ff4e | 85d3dc2 |
| --- | --- | --- |
| 保存摘要 | [原图](candidate-save-100-before.png) | [修复后](candidate-save-100-after.png) |
| 保存摘要，两倍字号 | [原图](candidate-save-200-before.png) | [修复后](candidate-save-200-after.png) |
| 预览邀请卡，两倍字号 | [原图](candidate-share-200-before.png) | [修复后](candidate-share-200-after.png) |
| 加入角色，两倍字号 | [原图](candidate-share-toggle-200-before.png) | [修复后](candidate-share-toggle-200-after.png) |
| 下载，两倍字号 | [原图](candidate-download-200-before.png) | [修复后](candidate-download-200-after.png) |

按制品运行 `MQ_INTERNAL_WEBKIT=0 node tests/ci/product-role-journey-browser.mjs "$artifact"` 以及内核 1。可选第二参数为匹配的源码根目录，v32 自动识别。记录实际响应的模块摘要、焦点、边界和中心命中。旋屏之间不重新聚焦，按下 Enter 下载的是默认邀请卡。两个内核的自动化不能代替真机。

修前四组各记录 16 次转向。Chromium 每组 6 次未完全可见，WebKit 每组 5 次。首次 five Chromium 在之后的触摸连点下载用例中出现过一次标题焦点断言失败，原始事件没有计时，原因未定。给连点用例增加受信按下与点击记录，保留原断言。补测 five 原版同点两次点击相隔约 64 毫秒，第二次命中下载，焦点在标题。这次观察不能排除上次风险。

## 验证与交付

[本地对照](report-rotation.json) 按每组 16 次记录，字段依次为操作、根字号百分比、视口、上沿、下沿、中心命中和完整可见。修后四个进程分别退出 0，64 次均可见。每组确认旋屏没有生成历史或下载，默认邀请未勾角色，主动 Enter 后只下载邀请图。原版五项双核最初使用不带时序记录的测试，原版 v32 和原版五项 Chromium 补测、四组修后使用 85d3dc2 的同一份脚本。补测仅在最终旋屏断言失败。99 项单测通过。

[六套干净清单](profiles.json) 与 V4.43 对照均只改动 js/quizModal.js。[同址切换](rollback/events.jsonl) 经过 V4.43 → V4.44 → V4.43 → V4.44，历史、进度、期限与邀请及角色图片已复核。脚本 431cb32 运行 52723685700 在指南核对时仍读到上一版 89d5ed 和 651ff4e，未进入八入口。[配套指南](windows.json) f6c261a，运行 52723742941 作业 163175711258 八入口通过。另按此指南在 Linux PowerShell [真实启动](owner-guide.json) five、v32、workbench，核对响应、实际加载资源、停止及释放。尚需本人 Windows 和真机验收。

## MQD-273 与 MQD-274

[完整历史作业](windows-history.json) 对应 7b7992e，运行 52724304186 作业 163177601986。日志确认 fetch-depth 为 0，指南 3/3，跳过 0，八入口复核通过。此提交同时误把任务队列写入 QA.md，Windows 作业无法发现该错误。cfe464e 完整恢复原有文字并补充指南检查方法，产品、脚本和指南未变。后续 c861961 提供针对暂存区和提交快照的只读检查，见 [QA](../../QA.md)。归档断言仅核对已记录的检查。
