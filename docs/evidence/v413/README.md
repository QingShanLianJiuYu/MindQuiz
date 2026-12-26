# V4.13 · 预览和独立作答

[上次研发验证](../v412/README.md) · [固定体验](../v411/README.md)

## MQD-218

检查已落地的三份独立测试和编辑器里的预览。它们与目录版共用页面结构，输入事件处理和后退方式不同。默认五项已说明上一题；独立版仍提示「你可以返回修改」。优先核对这句话的实际后果，避免把目录的续答承诺带给没有存储的练习。内部所有 D 共用一套运行程序，改动可以单独验收。权重、内容签收、真人找题和真实设备仍有外部依赖。

b9fb908 的 [Chromium](chromium-old.jsonl) 与 [WebKit](webkit-old.jsonl) 共六次，真实上一题保留所选项，浏览器后退再前进会回介绍，重开是空答卷。[原第 2 题](before/chromium-question.png)只提示「返回修改」。合成键盘事件中，keyCode 229 配合数字 1 会选第一项，已取消的左箭头会回第 1 题。工作台首次回归在断言提示包含「后退」时退出 1，实际为「选中一项后继续。你可以返回修改。」。这不是系统输入法或受访者实际行为记录。

初改仅在 D 运行程序中传入当题说明。先通过[编辑器预览 Chromium](test-0.jsonl) 与 [WebKit](test-1.jsonl) 的桌面、手机用例。继续以干净检出核对三份独立登记、共用构建与按键。

### e49c9ff 实测

[Chromium](chromium-new.jsonl) 和 [WebKit](webkit-new.jsonl) 从新目录逐个打开雨声、小店、接续手头的事。6 次第 2 题均未受 229 数字键和已被其他组件消费的方向键影响。用「上一题」仍能看到原选择。浏览器后退再前进返回介绍，重新进入为空，本地及会话存储均为零。[320 宽改后](after/chromium-question.png)及 [WebKit](after/webkit-question.png)能同时看清题干、两行提示、选项及按钮。[重开介绍](after/webkit-restored.png)提示本次作答只在当前页面有效。

[预览一](clean-0.jsonl)和[预览二](clean-1.jsonl)分别核对桌面键盘、手机触摸、改选、并列及退出重开。[小店 Chromium](night-0.jsonl) 与 [WebKit](night-1.jsonl) 复查横屏、大字、单结局和三结局。两套目录制品与 b9fb908 逐文件相同。D 的三个独立制品分别重新构建和校验，保留各自登记身份。

## MQD-219 · 暂回编辑与退出

独立复核雨声的未导出 v2，按住 Enter 暂回编辑后，同一按键又唤起旧预览。退出介绍时同样重开。[Chromium](repeat/before/chromium-repeat.jsonl) 和 [WebKit](repeat/before/webkit-repeat.jsonl) 记录焦点与答卷。没有发现误答或稿件丢失。此项直接影响预览工作，复现稳定，只需改工作台的按键范围，故在更新固定入口前优先处理。

第一次把用例放到既有修订流程中没有触发缺陷。那条路径曾在编辑区按 Enter，遗留了按钮状态。改用独立页面，先输入两行换行，再用鼠标打开预览。运行 workbench-cases-browser 在 Chromium 确认旧版断言失败，退出 1，held Enter reopened the preview。工作台的编辑区与预览区是并列节点，原来只在编辑区记首次按键，修订后在同一文档内识别按钮起始按键。文本框的连续换行仍可用。
