# V4.19 · 让第一句话回到答题时的场景

MQD-231。8a2cad5 固定体验 c4137a1，五项清单 6a67a564…。Chromium 键盘实答 121141 和 444314，四向都是 8、7、4、5，先讲重点最高。前者的主分来自群聊和核对数据，后者来自礼物和讲者观点。两张报告都建议在群里约定今晚发提纲。后者甚至在群聊题选了先问受影响的人。

沟通介绍承诺从六个情境找到一句开场。眼下这两份报告和承诺有差距。优先让读者在实际选过的主分情境中练一句话。与改题或改分相比，保留题库并沿用主辅分明细可以直接核对；首页吸引力与分享意愿仍缺观察依据。没有统计真实人群。

## 同分对照与选句

[原报告一](before-121141-direct.png)和[原报告二](before-444314-direct.png)来自[七份改前实答](before.jsonl)。先写 a communication opener 用例，改前因提纲建议相同退出 1。沟通报告升级到 v4，题目、计分、摘要字段与历史通用建议不变。每个方向从本次主分里选择开场，示例、开场、适用和提醒一起变化。切换只保留在本次报告中。若此前的复制请求还在等待，切换后旧响应不能改动提示和选区。

[独立全量检查](check/README.md)核对 4096 份理论答卷和 5104 个最高方向。首稿 c1bc179b… 能切换，但在 320 宽、字号 200% 下，[场景名称被截断](first-size-large.png)。[实测](size.jsonl)最长选项需 323 像素，可用 249。viewport.mjs 的首版适配检查退出 1。精简选项里的题号格式，并为选中第三条及以后的主分补出题号和选项原文。最终五项清单 4cef9194… 实答 123414，[桌面](size-ch-desktop.png)六个场景全部可选。[Chromium](size-ch-large.png) 实宽与所需宽度同为 234，[WebKit](size-wk-large.png) 同为 237。复跑时把 FIVE 指向构建目录，两个输出目录必须尚不存在。

```sh
node docs/evidence/v419/sample.mjs "$FIVE" "$REPORTS" chromium
node docs/evidence/v419/viewport.mjs "$FIVE" "$SIZES" webkit
```

[群里分工](plan.png)与[收到礼物](gift.png)在最终五项版的 Chromium 用相同两份答卷复测。另见[七份实答](proven.jsonl)。第一份也可练习核对数据，第二份还可选观点不同。保存仍用通用建议，原先的 v2 和 v3 按历史版本读取。

## 旧稿

从 8a2cad5 工作台在隔离副本修改一条建议和一个权重，记录[两个真实下载](migration-capture.jsonl)。仅将报告来源升到 v4 的试验副本[拒绝两个 v3 文件](migration-red.jsonl)。补上明确迁移路径后，独立副本用 Chromium [重新导出六份稿件](migration-copied.jsonl)，逐项核对旧版 v2 和 v3 的[内容、计分和报告指纹](migration-compare.jsonl)。正式题库没有采用作者的测试权重。独立副本仅验证工作台路径，完整制品另查。

dab4d2a 已在干净检出复建并校验六套，五项 4cef9194…、十二项 e4719d00… 与受测目录逐文件一致。[WebKit 五项](webkit.jsonl)核对两份沟通报告、延迟拒绝、主动复制、狐狸及并列和两份幸福来源。固化前在同一制品上[发现保存受阻问题](../v420/README.md)。先修复再统一交付，未把中间版当作 Windows 固定体验。

[中间版托管检查](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52280751845/job/161680219324)五组通过，独立制品作业在安装浏览器的 Ubuntu 依赖时达到 22 分钟上限并取消，未跑到该作业的实答。含后续修复的 87d6267 另计。
