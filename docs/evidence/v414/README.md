# V4.14 · 回忆和愿望分别贡献了什么

[改前独立核验](review/README.md) · [并列中的连接](review/before/chromium-344134-relational-example.png) · [同一答卷的安静](review/before/chromium-344134-serenity-example.png)

在 e49c9ff 逐份核对五项的合法组合，未发现误计分或引用未选选项。1b5d9db 与 e49c9ff 的 five 制品逐字节一致。344134 有两个 8 分，原来同样提示「回看一个近期片段」。连接的主分都来自愿望和打动人的话，安静的主分都来自回忆。回忆只给连接辅分，不能据此假定近期有过相处的经历。原例子已经允许想象下一次，仍缺题目如何支持这个结果的说明。

优先处理报告阅读。544 份理论答卷中至少一个最高方向的回忆只有辅分，可直接用题号和现有分值复核。另有 516 份的某个最高方向只有意愿辅分，有回忆主分，继续以回忆为例。两组有交集，共 889 种组合。以上不表示实际用户比例。H-01-D 等关联分依据由内容负责人复核，权重保留。工作台长按已修，真机和发行另需外部条件。

## MQD-221 · 解释与恢复

初稿基于 1c22032。产品 [6 个失败到 63 项通过](unit.json)，完整产品单测 195 项通过。按每个方向查阅全部贡献，包括最上面两项没有显示的辅分。回忆没有贡献时保留 v3 的愿望说明。回忆只有辅分时，另行提示主分来自愿望或打动你的话，示例改用「想象一个你期待的片段」。若有回忆主分仍可回顾片段。按旧报告版本重建不会得到新增提示。

[比较程序](compare.mjs)用两份受测制品逐份核对 [4,096 种组合](comparison.json)。5,336 个最高方向中，544 个仅有回忆辅分，含 405 个并列方向。91 个纯愿望方向继续使用原提示。所有题目、选项、分值、排序、示例正文、建议、历史可读取的行动均一致。

[同地址切换](transition.mjs)在 [Chromium](transition/chromium-switch.log) 和 [WebKit](transition/webkit-switch.log) 从 v3 实答 344134，保存并列摘要，再答两题保留进度。关闭本次服务，沿用同一个本机地址换成 v4。读取[两条原建议](transition/chromium-v3-history-2.png)，第 2 题原选择仍在。继续交卷清掉进度，取消替换保留原始摘要，确认才替换为新版。回退时[旧版只显示摘要](transition/webkit-v4-history-0.png)，换回新版又能[分别展开两条小行动](transition/webkit-v4-history-2.png)。使用浏览器实际存储，测试程序不直接写入。此检查刻意保持端口，Windows 再次启动时端口可能变化。

[工作台实测](migration/README.md)使用 1b5d9db 两份原始导出，迁移和普通导入分开。两个引擎各 14 条，包含旧来源、进度稿、新快照、另存和恢复。独立准入不变。

[独立双引擎](initial/README.md)逐引擎 11 份实答和 14 个最高方向。三份并列每次仅更改其中一侧。初稿 [Chromium 五项回归](initial/browser.jsonl)通过，工作台和固定指南另有 34 项通过。独立复核发现并列跳转后 320×568 根字号 200% 时说明下沿超出屏幕 141 至 151 像素。单独加入可见范围回归，再缩短提示。此页上半部分仅为初稿的测量。

## 320 宽并列实屏

9feebf5 的五项制品在新增的 product-report-return-browser 断言上退出 1。根字号 200%，标题上沿 14.28，说明下沿 718.84，视口高 568。保留主分来自愿望或打动你的话、回忆按规则加辅分两点，删去重复的解释。并列跳转和正文顺序保持不变。仅更改了[视图和测试](final/working.json)，[全部答卷和摘要再核](final/comparison.json)。

| 同一份 344134 | 初稿 | 缩短后 | 提示下沿 |
| --- | --- | --- | --- |
| Chromium | [实屏](initial/jump/v4-chromium-320-200.png) | [实屏](final/jump/v4-chromium-320-200.png) | 560.45 |
| WebKit | [实屏](initial/jump/v4-webkit-320-200.png) | [实屏](final/jump/v4-webkit-320-200.png) | 553 |

[六个视图的测量](final/jump-checked.json)与原始 v3 对照，只有连接增加提示。可在 320 宽看到标题、主辅分和完整说明，继续向下仍需滚动查看依据、例子与行动。此处为模拟屏幕与根字号，系统字体需真机另验。

9ec39e5 新检出完成 229 项自动检查，五项和十二项与受测目录逐字节相同。两引擎各跑 11 份实答并[复核 14 个结果](final/checked.json)，再做同地址的[升级](final/chromium-switch.jsonl)和[回退](final/webkit-switch.jsonl)，每个引擎均实际切换两个方向。新版标题、主辅分和说明在并列跳转时可见。报告返回检查在[五项 Chromium](final/report-five-0.jsonl)、[五项 WebKit](final/report-five-1.jsonl)、[内部 Chromium](final/report-v32-0.jsonl)、[内部 WebKit](final/report-v32-1.jsonl)各 8 项通过。

## MQD-222 · 过期后保留本次选择

[复现、实现与验证](expiry/README.md) · [时钟和双页独立验证](expiry/RESULT.md)。从退出弹窗返回，可以继续之前的选择。只有重新勾选且未出现另一页的更改时，才重新保留进度。
