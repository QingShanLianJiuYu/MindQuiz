# 生成结果期间退出

MQD-256。8bb886d 的 five 上勾选保存进度，完成灵魂动物十题。只把最终清理推迟到申请原生锁之前，分别 Esc、点关闭或浏览器后退，再放行并等实际锁回执。[改前](before.jsonl)三次原记录都消失，另两项对照通过。

在写入锁内检查仍是本次提交，退出后拒绝这次删除。不延长原期限，不补写，不改变主动清除、撤回保存或到期清理。仅保护尚未执行的清理，已经删除的进度不会重建。独立单测让最后一次答题写入与清理共享延迟批次，验证既不覆盖也不删除旧值，仍能单独清除。

Node 22 下运行 node --test tests/ci/product-storage.test.mjs（70 项通过）。分别构建 five 和 v32 后运行 node tests/ci/product-draft-conflicts-browser.mjs "$FIVE"，换用十二项目录，再各用 MQ_INTERNAL_WEBKIT=1 运行。f256 和 v256 记录本地抽取的三种退出及 removed-at-finish、pending-finish 两个对照。0 为 Chromium，1 为 WebKit。核对整条原记录、重新进入第十题、恢复全部选择计数、正常完成后清空。

## 接续

[分享预览](share-before.jsonl)用 8bb886d，从目录实答狐狸后主动附加结果。页内返回和 Esc 都能回到报告并聚焦原按钮。浏览器后退直接回目录，未保存的完整报告消失。优先修复该路径，保留隐私默认值和明确关闭能力。

## MQD-257 分享预览的返回层级

从目录或另一份报告打开测试时，在内存中记住上一页地址。预览邀请卡复用当前历史项，Esc 和页内返回直接关闭卡面。浏览器后退到已知上一页时，仅重开本次报告一次，再后退可离开。直达介绍时另加一个同地址空状态历史项。历史和地址里不放答案或结果。返回时保留计分明细，清空角色选择。刷新或前进只能看介绍。[连续返回与刷新复验](webkit/README.md)记录 Linux WebKit 26 的剩余风险。

[改后](share-after.jsonl)与改前用同一虚构答卷。node tests/ci/product-report-return-browser.mjs "$FIVE" 的 [Chromium 五项](report-five-chromium.jsonl)及 MQ_INTERNAL_WEBKIT=1 node tests/ci/product-report-return-browser.mjs "$V32" 的 [WebKit 十二项](report-v32-webkit.jsonl)均核对重新预览、历史状态、直接进入、刷新、前进、继续探索和退出。另核保存失败提示，恢复是异步导航，回归测试先等待提示可见，再核对数量。

## MQD-259 预览只打开邀请卡

在 375 × 812 用狐狸 3421422313 点击[预览邀请卡](taps/report.png)。鼠标双击或连续轻点，同一位置变成勾选框或标签。标签还会转发一次 detail 为 0 的点击。[改前](taps/disclosed.png)已加入角色。幸福来源 344134 把报告滚到实测下载位置后再连按，浏览器直接收到 PNG。六次 Chromium 对照也在[固定 8bb886d](taps/fixed435.jsonl)复现。只在隔离浏览器用虚构答卷，无外发。

taps 下 before 为 183e4c3，after 为修复工作树，0 是 Chromium，1 是 WebKit。hits 记录目标、点击次数、是否受信任、相对时间及坐标。两种输入各试标签、直接勾选和下载，共 12 组。WebKit 触摸的第二下可能仍为单击。复用原有同点判定，先在捕获阶段拦住第二次操作，焦点放回预览标题。[改后](taps/invitation.png)没有勾选或下载。

运行 node tests/ci/product-role-journey-browser.mjs "$FIVE" 并用 MQ_INTERNAL_WEBKIT=1 运行第二遍。回归还要确认两下真实命中目标、接着按回车无副作用、稍后在原位置主动选择生效，空格仍能撤回，下载恰好一次，存储为空。node --test --test-concurrency=1 tests/ci/candidate-build.test.mjs tests/ci/internal-candidate.test.mjs tests/ci/quiz-attempt-lifecycle.test.mjs tests/ci/product-storage.test.mjs 共 100 项通过。

## MQD-258 固定体验

产品 9132d66，脚本 f50e00d，首份指南 3fd2b61。Windows 运行 52568519518 的[八项回执](windows.json)与[清单](profiles.json)逐个核对。同屏练习独立取自 be2e3ad。用 node docs/evidence/v435/review/sample.mjs "$FIVE" 在新制品实答[五份答卷](sample.jsonl)。[同址进退](rollback/events.jsonl)顺序是 V4.35、V4.36、V4.35、V4.36，四次真实下载、两份摘要和两题续答通过。

## MQD-260 验源临时空间

Linux 空目录运行指南，首次未拿到地址，第二次在 tar 解包出现 Cannot mkdir 与 No space left on device。当时文件系统可用约 1.1 GB。复测先预留 2 GB。固定脚本仍使用原流程。当前研发把第二次展开的内容限定为构建器、模板、锁、样式、资源与 JS。原始检出、提交树校验和逐文件核对全部保留。缺少构建输入会直接失败。

在 9132d66 上用下列两条命令测得 338257920 与 3676160 字节。只计未压缩 tar，不代表总磁盘峰值。node --test tests/ci/candidate-provenance.test.mjs 通过 7 项，含干净与修改后检出、错误提交、指定来源、缺失、替换和重排清单。

```sh
git archive --format=tar 9132d66 | wc -c
git archive --format=tar 9132d66 -- assets css js scripts/build-candidate.mjs scripts/candidate-build | wc -c
```

从首份指南 3fd2b61 在 Linux PowerShell 7.4.19 真正执行三个入口。[计划](launch/plan.json)固定命令、探针和清单。[回执](owner-guide.json)核验本次进程、HTTP 200、Ctrl+C、退出码、端口关闭和清理。使用虚构答卷，见 [five](launch/five/tour-chromium.jsonl)、[v32](launch/v32/tour-chromium.jsonl) 和[工作台](launch/workbench/workbench-v5-chromium.jsonl)。首次无地址、第二次空间不足，保留失败说明。回收本轮干净临时检出后执行三条命令通过。
