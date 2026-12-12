# 长报告与转屏的中间验证

本目录保留 `11831ea` 及其脚本 `57dd5a4` 的结果。[Linux 与 Windows](hosted.json) · [本机 56 个进程](regression/results.json) · [Windows 前台复建](windows.json) · [Linux 前台复建与停止](local.json) · [后续验收](../final/README.md)。

- MQD-150 的[三轮比较](trial/README.md)从 `0a2c541` 隔离试作。只做跳转时，连续操作会误触目标。旧版曾出现 4 次误保存、6 次误开预览和 6 次误重测。第三轮补上防误触，再进入受测源码。试作脚本、补丁和摘要位于 trial。C 最初用位置选项，乱序后只算出一个结局。改按稳定 ID 实答，见 [原顺序脚本](observations/by-order.mjs) 和[复核](observations/by-id-webkit.jsonl)。
- MQD-151 的[隔离验证](trial/evidence.json)及[问题初测](../verified/rotation/findings.md)。源与制品不配对时 effects 和 workbench 加载被拒绝，改用该次源的服务器，四次都退出 0，记录见 [observations](observations/)。补充转屏抽样 16 组中，WebKit 320 宽的 A 有两组在 100 毫秒时还未到位，550 毫秒时 16 组焦点都完整可见。保留退出 1 的记录。
- MQD-152 的[首轮失败](../verified/hosting/first.log)来自短屏小店回退。文泉驿正黑下实测 320×568，按钮底部 568.0625 或 568.28125，向视口内滚动后重新测得 524.0625 或 524.28125。[原始位置](observations/0-product-short-screen-browser-shop.log)。
- MQD-153 的 [Linux 作业](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/49003260629/job/150724770148)在 Chromium 转为竖屏时[等候 6 秒超时](hosted-failure.log)。本机单独加载 Debian fonts-wqy-zenhei 0.9.45-8，指定 [FONTCONFIG_FILE](observations/linux.conf)，复现 375×667 变成 392×698，导航右沿 392.171875。见[修改前](observations/wqy.log)和[换行后](observations/wqy-after.log)。只保存配置和观测，不附字体文件。托管机字体来源未独立核实。
- 六个前台入口的清单一致。Linux 的 six 在主动 Ctrl+C 后 pwsh 返回 1，端口已关。保留原退出码。后续用新脚本重新核验了六个入口。
