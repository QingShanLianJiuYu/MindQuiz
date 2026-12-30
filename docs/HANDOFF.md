# MindQuiz 研发恢复

## 当前持续执行授权

本次在 `codex/mindquiz-development` 从 9f20476 开始。每阶段完成后自动评审，局部阻塞切换独立工作，空队列结合实际影响、证据、依赖和成本主动选题，登记后立即实施。只在既有授权范围推进，不合并、不部署、不外传。后续会话须结合当时有效授权核对。

**当前断点**　codex/mindquiz-development。V4.44 产品 85d3dc2，脚本 431cb32，指南 f6c261a。MQD-264 至 274 已验。先核实 git status -sb、远端与工作树，再运行 node scripts/check-handoff.mjs HEAD、node docs/evidence/v444/assert.mjs 和 node --test tests/ci/candidate-guide.test.mjs tests/ci/handoff.test.mjs。52723013930 六组、52723742941 Windows 八项、52724304186 完整历史检查通过。外部待办见 MQD-012 至 019、116、119。优先收集真实 Safari 回退与读屏、本人 Windows、可信连点间隔或页面缓存命中证据。

**V4.25 实测**　查看[进度和连点](evidence/v425/README.md)，先查分支、工作树和在途运行。执行 `node --test tests/ci/product-storage.test.mjs tests/ci/quiz-attempt-lifecycle.test.mjs` 和 `node docs/evidence/v425/lookup/assert.mjs`。核对 MQD-240 与 241 两内核和清单再固定新版。旧版原目录仍可能同点误清。

**V4.24 对照**　codex/mindquiz-development。先核对工作树、远端和在途托管。执行 `node --test tests/ci/product-expansion.test.mjs tests/ci/product-storage.test.mjs tests/ci/candidate-guide.test.mjs`。研发为[团队记录 v3](evidence/v424/README.md)，工作台两内核各 24 条升级已过。固定[指南](RC15.md) 1a08dd8、脚本 151a670、产品 6bdeba8。[六组与 Windows 八入口已过](evidence/v423/README.md)，MQD-236 原命令三次启动及停止均通过。团队产品 cac48f4 的[质量检查](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52293541870)六组均过。

**V4.20 对照**　[当时的 RC15](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c898c36ef9230367ee1cefc0523dcfdb1e9a2895/docs/RC15.md) 固定产品 87d6267，脚本 a935c98，指南 c898c36。查看[三次启动记录、托管八入口和回退](evidence/v420/README.md)。87d6267 的 Linux 十二项改写检查超时，按释放时机分开处理，查看后续实跑。

**V4.18 对照**　产品 c4137a1、脚本 62154d5、指南 8a2cad5。[验证记录](evidence/v418/README.md)。

**V4.16 对照**　产品 40796d0，脚本 09050c5，指南 7c0f694。[验证记录](evidence/v416/README.md)包括工作台首次下载要求用户名和关闭交互后的复测。

**V4.15 对照**　产品 c0a22d7，脚本 5008639。[跨页保护和地址范围](evidence/v415/README.md)已在两内核核对。8506eaa 的触屏返回检查失败，40796d0 已补回保存成功条件。

**V4.14 对照**　codex/mindquiz-development。受测产品 012b97b，固定脚本 df7f69b。[V4.14](evidence/v414/README.md)复核幸福来源并列、历史兼容和过期后主动保留进度。干净重建六套，五项与十二项同受测目录逐字节一致。检查本地未推送、未提交及远端差异后，下一条命令 `node --test tests/ci/candidate-guide.test.mjs`。MQD-223 已验证八个入口的实际下载、停止及历史恢复。Linux 51906876935 和新指南的 Windows 作业分开核对。

**上次固定体验**　[V4.13](evidence/v413/README.md) 产品 1b5d9db、脚本 d1b2892、指南 1c22032。托管 Linux 51903792792 六组及 Windows 51904031465 通过。MQD-116、真机和正式批准仍独立。仅有 main 的检出可先查[研发分支交接](https://github.com/QingShanLianJiuYu/MindQuiz/blob/codex/mindquiz-development/docs/HANDOFF.md)。

## 当前体验与研发恢复

[有效状态与版本](PROJECT_STATE.md) · [Windows 体验](RC15.md) · [实屏与核验](evidence/v420/README.md) · [任务](TASK_QUEUE.json) · [风险](ISSUES.md) · [命令](QA.md)

从仓库根目录开始，先读 [AGENTS](../AGENTS.md)。比对本地、远端及其他工作树，保护脏文件和未推送提交。研发使用 `codex/mindquiz-development`，目标仓库为 QingShanLianJiuYu/MindQuiz。

```sh
git status --short --branch
git rev-parse HEAD
git worktree list
git ls-remote origin refs/heads/codex/mindquiz-development refs/heads/main
```

如果 `git worktree list` 已列出研发分支，进入其目录重新检查，不另建同名分支。若初始检出只含 main 或 work，确认 origin 指向上述仓库后，先在原目录显式取得研发历史并比较差异。每个新目录均须未占用。

```sh
git fetch --no-tags origin refs/heads/codex/mindquiz-development
git show FETCH_HEAD:AGENTS.md
git show FETCH_HEAD:docs/HANDOFF.md
git rev-list --left-right --count HEAD...FETCH_HEAD
git branch --list codex/mindquiz-development
```

下列两种情况选其一。执行前确认 FETCH_HEAD 仍与刚查到的研发远端一致。若本地已有研发分支，先与远端比较，不强制切换、覆盖或重置。

**只读核对**　有并行或分叉时保留原进度，隔离检查。

```sh
git worktree add --detach ../mq-inspect FETCH_HEAD
cd ../mq-inspect
```

**新建研发工作树**　仅在本地没有该分支、基线无分叉且已确认需要开发时，从上述原目录执行。单分支克隆以后仍要显式 fetch 研发分支。

```sh
git worktree add --no-track -b codex/mindquiz-development ../mq-development FETCH_HEAD
cd ../mq-development
```

**下一个动作**　在已确认的研发检出使用 Node.js 22，运行下列命令。第一条核对当前指南、固定脚本、默认范围与清单。第二条输出工作区预览地址，使用该行完整的环回网址，按 Ctrl+C 停止。它读取本地源码和开发样式，不能用于候选签收。无需根目录 npm 安装。

```sh
node --test tests/ci/candidate-guide.test.mjs
node scripts/serve-product-candidate.mjs
```

**独立外部验收 MQD-116**　在负责人 Windows 或 VS Code 终端按 [RC15 首段](RC15.md) 原样运行，先选 five。用虚构答卷，答两题保存，退出并从同一地址恢复。按 3421422313 看到狐狸，核对 5 笔分数、默认邀请与主动具名卡，保存摘要，在同一端口重开历史并停止服务。按 [RC10](RC10-EXTERNAL-ACCEPTANCE.md) 核对清单、设备、启动与停止、首个卡点。没有本人结果时保持 BLOCKED。禁止代签，外部 ZIP 接收单独记。已有结果先核版本与范围，若出现失败仅复现该步骤。

**题库与独立内容**　按 [RC15](RC15.md) 选 `workbench`，从检查器进入「打开草稿工作台」。为来源测试取新 ID，选择「复制来源」或「空白新建」。编辑题目、权重与报告，校验存版、预览、分别导出所需 JSON。在空白页重新导入并「恢复为新版本」，再核对[答卷与计分](evidence/v45/production/README.md)。新稿需人工核对内容、版权、版本与准入登记。只体验既有 [D 单项](RC26-CANDIDATE-SCOPES.md)时单独选择 `rain-radio`、`night-shop` 或 `resume-task`。`v32` 打开十二项，`pair-turn` 为单独的同屏练习。

开发者复建固定五项时，从上面的研发检出用干净目录，要求 Git 可访问固定提交、Node.js 22 与 npm。浅克隆缺提交时先按指定完整提交获取历史。最后一条启动后按 Ctrl+C，再用 `cd -` 回到原研发检出。固定源码树只用于构建，其自带指南仍对应此前的体验版本。请在原研发检出查看现行 RC15、QA 和任务。更多双引擎命令见 [QA](QA.md)。

```sh
git worktree add --detach ../mq-verified 012b97b07158eb99a56d45ab928537862ee97f46
cd ../mq-verified
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-candidate.mjs ../mq-five
node scripts/serve-candidate-artifact.mjs ../mq-five
```

MQD-179、180 已有跨页回归，保留无 Web Locks 的限制。后续按 [发行条件](RC21-RELEASE-DECISIONS.md) 独立核实真机、内容及授权。未授权合并 main、强推、部署、外传制品、真实数据采集、支付或权益变更。不得清除其他工作或大规模重写。本次已授权持续执行，按页首约定评审和接续。

---

**以下为历史交接**。仅用于追溯旧命令与资产，启动和继续工作请从上方开始。

## 早期体验 · fa321db

[先看实屏](../README.md)。Windows 见 [RC15](RC15.md)。需要复现产品时检出 `fa321db633f268429f3724c748eed70d2c4785c0`，沿用本页 V3.4 小店、V3.3 十二项目录及检查器命令。启动脚本单独取 `9d3696e8a93eddee452d56487f9818238e387994`。研发前比对 `git status -sb`、`git rev-parse HEAD` 和 `git ls-remote origin refs/heads/codex/mindquiz-development`。优先 [MQD-155](evidence/v34/conflict/before/)。在独立测试目录中用旧 A 复现，再用匹配源和制品复测。后面的文档提交仅用于取证。

## V3.4 体验和恢复

Windows 按[六入口说明](RC15.md)操作。开发恢复先核对 `git status -sb`、`git rev-parse HEAD` 和 [任务队列](TASK_QUEUE.json)，保留未提交工作。产品检查点为 `7a73c0435a38b11b6406dd7f3d819c1f4c286366`，在独立检出下运行下列命令。可将文件名换成 `resume-task.json` 体验前一份 D。

```sh
npm ci --prefix scripts/candidate-build --no-audit --no-fund
out=$(mktemp -d)
node scripts/build-workbench-candidate.mjs scripts/content-workbench/examples/night-shop.json "$out/shop"
node scripts/build-workbench-candidate.mjs --verify "$out/shop"
node scripts/build-workbench-candidate.mjs --serve "$out/shop"
```

打开终端显示的环回地址，每步成功再继续。选 4、2、3、1、3、2、1，查看补星修伞铺。工作台继续用下方内部十二项及检查器命令。历史灵魂动物试稿须从「迁移旧版角色草稿」确认另存。普通导入保留严格版本检查。逐版导出和核对。先复验 [MQD-146](evidence/v34/short/findings.md) 与 [MQD-147](evidence/v34/short/baseline-risk-0.log)。以下 V3.3 说明仅适用于其标明的提交。

## V3.3 体验和恢复

当前功能源为 `beeb059dc7858e6e59323870e0602913703f7e42`。证据归档另有后续提交。先在 `codex/mindquiz-development` 核对 `git status --short --branch` 和远端 SHA，保留既有工作。需要准确重建时使用新目录的独立检出。以下命令在该提交的项目根目录、Node.js 22 和 Bash 下执行。Windows 使用者体验固定五项可直接看 [PowerShell 复建](RC15.md)。那份脚本锁定旧源码，仅复建原有范围。

### 直接体验新测试

```sh
npm ci --prefix scripts/candidate-build --no-audit --no-fund
out=$(mktemp -d)
node scripts/build-workbench-candidate.mjs scripts/content-workbench/examples/resume-task.json "$out/d"
node scripts/build-workbench-candidate.mjs --verify "$out/d"
node scripts/build-workbench-candidate.mjs --serve "$out/d"
```

每步成功再继续。在本机浏览器打开终端打印的完整环回地址。六题依次选择第 1、3、2、1、3、2 项，结果为「找回上一步」。重做时六题全选第一项，得到三项并列。关闭标签页并在原终端按 Ctrl+C。目录要放在仓库外，校验和服务会重新对照源码、登记与审读记录。没有允许外传的安装包或公网入口。

### 体验工作台

沿用上面的终端和输出目录。若单独开始，先执行上面安装依赖和新建目录的两行。

```sh
node scripts/build-internal-candidate.mjs --internal-v32 "$out/v32"
node scripts/build-internal-candidate.mjs --verify-internal-v32 "$out/v32"
node scripts/serve-content-inspector.mjs v32 "$out/v32"
```

1. 打开终端打印的地址，选「打开草稿工作台」。选沟通风格后点「修订原测试」。改第一题 A 的「先听清彼此需求」辅分，由 1 调至 2。校验、预览，前五题选 A、第六题选 B，原先三项并列变为倾听方向 8 分独占。用「恢复为新版本」恢复最初快照，重新答题可见原结论。要看新题库，导入 `scripts/content-workbench/examples/resume-task.json`。另可在新标签导入[动物报告 v2 试稿](evidence/v33/report-trial/spirit-animal-v2.json)，选择 CDBADBBCAC，查看狐狸为什么能只靠辅分排第一。
2. 空白新建或复制时填入新 ID。编辑中可「暂回编辑」保留进行中的旧预览，另开新预览需要放弃旧答卷。完成稿选「导出 JSON」，确认磁盘收到后点「已核对下载的文件」。未完成稿用「另存未完成稿」，保留 `.progress.json` 后缀，补齐后才可运行。保留所需的各版本文件，关页后同时选择同一测试的 1–12 个完整版本，或单独选择一份进度文件。
3. 结束前先保留需要的文件，再关页并按 Ctrl+C。工作台不会自动保存答卷、草稿或云端副本。需要清理时核对本次 `out` 的实际目录和自行下载的草稿，分别在本机清理。环回服务只在本机可信会话使用。

Windows 上也可在已核对的准确源码目录用 PowerShell 7 运行上述 Node 命令。把建立目录的一行替换为 `$out = node -p "require('fs').realpathSync.native(require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'mindquiz-')))"`。工作台与 D 的浏览器验收在 Linux 执行，Windows 托管验收范围见 [QA](QA.md)。

[范围及回退](RC26-CANDIDATE-SCOPES.md) · [正在处理的任务](TASK_QUEUE.json) · [精确复验](V3.3.review.json) · [原生返回与刷新](evidence/v33/navigation/README.md) · [首发审批](RC21-RELEASE-DECISIONS.md)

### 研发恢复点

从 [MQD-135 的复建命令](evidence/v33/combined/README.md) 恢复，先核对最新分支、[任务状态](TASK_QUEUE.json)及受测 SHA。在同一浏览器上下文的两个页面扩展[已有清除场景](evidence/v33/report-concurrency/two-tabs.mjs)，另行验证第二页替换同项和两页同时首次保存。保留各自报告提示和最终历史字段。普通五项仍按同一测试仅留最新一次主动保存摘要，当前发行源尚无替换确认。

## V3.2 历史交接

在 `codex/mindquiz-development` 检查工作区。开工源码 `d5b7f69`，精确功能源 `c43418cad4ea7b05b8f0207129012478ddbf9097`。要继续体验，用 Node.js 22、已锁定的构建依赖和新输出目录。A 用 `build-candidate.mjs`，B 用 `--internal-six`，C 用 `--internal-v32`。五项、七项、九项、V3、V3.1 保留各自的独立合同。 [范围与启动](RC26-CANDIDATE-SCOPES.md) · [本机 ZIP](RC15.md)

V3.2 ZIP 在云端受控目录 `/workspace/work/mq-v32/release/private-delivery/`，已实跑真实 Chrome 下载、解包、环回启动及样本内容。本机工具通过 `node scripts/serve-content-inspector.mjs v32 <制品> --compare v31 <旧制品>` 单独打开。Windows 真实托管与负责人设备分别签收。外部 Drive 上传经自动审批拒绝，安全交接以复建命令或单独授权为准。 [准确摘要](evidence/v32/final/delivery.json) · [下载范围](evidence/v32/final/private-delivery-status.json)

继续 MQD-119。V3.1 和 V3.2 的 320px 原生 Back→Forward→Back 复现第二次回退没有正确恢复原卡焦点，首次回退和随后新答卷已通过。隔离试作已修正原卡恢复，Linux WebKit 26 的续答后刷新故障已在不含产品脚本的最小环回夹具复现。继续独立正式审查及真实设备。MQD-017、MQD-018、MQD-019 按对应外部条件开展，无控制台同步。 [缺陷原件](evidence/v32/layout/rapid-native-focus/) · [队列](TASK_QUEUE.json) · [外部验收](RC10-EXTERNAL-ACCEPTANCE.md)

## V3.1 历史恢复入口

统一研发线仍为 `codex/mindquiz-development`。开工 `c60f849`，末次功能源 `fb396c2d4b7bcafbe05ce4e63d31afe762bcce2f`，同源托管运行 `47019061882`。使用 `--internal-v31` 恢复 12 项目录，使用 `--internal-v3` 恢复十项，历史精确文件从各自已验证的 Git 提交重建。五项技术候选继续独立。 [启动和回退](RC04.md) · [本机 ZIP](RC15.md) · [验收条件](RC10-EXTERNAL-ACCEPTANCE.md)

当前云环境只有 SSH 门户，负责人直下载未验证，ZIP 留在本机权限受控目录。实体 Windows 双击、真实设备 Safari 及读屏继续单列验收。MQD-018 真人观察和 MQD-019 控制台映射各按原条件。行业或测评解释、素材权利、支付及数据策略正式决定按 P0 清单签收。 [正式签收清单](RC21-RELEASE-DECISIONS.md) · [任务状态](TASK_QUEUE.json)

精确回归 44 个本机进程和六个托管作业均已通过。MQD-099 至 MQD-108 全部验证。恢复后先核实 MQD-017 的现场条件，设备与用户研究分开执行。Windows 负责人从已验证的 ZIP 解压与启动说明恢复。 [实际命令](evidence/v31/final/processes.json) · [托管结果](evidence/v31/final/hosted.json) · [本机交付](RC15.md#v31-与-windows-启动)

## V3.0 恢复记录

统一研发线为 `codex/mindquiz-development`，开工提交 `0f4f258`，末次功能受测提交 `3c4ff0f76b47a219784c4a9740080a2425819e53`。按队列 MQD-090 至 MQD-098、QA 及评审恢复。V3 体验包用获准的本机交付方式，五项、七项及九项回退各有独立命令。真实设备、参与者观察、控制台映射、正式发行及五项 P0 风险按各自条件验收。 [打包和启动](RC15.md) · [四种候选与回退](RC04.md) · [任务队列](TASK_QUEUE.json) · [精确托管运行](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/46906412580) · [外部验收](RC10-EXTERNAL-ACCEPTANCE.md)

V3 本轮新增九项均验证，末次本机 25 个进程及托管六个作业完成。报告返回修订前 `ee0a3f2` 的较宽本机回归和首次失败另存。当前队列没有可启动条目，恢复时先按 MQD-017 核实真实手机、Safari 及读屏能力，有获准真人条件时按 MQD-018 跑同任务目录对照。 [精确回归](QA.md#v30--rc11rc16-精确验证) · [首份本机收据](evidence/v30/first-exact/processes.json) · [末次本机收据](evidence/v30/final/processes.json)

## V2.9 恢复记录

开工 `36333e4`，精确功能源 `1d4fb34` 的本机和托管六项均通过。优先按任务队列的 MQD-081 至 MQD-089 和质量记录恢复。五项与七项继续沿原有构建入口。扩展构建要显式选 `--internal-extension`，启动器打印本机地址。当前环境只提供 SSH 门户，体验路径以本地复建为准。真实手机、真实 Safari、完整辅助技术和真人观察按独立清单，其他可独立任务照常推进。 [产品入口与回退](RC04.md) · [本轮评审](V2.9.review.json) · [真实设备及发行签收](RC10-EXTERNAL-ACCEPTANCE.md)

使用 `codex/mindquiz-development`。V2.4 的本地和远端起点是 `890faad7e58ef9b71d2dbbabdc354e7349e5f53b`。恢复时检查 Git 分支、工作区和 `RUNNING` 条目，按项目状态和 QA 记录选择最后实际受测版本。 [状态](PROJECT_STATE.md) · [队列](TASK_QUEUE.json) · [回归记录](QA.md)

V2.8 从 `bfd75ff` 开工。`4430645` 是本轮最终功能受测提交，包含目录语义修订。该源码的托管运行 `46877543760` 六项均通过。`ceffbde` 的历史站标超时和 `1b9c86a` 的测试复验另存。五项可本地复建体验压缩包，七项和两个单项原创练习使用各自的环回入口。外部验收先推进 MQD-017 实体手机、真实 Safari 和完整辅助技术。人生电影及决策同文对照等待获准的真实任务观察。 [五项及 Nginx](RC03.md) · [七项](RC04.md) · [原创练习](RC05.md) · [本机退出](evidence/v28/final/processes.json) · [托管退出](evidence/v28/final/hosted-monitor.json)

RC01 使用 `node scripts/build-candidate.mjs <新目录>` 和 `node scripts/serve-candidate-artifact.mjs <制品>`。`6ca3d1f` 的远端干净克隆、真实独立浏览器、隔离隐私和模拟恢复已验。旧站步骤的本地外层退出 0。GitHub 托管运行 `46795549979` 的独立制品和旧站步骤成功，组合任务在末尾账号回归触及时限。`3d63be9` 拆开旧站及守卫账号作业。`457c075`、`adfe548` 的分组各六项托管成功。 [RC01 命令](RC01.md) · [评审回填记录](RC01.review.json) · [旧站退出证据](evidence/rc01/legacy-workflow/verified.json)

RC02 末次本机和托管已验证功能提交为 `0b520de`。独立 Chromium 26 条、真实 WebKit 503 触控重试、隐私和静态恢复均已复验。托管 46800086384 的六项全部通过，监控退出 0。旧组合取消与三轮分拆通过分别存档。随后按五项 P0 和队列准备正式范围及真实终端证据。 [结构化评审](RC02.review.json) · [实际命令](evidence/rc02/delivery-0b520de/processes.json)

## 已验证的历史检查点

- `MQD-002` 复跑接管基线已通过。`MQD-006` 的 `a0f7579` 逻辑新增和全部继承回归已通过。两次早期脚本失败和初版故障提示首屏缺陷均保留。 [原始运行](evidence/p03-r03/README.md) · [最终回归](evidence/p03-r03/final-regression.json)
- 接管时工作区干净。各功能提交和测试退出均应记录精确版本。未完成的文件以 `git status --short` 为准。
- 上轮 320×600 大五研究触控重复点按已修复。保留同位置复验，不重做已经证实的修复。 [原失败和终版日志](evidence/p03-r02/README.md#50-题实跑与截图)
- `MQD-007` 和 `MQD-011` 两项发布准备的隔离演练已通过。MQ-001 至 MQ-005 的正式发行为另一项验收，全部继续开放。 [状态与证据](QA.md#v2-接管与发布准备)
- `MQD-008`、`MQD-009`、`MQD-023` 分别通过记忆、职业、同设备双人及继承全量。最新完整受测为 `e30423e`。 [记忆](evidence/p03-r04/final-regression.json) · [职业](evidence/p03-r05/final-regression.json) · [双人](evidence/p03-r06/final-regression.json)
- `MQD-021` 的 `5562516` 已完成 18 个冻结进程。使用 `--decision-checklist` 和 `/candidate/research/decision-checklist/`，真实用户比较另行执行。`MQD-025` 的人生电影和旧压力图卡取证已保存，`MQD-026` 的单字校对及全部 16,384 个结果已通过。 [全量](evidence/p03-r07/checklist/final-regression.json) · [存量取证](evidence/p03-r07/legacy-followup/README.md)
- P03-R08 的 `c5fdc5a` 已通过 20 项。`fc8a0c7` 的 21 项也已完成。另有 WebKit 代表性流程 16 条及焦点六条。 [R08 全量](evidence/p03-r08/final/final-regression.json) · [焦点全量](evidence/mq-v2/research-focus/final/final-regression.json) · [WebKit](evidence/mq-v2/compatibility/webkit/README.md)
- `b6bb64e` 的双人 WebKit 修订、共用模态抽取和 21 个继承进程均通过，38 份产品 PNG 字节一致。33 文件制品真实复用抽出的模态模块，已完成独立 HTTP、五项实跑和时序。下一步在隔离快照检查共享尝试生命周期的最小提取。 [完整回归](evidence/mq-v2/modal-slice/final/final-regression.json) · [制品复用](evidence/mq-v2/candidate-closure-modal/README.md)
- `6ecf3bd` 报告定向通过，完整 20/21 的唯一失败为此前旧目录焦点。`cce38ef` 两处去掉百分比和全原分，两精确归档五条通过。 [原退出](evidence/p03-r07/full-report/inherited-initial/exits.jsonl) · [报告原分](evidence/p03-r07/raw-points/README.md)
- `fbb5324` 的 21 个进程退出 0，223 单元及 13 可靠性通过。WebKit 的两处旧目录焦点亦通过。旧 30 项 1,943,817 组合逐组验证分数和旧结果。 [精确全量](evidence/mq-v2/attempt-slice/final/final-regression.json) · [焦点](evidence/mq-v2/catalog-focus/README.md) · [全组合](evidence/p03-r07/exhaustive-compatibility/README.md)
- `fbb5324` 的 34 文件独立制品已通过 70 HTTP、10 个精品流程和 2 条独立时序。默认旧版 19 文件另验。后续只在隔离条件验证共享候选路由，保持当前本地产品门控和发行审核。 [制品](evidence/mq-v2/candidate-closure-attempt/README.md)
- `0ee77fa` 的 22 个进程全部退出 0。35 文件独立制品和 19 文件旧版分别验证，实跑短屏 503 恢复和四种未初始化会话事件。 [账户](evidence/mq-v2/auth-isolation/README.md) · [路由](evidence/mq-v2/candidate-route/README.md) · [精确全量](evidence/mq-v2/candidate-route/final/final-regression.json)
- 历史提交 `1b55a5d` 完成当时的全量验收。22 个进程、精确四条历史和一条研究边界已通过。独立制品更新为 36 文件。 [本机历史](evidence/mq-v2/candidate-history/README.md) · [精确全量](evidence/mq-v2/candidate-history/final/final-regression.json)
- `a1cfb5e` 的 Chromium 与 Linux WebKit 独立 16 条及精确 22 个继承进程通过。包括 64 条精品和原 38 份 PNG。 [分享夹具](evidence/mq-v2/share-visit/README.md) · [精确全量](evidence/mq-v2/share-visit/final/final-regression.json)
- `7858a43` 管理端只变更汇总标签。`e8964f7` 提高新增说明对比，精确文件两种窄屏、服务器上海日和合成台账复验通过。后续运营指标缺少漏斗分母，保持待研究。 [运营指标复验](evidence/mq-v2/ops-metrics/README.md)
- `194bb26` 已合入候选首屏恢复及永久断言。Chromium 及独立 WebKit 通过。旧静态站、真实 Safari 和设备验收继续单独对照。 [首屏证据](evidence/mq-v2/initial-bootstrap/README.md)
- `400a979` 组合 22 个进程已通过，包含管理端对比、移动键盘导航和退出。真实 SQLite 和当前浏览器退出已定向通过。 [管理端](evidence/mq-v2/admin-navigation/README.md) · [精确回归](evidence/mq-v2/initial-bootstrap/final/final-regression.json)
- `72cb74f` 强制颜色、即时焦点和精确全量 22 个进程均通过。`c3bb1db` 共用报告呈现及并列跳转，精确 22 个进程、独立 WebKit 和 38 文件制品均通过。原生独立入口仍有 25 个命名函数和三个事件块的投影，后续按测得边界审设计。 [管理端回归](evidence/mq-v2/admin-navigation/final/final-regression.json) · [报告精确全量](evidence/mq-v2/candidate-report/final/final-regression.json) · [队列](TASK_QUEUE.json)
- 用报告证据目录的 `reproduce.sh` 从 Git 重建 38 文件候选。旧阶段的恢复脚本与自己的固定输入绑定。新脚本两次实际通过。 [恢复步骤](evidence/mq-v2/candidate-report/README.md#从干净克隆复建)
- `1991daf` 改工作流旧站浏览器的暂存范围，保留原三项命令。`c3bb1db` 业务源码的 21 文件实跑记录 30 游客、13 可靠性和管理端通过。原终端无法读取外层退出码，完整日志留存。 [CI 制品与命令](evidence/mq-v2/ci-public-stage/README.md)

`c3bb1db` 与 `1991daf` 是 P05 的历史受测提交。V2.8 以 `bfd75ffe9ea3a7a33f6268c51607c1f4ba8b47a2` 开工，开工时最近一次完整功能受测提交为 `0b520de`。恢复时检查发布范围、实际设备、真实参与者与原生入口是否有新增条件，避免用同一夹具重做已有验证。正式签收与后台工作状态以实际工具和仓库记录为准。 [项目状态](PROJECT_STATE.md) · [议题](ISSUES.md)
- P03-R07 独立决策对照已固定为同文和同字段，键盘、触控、无脚本实际复验通过。该原型供之后受批的真实观察使用。 [同文对照](evidence/p03-r07/checklist/equivalent-control/README.md)

```sh
git switch codex/mindquiz-development
git status --short --branch
node scripts/serve-product-candidate.mjs 5508 --research
node scripts/serve-product-candidate.mjs 5510 --memory
node --experimental-default-type=module tests/ci/product-scale-browser.mjs
```

浏览器使用现行 Playwright 配置，依赖位置可用 `QA_BROWSER_DIR`。环境、Git 访问和预览问题使用云环境运行规范。新增界面可按前端设计与设计检查规范复核，仍以项目质量门和清晰的源证据为准。 [工程协作规范](../AGENTS.md) · [现行质量门](../.github/workflows/quality.yml)
