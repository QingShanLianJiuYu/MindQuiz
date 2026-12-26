# V4.13 · 预览和独立作答

[上次研发验证](../v412/README.md) · [上次固定体验](../v411/README.md)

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

## MQD-220 · 本机体验

[Windows 命令](../../RC15.md) · [各范围清单](profiles.json) · [下载记录](owner-guide.json)。固定产品 1b5d9db，脚本 d1b2892。先从干净目录生成、校验六套制品，文件和清单与 e49c9ff 各范围一致。预览编辑器由检查器另行提供。本次核对模板、五个静态资源和填入目录后的入口响应。只更换启动脚本时，旧指南的两项断言均按预期失败。已增加本次临时脚本位置，便于核对后手动清理。仅用虚构答卷，设备与负责人签收仍待外部验证。

### 长按与工作台

[原始审读与工作台复验](review/README.md)按 e49c9ff 的雨声原稿分别核对 729 种理论组合和两个引擎的真实改稿、继续旧答卷、取消与确认刷新。1b5d9db 从干净源码重放 [Chromium](repeat/after/chromium-repeat.jsonl) 及 [WebKit](repeat/after/webkit-repeat.jsonl)。四次首按与长按的焦点、内容和答卷状态相同，均留在编辑器。[长按前版](repeat/before/chromium-pause-repeat.png)与[修复后](repeat/after/webkit-pause-repeat.png)分别显示旧预览和带焦点的继续按钮。

同一改动提交前通过 34 项工作台和指南检查。[Chromium](repeat/cases-0.jsonl)、[WebKit](repeat/cases-1.jsonl) 验证长按、连续换行、单独再按开启、改题、导出、重导、恢复和新建。另看[编辑器](repeat/editor-0.jsonl)[按键](repeat/editor-1.jsonl)以及[桌面和手机](repeat/runtime-0.jsonl)[预览](repeat/runtime-1.jsonl)。

### Windows 指南与真实制品

指南 1c22032，托管 [Windows 51904031465](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51904031465) 通过。实际命令从 Linux PowerShell 7.4.19 分别运行，先验脚本摘要再执行，核对两个临时路径、八个 HTTP 200、Ctrl+C 后八个端口关闭。检查程序收尾时清理它创建的专用临时目录。实际使用按指南手动处理。脚本不自动删除用户文件。另核对[工作台响应](combined/served.json)、[实测导出](combined/workbench-chromium.jsonl)、[十二项](combined/v32-tour-chromium.jsonl)和[独立雨声](combined/rain-radio-listen-chromium.jsonl)。

[五项桌面](screenshots/five-catalog-1366.png) · [手机](screenshots/five-catalog-390.png) · [介绍](screenshots/five-intro-390.png) · [答题](screenshots/five-answer-390.png) · [续答](screenshots/five-resume-390.png) · [历史](screenshots/five-history-390.png) · [狐狸报告](screenshots/five-report-390.png) · [展开明细](screenshots/five-report-expanded-1366.png) · [邀请](screenshots/心测-邀请卡-灵魂动物.png) · [角色](screenshots/心测-角色卡-灵魂动物.png) · [内部目录](screenshots/v32-catalog-1366.png) · [工作台](screenshots/workbench-1366.png) · [三向并列](screenshots/tied.png)

两次下载重建的 [Chromium](combined/tour-chromium.jsonl) 与 [WebKit](combined/tour-webkit.jsonl) 覆盖目录到历史。两引擎[固定答卷](combined/reports-chromium.jsonl)[各 12 条](combined/reports-webkit.jsonl)。[分享](combined/revoke-0.jsonl)[复核](combined/revoke-1.jsonl) 40 次导出、8 次阻止过期下载。[资源与隔离](combined/gates.json)逐个比对 45 项，20 条非默认路径不能访问。[切换、恢复和回滚](combined/recovery.json)六项通过。另附 [e49c9ff 的离线图册核验](combined/gallery.json)，实屏册与本目录截图各自记录版本。

[e49c9ff 五项草稿](combined/drafts-five.jsonl) 25 条通过。内部十二项 [首轮](combined/drafts-v32.jsonl) 有两次按键超过 4000ms，[记录](combined/draft-retry.json)保留退出 1。[复跑](combined/serial-v32.jsonl)保持相同限制，单独运行 25 条均通过。没有把首轮失败追认为通过。

MQ-001 至 MQ-005 分开见[待审清单](../../RC21-RELEASE-DECISIONS.md)。以上限于本地与托管环境，不涵盖负责人、真实手机、Safari、读屏、批准或实际发布。

### 独立恢复与托管

[仅 main 起点的恢复](combined/restore.json)取到研发指南 1c22032、脚本 d1b2892 和产品 1b5d9db。两套入口分别键盘实测五项的拒绝清除、换题、重试和防连按，邀请卡撤回后核对下载。首次探针误等重复提示，修正探针后复跑，未改产品。修正 README、RC26 所指旧版、RC21 签收的实际报告版号及 RC15 中团队协作键盘和旧建议的说明。命令块不变，自检复跑。

[托管检查汇总](hosted.json)含 2b7d26b、1601f9b、b9fb908、e49c9ff、1b5d9db 的 Linux 各六组，以及 1c22032 的 Windows 一组，分别对应文件内的 SHA。远端 Windows 没有代替负责人试用。
