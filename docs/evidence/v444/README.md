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
