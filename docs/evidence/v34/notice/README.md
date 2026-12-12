# MindQuiz 心测 · 续答和交付核验

[从实屏开始](../../../../README.md) · [在本机试用](../../../RC15.md) · [版本与变动范围](profiles.json) · [本机命令及退出码](regression/results.json) · [历史交付](../cards/README.md)

| 对象 | 验证的提交 | 范围 |
| --- | --- | --- |
| 主产品和工作台 | `23aa99dcb348e64523440fabc9286c30109ad2bc` | A 五项、B 六项、C 十二项和 D 两个单项及工作台 |
| 双人同屏 | `be2e3ad0f3bf5b5bc866e0a87c3197d854cfc75b` | 独立练习，15 个响应，[交接、读屏语义与清除](../pair/README.md) |
| 本机复建 | `5cf612f7fff04dd7445cfdb91f09675ca68506ae` | [Windows 七个入口](windows.json)、[本机与实际停止](local.json)、[远端脚本摘要](remotesha.log) |

[产品 Linux 六个作业](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/49009469095)、[产品 Windows](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/49009470011)及[固定脚本 Windows](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/49009530671)均通过。具体来源与作业状态见[原始记录](hosted.json)。产品运行中的脚本仍固定到上一版。七入口核对使用上表脚本提交。

五项清单 SHA-256 为 `ef3b265e5e3368ea8c898b615fe513993d27067004f538f92d70f4b33cb4da5b`。比对 `1969c7f`，A、B、C 改动集中在生成入口和视图。两份独立 D 仅共享视图内提示及操作区的排列变化。题库、评分、解释版本和存储结构均未改变。ZIP 摘要须按实际生成文件单独计算。

## MQD-162 · 保存的是哪一次作答

一人用两个标签页答同一项测试，先看见「回到第 2 题」，再从另一个页面推进到第 3 题。之前点击继续会直接进入第 3 题。现在继续与清除都以用户看到的那份进度为准。当题号、选择或记录发生变化，旧页先刷新介绍。确认后再继续。此时仍可以选择退出。

<img src="expiry/chromium-changed.png" width="210" alt="大字模式下先提示进度改变并列出新题号"> <img src="expiry/webkit-expired.png" width="210" alt="停在介绍页时过期的进度已经清除"> <img src="readback/chromium-after.png" width="210" alt="常规大字续答和清除动作">

- [前测](before/)在两个引擎分别出现八项失败，涉及退出、报告保存范围及两种旧续答。新增检查把存储视为只读。首次修补复验中 Chromium 有一次在实际清除完成前就读存储，见 [green-0](before/green-0.log)。记录初始脚本，改为等页面明确显示「已清除本机草稿」后再核对删除，保留原断言。最终 A、C × 两引擎 × 11 种交错操作，[44 项均通过](regression/)。
- [三组额外验证](expiry/)覆盖停在介绍页时到期、另一页改题号以及只换答案不改题号。过期时显示原因并清除；后两组 320 × 568、200% 根字号时先看到变更与新位置，需要向下滚动到按钮。未发生冲突的[常规续答](readback/)在相同大小下可以看全两个按钮。
- [跨日时钟对照](audit/README.md)中，前一晚 23:55 答完，第二天 08:12 才点保存。历史时间对应后者。沿用原有字段 `completedAt` 和日期值，界面改称「保存时间」。摘要只含测试及最高项名称与标识、保存时间和版本。续答进度单独持有逐题选择，退出可能丢失本页尚未保存的选择。清除摘要不会一并删除另一页的进度。
- [近同时保存](simultaneous/)每引擎八组，本次两页都报成功的组数为零。[旧版与修补过程](../conflict/reproduction/checks.md)保留此前真实失败。Web Locks 不可用时仅能比较记录，两页同时写入不具备严格保证。旧版页面仍有旧行为。
- [同源双向切换](versions/)在 `beeb059dc` 与当前 A 之间保留主动保存的六题回看与七题续答。进入报告后清除当前草稿。两引擎用固定时钟分别核对到期前 1 毫秒及到期时刻。未持续等待 24 小时。

## 如何复核

检出对应产品 SHA，在一个空的测试目录内设源码目录为 `source`，平级放 `a`、`b`、`c`、`d`、`shop`、`v31`。Node 22.23.5、Playwright 1.56.1，设置 QA_BROWSER_DIR 指向已安装 Playwright 的独立目录。证据代码在后续文档提交，请从文档目录取用。

1. 从 source 执行 [results.json](regression/results.json) 中的命令。先做 install、guard、各档构建与校验、v31 登记、内容不变检查，再做单测和浏览器回归，最后核对工作台导出的结果重建和工作区。unchanged-story 使用另存的 `7a73c0435` 原稿。60 个进程均为 0，核心 243 项。`MQ_CANDIDATE_PHASE=5 node --experimental-default-type=module tests/ci/product-browser.mjs` 另有 [64 条检查](guarded.log)。
2. `node tests/ci/product-draft-conflicts-browser.mjs ../a`，另测 ../c，切换 `MQ_INTERNAL_WEBKIT=1`。额外场景运行 `node expiry.mjs <构建目录> chromium <图片目录>` 及 webkit。常规续答用[复核工具](../score/readback/after/)的 readback.sh。近同时保存复用[原始脚本](../conflict/reproduction/simultaneous/)。双向切换在 versions 目录运行 `bash run.sh <旧构建目录> <新构建目录> ./`，复跑请用副本。
3. 用[独立审计脚本](../score/audit/)执行 `bash exact.sh <c1fabe2 构建目录> <当前构建目录> <新输出目录>`。[结果](scores/)依次为旧反例 1、当前 0、单题替换 0。173,232 组分项不符的交叉输入全部拒绝。另两项穷举 8,192 份正常报告一致，147,456 组改一题的错配全部拒绝。两组有交叉，不能相加作为独立样本。
4. 检出脚本提交，按[复建与中断步骤](../turn/README.md)测试七个入口。`python3 <本页目录>/ctrl-c.py five` 在 Linux 伪终端实际中断并探测监听端口。Windows 前台核对与此独立。按[中文版命令块](owner-guide.py)提取参数，回读 GitHub 固定版本，故意修改的副本拒绝执行，原版用 -CheckOnly 成功，见[结果](owner-guide.json)。
5. 将脚本生成的本机五项包对照同次生成的摘要，另行解压。本次使用[这份摘要](source.digest)，`node withdraw.mjs <解压目录> chromium` 及 webkit。两次撤回未触发旧下载，普通邀请与角色卡的实际 PNG 解码后和各自预览一致，见 [Chromium](actual-chromium.jsonl) 和 [WebKit](actual-webkit.jsonl)。预览重开默认不带角色，退出后两处存储为空。已交给浏览器的文件仍由用户管理。

## 选择和边界

复用清除操作已有的原记录核对。同一题也可能换选项，单比题号不充分。未另建同步服务或存储区，代价是冲突时需再点一次。回退使用 `1969c7f` 与 `360e974` 的配套脚本和[旧清单](../cards/profiles.json)，会恢复旧时间说明和未经核对就跳到新进度的行为。请不要混用新旧页面。

本轮合成操作可核验功能、隐私边界和制品范围。真实用户是否觉得解释可信、愿不愿找朋友玩、会不会再次打开仍未测。下一步按[真实设备与自愿观察](../../../RC10-EXTERNAL-ACCEPTANCE.md)分别验收。没有接收人记录、公开部署、正式版权或隐私批准。
