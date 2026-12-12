# 短屏与前进连触复验

`805130e3e2ae0baf2eacf203d2581c5bd60dce89` 为 MQD-146、147 受测提交。`d6d50f7` 为中间脚本。**此版仍有回退误触和大字号问题**，请按[体验页](../../../RC15.md)使用后续版本。

<img src="../short/q7-initial.png" alt="小店第七题末项在视区外，前进键已显示" width="250"> <img src="confirm/chromium-shop-375-q7.png" alt="改后第七题四项和按钮均在屏内" width="250"> <img src="confirm/webkit-shop-375-q7.png" alt="改后 WebKit 同题" width="250">

- [第一轮实答](../short/findings.md)与[失败断言](before/short-ci.json)。短屏曾能直接答完七题而没见过第四项。仅缩小空隙到 700 像素高仍遗漏部分中等高度，决定让按钮始终跟在全部选项后，840 像素高以内收紧标题和进度区，700 以内再调整选项间距。留足 44 像素点按高度。长题或大字号可能需要滑动。
- [回归进程](regression/results.json)。在独立工作树使用相同环境，56 个进程均退出 0。核心 235 项。四个视口覆盖两引擎、两套题，含 320×568、375×667、360×740、390×844。Chromium 另测从选项上开始的上滑。WebKit 为触摸点按和必要时的程序滚动。
- [原始事件和边界](regression/evidence.json)。Chromium 会将靠近边缘的触摸点击调整到控件上。保留 6 像素、350 毫秒限制，按触摸编号匹配后比较原始坐标，兼容 WebKit 鼠标型点击。[独立复测](confirm/summary.json)在两种引擎上各做触摸和键盘选题后触摸前进，三种尺寸，两套题。共 180 组跨题双击，22 次命中新题选项，未代选。另将小店第五题的重现条件加入 `911d279` 的持续测试，使用本轮制品验证。以上结论只适用于前进，反向另验。
- [范围](profiles.json)仅改变样式及 quizModal.js。[Linux 和 Windows](hosted.json)均通过。[Windows 脚本](windows.json)与[本地复建](local.json)六个入口摘要相同。Linux 的小店服务在 Ctrl+C 后端口关闭，PowerShell 返回 1，其余五个返回 0。退出测试逐个检查关闭和临时资源清理，记录子进程返回码。未将中断信号视作正常完成。后续脚本须重新复测。

取证脚本的原目录和摘要见 regression/evidence.json。归档的 shop.patch 仅去掉了空行的上下文空格，仍可反向应用到对应测试。原补丁可由该文件第 14 行恢复一个空格后逐字节比对。
