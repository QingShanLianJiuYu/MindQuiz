# 移动答题与大字体验

本页保留历史检查点。[当前验收与待处理项](../final/README.md)。

[Windows 体验](../../../RC15.md) · [受测清单](profiles.json) · [构建、实答与退出码](regression/results.json) · [脚本核对](windows.json) · [实屏记录](tour/tour.jsonl)

| 核验对象 | 固定提交 | 证据 |
| --- | --- | --- |
| 产品与工作台 | `0a2c54196ccb82f0324b7c2de95a69e9cec1c3c5` | [Linux 首轮 5 项通过、1 项失败](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/49001794862) · [Windows](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/49001797688) |
| 六个入口脚本 | `291f29b6df840db409566b9db160a7aecc558180` | [Windows](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/49001941384) · [本机 PowerShell](local.json) |

本轮从 `66b44b4` 开工。依次核对[角色解释、历史、工作台与小店](../README.md)、[短屏及前进保护](../mobile/README.md)和本页。此前的角色试稿、旧清单、原始失败及 CI 仍对应各自的提交。以本页的脚本运行修订版。与 `805130e` 比对，五套制品除了各自清单，均只变动 css/product-candidate.css 与 js/quizModal.js。原题、评分、报告和单项准入未变。

## 直接复现

- 产品提交在仓库外单独检出，按[进程命令](regression/results.json)安装锁定依赖，构建五、六、十二项和两个单项，再独立验证。`unchanged-story` 与 `7a73c04` 对照两份草稿原件。Node 22.23.5，Playwright 1.56.1，Chromium 141 与 Linux WebKit 26。独立测试目录由 QA_BROWSER_DIR 指定。56 个进程全部退出 0，核心 235 项，另跑带旧制品的 25 项有交集。
- 重跑移动交互可用 `node tests/ci/product-short-screen-browser.mjs ../a` 和 `node tests/ci/product-short-screen-browser.mjs --candidate ../shop`，再设置 `MQ_INTERNAL_WEBKIT=1` 重跑。首轮用新版校验器加载旧 D 被清单拒绝，随后使用旧源码的服务与同一新测试脚本。两引擎和两种制品在[旧版回退及字号检查](before/)各有四条退出 1。新构建均通过，含四个尺寸正常前进、两种尺寸逐题回退、保留选项、空存储、改答、24 与 32 像素根字号以及最终结果。
- MQD-148 的[反向触摸复核](back/README.md)在两种向量上分别比较 180 组，修复前出现 17 次改写、46 次退两题和 2 次进度选项变化。修订后都为零。另验[开与关的刷新恢复](back/storage/)。只在换题后对短时间内原位重复触摸阻止默认动作，保护原来的保存意愿。正常点击和键盘继续选择。模拟触摸次数无法推断真实用户发生率。
- MQD-149 的[独立大字复核](large/findings.md)将固定 16px 调整为 1rem。四视口 32 条全程含 272 道题，200% 根字号时选项均为 32px。包括 Chromium 原生标准字号对照。临时目录 recovery 与 fixed 用上述两个源文件试作，A 与独立小店摘要逐一等于本次精确构建。扩展实验保留摘要、代表性脚本及部分日志，原目录名来自当时的隔离工作区。
- [实屏脚本](tour/tour.mjs)以包含 source、a、shop、c 的父目录和一个新输出目录为参数。首次在工作台加载完成前送入文件，问题页不可见而超时。等待路由、文件输入与版本加载完毕后，打开小店原件、题目与权重、预览均通过。狐狸角色卡下载为 1,069,958 字节，未主动保存时两套答卷的本地与会话存储为空。仅在环回地址实跑，无公网预览。
- 脚本实际回读 SHA-256 为 `aed9947265f2a5684c3a15f450a15494d77c068d7f3b846f18625762500a4a78`。Windows 第一个作业的旧脚本仍固定上一次产品源，六入口的正确对照是独立脚本提交的最后六条。相同版本下，Linux 另以 `pwsh -File tests/ci/rebuild-candidate.ps1 -Scope five` 和 `python3 docs/evidence/v34/verified/ctrl-c.py five` 对六范围逐个检查。均实测正常退出和停止监听，未收到负责人实机反馈。

## 继续处理的事项

[MQD-151](rotation/findings.md) 在放大字号、外接键盘和旋转屏幕同时出现时，已聚焦的选项可能滚出视野。切换方向后应先确认焦点可见。[MQD-150](long-report/README.md) 三个并列结局都可跳转，但二倍字号下，读完整篇报告再去分享或重测需要较长的滚动。该专项的严格可见性检查有失败，另列观察和复测，不纳入已通过门禁。真实设备、Safari、完整读屏、受试者观察、负责人实际接收及正式签收仍按原边界执行。

## 托管差异

[首次托管记录](hosting/first.log)的 Chromium 小店 320 宽回退场景在按钮可见性检查退出 1，未输出元素坐标。不能断言托管机的唯一原因。本地对同制品做了[分数像素对照](hosting/fraction.jsonl)。320×540、16.01px 根字号时，按需滚入后底边仍在 540.078125，三点都能命中，却未达到完整可见。居中后底边 496.078125。保留完整几何、命中和按键断言，只在滚动后仍有越界时再对齐。记录初始和再次测量值，原始失败不作改写。
