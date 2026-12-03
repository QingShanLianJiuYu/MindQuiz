# RC17 第一阶段的实际体验基线

`c60f849a982e06f91a2735e6f08f7fa65fd116b3` 从远端干净研发线导出并重建 V3。Node 22 从有锁定依赖的源码生成 79 文件，与上轮末次 V3 的摘要一致。五项、七项和扩展九项同时用于对照。 [来源](source-commit.txt) · [制品摘要](manifest.sha256)

320×600 Chromium 触控原生操作逐一完成全部十项。包含七个题卡报告、三项认知练习，实际保存、重开和清除本机摘要，三次实际 PNG 下载，覆盖单项和并列。主题定位、回原卡、前进后退和相关推荐另由 Chromium 与 Linux WebKit 运行。 [十条实测](trips.jsonl) · [Chromium](directory-chromium.log) · [WebKit](directory-webkit.log)

故事封面收到真实 HTTP 503 时，原尺寸占位保留，内容可打开。模块 503 的逻辑直接进入给出首屏重试，恢复后同路径的模块返回 200。未知详情返回 404。故意连续点击验证还复现跨题自动作答，原进程退出 1。 [故障及初次退出](resources.jsonl)

四个原范围的同一点分别产生两次真实触控。在 320×600 的 Chromium 和 Linux WebKit 中，第一下进入第二题，第二下变成第二题的选项。已答数从 1 变成 2。WebKit 的兼容 click 两次都报告 detail 1。复验断言以第二题的焦点和实际答案状态为准。 [Chromium](../weighted-touch/touch-trace-chromium.jsonl) · [Linux WebKit](../weighted-touch/touch-trace-webkit.jsonl)
