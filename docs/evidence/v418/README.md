# V4.18 · 从想要的体验出发

MQD-229。个人报告中，行动与实际依据不一致最容易让读者觉得答什么都一样。优先处理幸福来源，同分但加分选项不同，另有一类答卷未选相处经历却被邀请「再试一次」。沟通风格也有跨情境迁移的例子，先保留为对照。未发现计分故障，正式权重和题目维持原样。

独立复评对照了 16 份虚构答卷和幸福来源 4,096 种合法组合。理论组合仅检查规则。Chromium 在 1cb78ab8… 的五项版实际作答。

- [143112](143112-freedom.png) 的探索主分来自前三题，都指向试新。[214223](214223-freedom.png) 的探索主分来自后三题，指向参与决定。四向分数均为连接 7、推进 3、探索 9、安静 5，两屏却给出相同的散步情境和行动。
- [134121](134121-relational.png) 的连接分都来自愿望与打动自己的话，标题说「想象」，行动却用了「再试一次」。344134 另查回忆只给辅分的并列情形。

先用 `node docs/evidence/v418/pairs.mjs "$FIVE" "$OUT" chromium` 核对报告。下一步分别检查纯试新、纯自主、混合和仅愿望，保留过去版本及历史摘要。

## 复核与改动

[七份实答](before.jsonl)在 dbfa15e 的五项 1cb78ab8… 上首先因情境完全相同失败。用主分来源区分[试新](novelty.png)、[自主](agency.png)与[两者兼有](added-primary.png)。H-02-A 的探索辅分不作为试新的线索。[只表达愿望](wish.png)时从想象的片段出发，不预设见过面。旧版通用小行动仍由旧版本读取。

首稿 8ab045d6… 两内核各完成七例。[时间方向相反](heading-initial.png)的标题在 4,096 份理论答卷中出现 1,243 个最高方向。f97d2c0e… 已校正标题，在 Chromium 与 WebKit 核对了 143112 和并列 344134 的按需复制、邀请卡和重开记录。其中仍有 370 份兼有两个主题的选择只在折叠区看得出第二类。6a67a564… 增加对应的题号、原选项和主分，两条既有证据与完整分数均保留。[三轮全量核对](verify/README.md)中最终 370 个引用逐项匹配，其他 4,966 个最高方向没有新增引用。理论组合不能说明实际人群比例。

[首稿工作台 Chromium](initial-migration.json)完成 18 条迁移，含 v4 真正导出的完整稿和进度稿。当前源码内容、存储和指南 75 项通过。复制只在建议与摘要所用通用行动不同的方向提供，未扩展历史格式。

[Chromium 九份报告](chromium.jsonl)在 6a67a564… 实答。113211 引用的第 4 题选项自带英文双引号，补充依据中会套一层中文引号，原题文字未变。

复制历史与分享的首轮浏览器检查分别见 [Chromium](initial-copy-chromium.jsonl) 与 [WebKit](initial-copy-webkit.jsonl)。两份 JSONL 记录对应 f97d2c0e…，没有用这两份记录签收后加的补充依据。

c4137a1 对应五项清单 6a67a564… 的 [WebKit 九份实答](webkit.jsonl)与 Chromium 提取的各项分数、依据、时间提示、补充主分、示例与行动逐项一致。独立的[托管运行](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52277045480)须按实际步骤核对。

## MQD-230 · 下载与版本核对

在 c4137a1 的干净检出中复建并校验[六组制品](profiles.json)。五项与十二项同浏览器受测目录逐文件一致，工作台入口响应 030e2035…，独立同屏练习保留 be2e3ad。固定版本的复建记录与正式发行独立。

[旧版工作台原命令](../v416/README.md)在下载源码时出现用户名提示。把关闭终端询问和 Git Credential Manager 交互的设置限定在 fetch 子进程。第一种实现临时改写父进程并还原，但 PowerShell 7.4 赋回原本存在的空字符串会移除该变量。改用 ProcessStartInfo 单独传参，保留外层环境、原目录、已配置的访问方式、提交核对与构建锁。

Linux PowerShell 7.4.19 的[离线对照](fetch/before.jsonl)使用本地测试替身，未访问账户或联网。旧脚本命中模拟交互。新脚本[六组](fetch/after.jsonl)覆盖原本空值、未设置和自定义设置、下载失败立即停止、FETCH_HEAD 不符、独立练习 HEAD 不符及构建锁不符。返回码 91 和 47 由替身给出。离线检查不证明实际网络成功，也未限制正常下载时间。复验时从仓库根执行以下命令，OLD 指向 09050c5 中的原脚本。

```sh
python3 -I docs/evidence/v418/fetch/offline.py "$OLD" --baseline
python3 -I docs/evidence/v418/fetch/offline.py scripts/candidate-delivery/Rebuild-MindQuiz.ps1
```

[固定脚本与摘要](owner-guide.json)由 [RC15](../../RC15.md) 引用。脚本 62154d5，产品 c4137a1。指南与任务版本检查 2 项通过。托管和原命令实测分开登记。

### 固定命令与托管检查

[指南 8a2cad5](https://github.com/QingShanLianJiuYu/MindQuiz/blob/8a2cad5689c2f5808a902b6376192c42a611cbf3/docs/RC15.md) 的 [Windows](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52278082709/job/161671233196) 使用 PowerShell 7.6.11。核对 8 个入口的实际回执，包括 46 文件的默认 five 和 92 文件的 v32。工作台单独启动，复用十二项清单。同屏练习固定在 be2e3ad，独立 15 文件。入口均返回 200，外部 Host 为 403，POST 为 405。此项仅验证自动化复建和本地访问边界。

产品 c4137a1 的 [Linux](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52277045480/job/161667756842) 6 组通过。从独立候选作业提取[草稿检查](hosted.json)和[报告与工作台回执](views.json)。核对五项与十二项的实际摘要。两内核各跑两种制品，每组 32 个草稿场景、关系练习禁存、狐狸与三向并列复制，以及 143112 和 344134 的分享隔离与摘要建议。Linux WebKit 的对照文本和报告都未收到原生复制事件，只验证手动选区与模拟剪贴板。两内核各有 18 份迁移回执，含幸福来源 v4 的完整稿和进度稿，文件摘要跨内核一致。

[旧版失败](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52274892199)保留。新源码的桌面、平板与窄屏版本说明在独立制品及受控入口都验证了正反方向与首尾循环。见[修复过程](../v417/README.md)。

[干净检出与回退](rollback/README.md)检查 8a2cad5 的指南与历史固定物，另跑 V4.16、V4.18、V4.16、V4.18 的同源切换。[回退时](rollback/416-v5-history.png)只读新版摘要信息，[恢复后](rollback/418-v5-history.png)能再查看 v5 两条行动。三次两题进度续答均保持原选项。

[Windows 八入口回执](windows.json)与[原始命令](owner-guide.json)分开留存。Linux PowerShell 7.4.19 在带中文和空格的隔离目录分别下载、核对脚本、检出、构建和前台启动 five、v32、workbench。三次真实 Ctrl+C 后退出码 0，端口关闭，临时构建目录已清理。没有替代本人 Windows 实机或正式签收。

- 默认五项 [Chromium](launch/five-chromium.jsonl)、[WebKit](launch/five-webkit.jsonl) 分别核对页面实际收到的静态资源，修改选项、保留两题再恢复，实答狐狸纯辅 7 分并查看历史。两个内核各核对邀请卡和主动加入角色后的 PNG 文件摘要。
- [十二项](launch/v32-chromium.jsonl)在 Chromium 复核隔离目录、实际资源和两题续答。[工作台](launch/workbench.jsonl)实测入口、脚本、无效权重拒绝和修改、导出、重导、恢复。其余入口的本轮 Windows 检查未替代真机和人工交互验收。
