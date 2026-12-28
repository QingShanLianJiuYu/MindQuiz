# V4.15 · 保留和清除进度的边界

基线为 8e9de2c 指向的 012b97b。五项清单 466268f7…。[当时版本](../v414/profiles.json)。仅用虚构答卷、同源双页和受控本机端口。

## MQD-224

Chromium 在持有同一测试的独占锁时，普通清除被拒绝。另一页退出以及打开弹窗后跨到期点再确认，旧记录仍被移除。人为停在检查和删除之间时，第一页面先改答并收到保存成功，随后第二页删除了新稿。此例故意放大调度间隔，仅证明风险，不代表自然发生率。先保住可恢复的作答，再调整提示。

## MQD-225

另一地址的空列表无法证明旧稿已删除。在地址 A 主动保存两题进度及另一项摘要，停服后换端口 B。B 保存不同的记录再清除，回到 A 后两份原文不变。优先调整保存与清除的范围说明，保持浏览器隔离。

## 修正与首轮复核

- 读取只检查，不直接删除。介绍页和退出流程要求在同题写入锁内核对原文、删除并回读。占用或版本已变时保留原文，只有本页确认清掉自己的过期版本，才允许重新勾选保存。无 Web Locks 的旧环境仍只能在同步操作前后核对，无法提供相同的跨进程互斥保证。
- 独立复核又发现，旧的空介绍页点开始可能越过过期检查，最后一题过期且删除被拒时缺少重试和报告警告。两条浏览器检查先后等不到「已过期」和「未能清除」。补充重新核对、清理失败回执和仅本次答题退路。
- WebKit 26 在 466268f7 的退出与确认两项同样出现持锁删除。初次本机 WebKit 等待 5.5 秒超时，改用 30 秒等待复现。首轮五项修复清单 b54179b3…，Chromium 141 新增四项全部通过，持锁期间两页读到的原文不变，释放后更改第二题并重新打开，能恢复新选择及新的 24 小时期限。本机选择子集延长等待至 30 秒，仓库回归仍为 4 秒。存储与指南 43 项通过，完整回归另记。

## 两个地址的对照

在 012b97b 上用 Chromium 141 和 WebKit 26 各走完九步。A 保存灵魂动物两题进度和另一项摘要，换配置两者均不可见。停止 A，校验连接被拒，同一浏览器改用 B，另存后在 320 宽两倍字号下用键盘取消，再确认清除。停止 B，在隔离验证中重启 A 的原端口，两条原文仍相同。拒读、拒写均未伪报。到期前一毫秒能续答，到期后只有打开对应介绍页才清理该草稿，摘要保留。首次 WebKit 在 B 清理后等待超时，放宽本地操作等待后重跑全程。属于 Linux 上的浏览器验证，不能代签 Windows 实机。

原空态只介绍将显示什么，未说明换端口。回归先失败，再将保存、删除和确认的范围写清。无法读取或部分记录无法识别时，禁止显示空记录结论。存储与指南 44 项通过。五项清单 9c393d41…，十二项 a4a5c96e…，双址实屏复查另记。

## 固定入口

[原命令](https://github.com/QingShanLianJiuYu/MindQuiz/blob/8506eaad71d5acf3583b3df81e809bca5ea6d46f/docs/RC15.md)按[脚本提交和摘要](owner-guide.json)复建 c0a22d7。[六套清单](profiles.json)从独立干净目录生成，逐文件回验。与 012b97b 相比，五、六、十二项仅入口、存储、视图和历史模块变化，三份独立原创仅共用视图变化。启动脚本 5008639 固定到这组制品。两个指南检查已过，真实启停与托管另记。默认免费免登录，个人 Windows 和正式批准仍待本人。

1c2f230 的五项清单 b54179b3… 通过 Chromium 七个到期场景和 WebKit 十一个独立场景，包含持锁清理、拒绝读写删除、停用锁接口、另一页更新或清除。在删除动作前刻意停顿的旧版两内核都出现先报保存成功再丢稿。修正后删除期间持有同题锁，另一页不能误报保存成功。

[1c2f230 托管 Linux](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52267559056)六组通过。[对应日志核对](locks-ci.json)包括五项、十二项各两个内核各 32 场景，以及关系练习两内核各两项。c0a22d7 之后固定入口的 [Windows 52269991654](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52269991654)已按[实际返回结果](windows.json)核对八个范围、文件和清单。独立的同屏练习固定 be2e3ad。8506eaa 的 Linux 52270007248 在 product-release-browser.mjs 第 318 行未通过，提示「保存后」漏了成功条件。后续恢复「保存成功后」并保留浏览器和地址要求。不能用旧日志签收这个改动。

## 实际复查

- 同题锁的 WebKit [旧版](locks/before.png)和[修正后](locks/after.png)。受控时钟、原生锁、暂停删除与拒绝存储分开检查。[旧 Chromium](locks/chromium-before.jsonl)和[旧 WebKit](locks/wk-red.jsonl)保留失败。1c2f230 的[十一项 WebKit](locks/wk-after.jsonl)与[七项 Chromium](locks/edge-green.jsonl)通过。完整原时限见[托管记录](locks-ci.json)。
- 012b97b → c0a22d7 的同浏览器换址、关停、拒读写与原文比较见 [Chromium](ports/chromium.json) 和 [WebKit](ports/webkit.json)，两者均 9 步完成，改后各 18 张截图与 46 个文件核对通过。[旧空态](ports/chromium-before.png) · [新空态](ports/chromium-after.png) · [双倍字号确认](ports/webkit-confirm-320.png) · [按键清除回执](ports/webkit-cleared-320.png)。[40796d0 单独补验](ports/retest.jsonl)的制品为 9faea777…，不能用 c0a22d7 的实屏证明新文字。

将 QA_BROWSER_DIR 指向项目准备的 Playwright 目录。SRC 为干净的受测检出根，FIVE 为匹配制品，OUT 为专用空目录。锁实验对 1c2f230 运行。换址复验用 012b97b 与 c0a22d7 各自源码和制品，两轮保留不同输出。对两个内核分别执行。

```sh
node docs/evidence/v415/locks/check.mjs "$SRC" "$FIVE" webkit "$OUT/lock" busy-exit busy-open pause-remove without-expiry without-changed gated-intro denied-remove denied-read denied-save changed-open cleared-open
node docs/evidence/v415/ports/reopen.mjs "$SRC" "$FIVE" "$OUT/ports" chromium
```

## 原始指南在本机的启停

8506eaa 的首段 PowerShell 命令分别以 five 和 v32 在 Linux 临时目录运行。两次均复核脚本和产品版本、清单、浏览器实际读取的七份脚本或样式，端口返回 200。[Ctrl+C 后退出并确认端口关闭](owner-guide.json)。五项在 [Chromium](launch/five-chromium.jsonl) 和 [WebKit](launch/five-webkit.jsonl) 改答、恢复两题，检查狐狸、两张真实下载图和历史。[十二项 Chromium](launch/v32-chromium.jsonl) 复核目录和续答。另六个入口本版仅核对托管 Windows。触屏保存提示的修正另见 [40796d0](../v416/README.md)。
