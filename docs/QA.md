# MindQuiz 自动化测试与回归证据

## V4.43 短屏输入

[旋屏对照](evidence/v443/README.md) 包括两版间首次修复仍有小数像素越界的样本。回看、打分、保存与两种制品的触摸旅程均按完整短屏脚本核对。

## V4.42 退出确认与交付

运行 node docs/evidence/v442/assert.mjs 复查[存档](evidence/v442/README.md)。本地 five、v32 在 Chromium 与 WebKit 各通过 47 项，核对整条草稿及跨页删除。五项续答到分享下载再后退另做 Chromium 竖屏与旋屏检查。

## V4.41 横屏与草稿

运行 `node docs/evidence/v441/assert.mjs` 核对修前和修后八组记录，以及三入口、八入口和同址回退。MQD-269 的退出确认另查 [双核记录](evidence/v442/held.json)。

## V4.40 目录保护与横屏返回

[固定体验](RC15.md) 使用 dddcbfd、脚本 40ecc47、指南 71482c3。[复验记录](evidence/v440/README.md) 区分三入口实启、同址回退与 Windows 八入口。MQD-268 跟进横屏退出时进度和历史入口虽获焦却不在视口的问题。

## V4.39 连续输入与交付

运行 `node docs/evidence/v439/assert-input.mjs` 和 `node docs/evidence/v439/assert.mjs` 核对档案。最终版 v32 WebKit 首次 6 像素项间隔 492 ms，保留退出 1，完整补测约 181 ms 通过。两份回执均可查。Windows 52711091104 与本人签收分开。

## 窄窗口连续输入

[MQD-264、265](evidence/v439/README.md) 分开核对正常连点和两次抬起都早于第一次点击的情形。已复现误选、误加入角色及本地误下载。V4.38 固定体验请单击。旧触屏续答失败没有完整时间证据，保持未归因。

## V4.38 工程复核

node --test tests/ci/candidate-guide.test.mjs 通过 2/2。node docs/evidence/v438/assert.mjs 通过。两轮质量检查与八入口回执的范围和历史失败见[记录](evidence/v438/README.md)。

## 固定命令与空间

[V4.36](evidence/v436/launch/plan.json) 在 Linux PowerShell 实启三个入口，五项、十二项、工作台均已核端口、停止和清理。[V4.37](evidence/v437/README.md) 仅改变验源和交付，比较六套清单、实际 ZIP 中 190 个文件及工作台响应。Windows 运行 [52570129081](evidence/v437/windows.json) 已核八入口。本人签收另计。

## 分享预览的真实连点

[MQD-259](evidence/v436/README.md) 测了两个内核、鼠标和触摸、标签和勾选框与下载。检查实际下载事件、焦点、回车及再次主动操作。

## 退出、后退与固定交付

[V4.36](evidence/v436/README.md) 测试锁申请前中断、四套制品与浏览器组合及分享前进刷新。[V4.35](evidence/v435/README.md) 另有固定脚本、同址进退、实答和 Windows 记录。

## 可复制建议的定位与误操作

[MQD-254](evidence/v435/README.md) 先实答 6 份并复现原型 5 种误触，再测 36 组布局和 10 组原位连按。两套内核都实测摘要和邀请卡。WebKit 触摸两次都可能显示为单击。

## 跨页松键和重新查找

[MQD-253](evidence/v434/README.md) 110 项、两内核大字历史、一次及两次更新实答。区分初稿修饰键、二稿重建后额外 5 次读取与最终复验。[MQD-254 改前](evidence/v435/README.md)用固定答卷交叉检查按钮。

## 跨版本核验与 V4.33

[V4.27 回退和再升 V4.31](evidence/v431/rollback/README.md) 41 条记录，四次实际下载。V4.32 托管六项通过。[V4.33 直达和封面错误回退](evidence/v433/README.md)检查首帧、响应字节、滚动、焦点和 503。首次 WebKit 画面曾出现下层目录，已复验。

## 固定版三入口实启

[五项、十二项与工作台](evidence/v431/README.md)均在独立临时目录按固定命令重建并实际操作，Ctrl+C 后检查进程、监听和临时目录。[增补实屏与实际下载](evidence/v431/launch/probes/README.md)。Linux PowerShell 7，托管 Windows 记录另见同页。

## V4.32 研发与 V4.31 固定版

[V4.32 本地](evidence/v432/README.md) 44 项、4096 种理论答卷、60 次旧版渲染与两内核实答。三份独立测试制品不变。[V4.31 托管](evidence/v431/README.md)六项及 Windows 八入口通过。本地十二项 WebKit 两次各过五组的结果单列。

## V4.31 固定前检查

两条指南断言已通过。[清单](evidence/v431/profiles.json)固定到 7f9d26f，工作台核对编辑器 947047a9。独立制品 [52315134266](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52315134266) 增加了十二项的完整摘要冲突。WebKit 两次本地记录均有超时，见[运行记录](evidence/v431/README.md)。

## V4.28 至 V4.31

[角色卡下载](evidence/v428/preview.json)、[进度冲突](evidence/v429/hosted.json)、[工作台复建隔离](evidence/v430/compare.json)和[长按对照](evidence/v431/README.md)分别注明制品版本。五项即使无并列也应能收起。

## V4.30

[原版失败、原点连击和独立文件回读](evidence/v430/README.md)。两内核进度场景及 31 项通过。另附 [V4.29 桌面 WebKit 补测](evidence/v429/late/README.md)。

## V4.29

[等待与实际恢复](evidence/v429/README.md)及[另一页删除、替换与反序对照](evidence/v429/late/README.md)。十文件 190 项通过。WebKit 首屏等待超时和窄屏结果分开记录。运行 `node docs/evidence/v429/assert.mjs`。

## 固定前核对

[V4.27](evidence/v427/README.md) 0fcd48d 质量六组、同址回退及六套干净复建通过。与 d2dd111 分开核验。

## V4.28

[分享预览与实际下载](evidence/v428/README.md)覆盖单角色、三方并列、失败重试、撤回及离开。保留首次 WebKit 入口超时及原限时复验。

## V4.26 与 V4.27

[沟通报告](evidence/v426/README.md)十文件 182 项、两内核及 4096 份逐字段复核通过。[摘要清除](evidence/v427/README.md)四例误删，单独验证确认按钮。

## V4.25 · 查找和误清

[查找两份与大字复验](evidence/v425/README.md)。分别核对空白、两项实答、可续答列表、进入介绍和双页变动。另测滚动后卡片与清除按钮重合时的连续点按。

## V4.24 · 团队记录

[六份实答、独立题位和窄屏](evidence/v424/README.md)核对同分异源、并列和第三条依据。旧题版不变。cac48f4 六组均过，见[工作台实测及四份报告记录](evidence/v424/views.json)。[6bdeba8](evidence/v423/README.md) 集成六组与 Windows 八入口通过。

## V4.23 · 取消保存

[最后一次选择](evidence/v423/intent/README.md)核对锁内拒绝、延迟回执和无锁返回值。[清除回执](evidence/v423/README.md)核对立即改选、拒绝删除和锁占用。保留[旧版历史断言失败](evidence/v422/README.md)与 [969d6a4 六组通过](evidence/v421/README.md)的独立记录。

## V4.22 · 社交恢复

[实答与独立枚举](evidence/v422/README.md)核对独处、陪伴、开放参与和两段的实际场合。五项和十二项均检查双倍字号、三向并列、选择和复制，历史按 v1 和 v2 分开核对。

## V4.21 · Escape 返回

[同场景键盘实答](evidence/v421/README.md)核查主动切换场景和重复按键。运行 `node tests/ci/product-report-return-browser.mjs "$ARTIFACT"`，五项及十二项分别覆盖 Chromium 和 MQ_INTERNAL_WEBKIT=1 的 WebKit。

## V4.20 · 重试与清理

[命令与证据](evidence/v420/README.md)含锁忙与真实冲突对照、三组改前改后、删除与交卷顺序和十二项 WebKit 本地超时。

## V4.19 · 选项、练习与旧稿

[沟通复核](evidence/v419/README.md)在五项 4cef9194… 完成 Chromium、WebKit 大字实答与 4096 份枚举。`node --test tests/ci/product-content.test.mjs tests/ci/product-storage.test.mjs tests/ci/internal-candidate.test.mjs tests/ci/candidate-guide.test.mjs tests/ci/workbench-contract.test.mjs` 98 项通过。十二项 e4719d00… 已单独构建并校验。

[固定脚本和下载对照](evidence/v418/README.md)包含 Linux PowerShell 7.4.19 的六组离线验证。另核对 62154d5 原命令的真实网络结果。

## V4.17 与 V4.18 · 并列和行动

[复制与选区](evidence/v417/README.md)在 dbfa15e 实测，两内核的原生 copy 事件支持不同。旧版版本焦点的托管失败与本地复现均保留。对[反思报告](evidence/v418/README.md)先比较三轮全量数据，再按校验说明实答九例。内容、存储和指南共 75 项通过。工作台迁移与本人签收分开。

## V4.16 · 从答卷到固定入口

在 40796d0 干净检出运行 `npm ci --prefix scripts/candidate-build`，以 [RC15](RC15.md) 核对[清单](evidence/v416/profiles.json)和[脚本摘要](evidence/v416/owner-guide.json)。六套制品都已复建并回验，五项、十二项逐文件匹配对照目录。[选项覆盖](evidence/v416/README.md)与[托管 Linux](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52271121170)分开查。指南改变后运行 `node --test tests/ci/product-storage.test.mjs tests/ci/internal-candidate.test.mjs tests/ci/candidate-guide.test.mjs`。须另核 Windows 日志内的实际来源与清单，不能只看检出版本。

## V4.15 · 同一份草稿的竞争

MQD-224 在下方 V4.14 命令基础上增加四个场景，每个引擎每份制品共 32 个。使用同源双页和原生锁，检查两端原文、另一页释放后更换选项并续答、最后一题删除被拒和旧介绍页重新开始。版本、失败边界及独立实测见[记录](evidence/v415/README.md)。

## V4.14 · 过期边界和另页改答

在下方同样准备的制品和测试环境运行。每份制品每个引擎有 28 个草稿场景。受控时间和键盘、触控另见[独立复验](evidence/v414/expiry/REPLAY.md)。

```sh
node --test tests/ci/product-storage.test.mjs tests/ci/internal-candidate.test.mjs tests/ci/candidate-guide.test.mjs
for i in 0 1; do
  for p in five v32; do
    MQ_INTERNAL_WEBKIT=$i node tests/ci/product-draft-conflicts-browser.mjs "$OUT/$p"
  done
  MQ_INTERNAL_WEBKIT=$i node --test tests/ci/product-relationship-browser.mjs
done
```

## V4.14 · 解释与旧版切换

[比较和实测](evidence/v414/README.md)。在 1b5d9db 和待测源码各按下文安装锁定依赖、分别构建 five，在新版另建 v32。OLD_SRC、OLD_FIVE 和 OUT 为对应检出和外部制品绝对路径。每次测试使用新目录。

```sh
node --test tests/ci/product-*.test.mjs tests/ci/workbench-*.test.mjs tests/ci/candidate-guide.test.mjs
node docs/evidence/v414/compare.mjs "$OLD_FIVE" "$OUT/five"
for engine in chromium webkit; do
  node docs/evidence/v414/transition.mjs "$OLD_SRC" "$OLD_FIVE" "$PWD" "$OUT/five" "$OUT/switch" "$engine"
done
for i in 0 1; do
  MQ_INTERNAL_WEBKIT=$i node tests/ci/workbench-source-browser.mjs "$OUT/v32"
done
```

## V4.13 · 独立作答与工作台

[独立检查](evidence/v413/README.md)。先按下文准备 Playwright、构建依赖和 five、v32 制品。使用独立空目录，以下命令在对应受测源码根目录执行。e49c9ff 的首次核验不含后来增加的长按用例。

```sh
for id in rain-radio resume-task night-shop; do
  node scripts/build-workbench-candidate.mjs "scripts/content-workbench/examples/$id.json" "$OUT/$id"
  node scripts/build-workbench-candidate.mjs --verify "$OUT/$id"
done
mkdir -p "$OUT/after"
for engine in chromium webkit; do
  node docs/evidence/v413/navigation.mjs "$OUT" "$OUT/after" "$engine" after
  node docs/evidence/v413/repeat/repeat.mjs "$OUT/v32" "$OUT/after" "$engine"
done
for i in 0 1; do
  MQ_INTERNAL_WEBKIT=$i node tests/ci/workbench-cases-browser.mjs "$OUT/v32"
  MQ_INTERNAL_WEBKIT=$i node tests/ci/workbench-editor-browser.mjs "$OUT/v32"
  MQ_INTERNAL_WEBKIT=$i node tests/ci/workbench-runtime-browser.mjs "$OUT/v32"
  MQ_INTERNAL_WEBKIT=$i node tests/ci/product-short-screen-browser.mjs --candidate "$OUT/night-shop"
done
```

## V4.12 · 焦点、分享和清除

按下文准备 Playwright 和构建目录。受测版本与实际结果见 [V4.12](evidence/v412/README.md)。2b7d26b 的历史，259b0fe 的分享与 1601f9b 的草稿均须使用对应提交重建。每次运行使用空的输出目录。

```sh
for i in 0 1; do
  for p in five v32; do
    MQ_INTERNAL_WEBKIT=$i node tests/ci/product-history-practice-browser.mjs "$OUT/$p"
    MQ_INTERNAL_WEBKIT=$i node tests/ci/product-draft-conflicts-browser.mjs "$OUT/$p"
  done
  MQ_INTERNAL_WEBKIT=$i node tests/ci/product-role-journey-browser.mjs "$OUT/five"
done
node --test tests/ci/product-storage.test.mjs tests/ci/quiz-attempt-lifecycle.test.mjs tests/ci/workbench-*.test.mjs tests/ci/candidate-guide.test.mjs
```

## V4.11 · 中断与返回

按下文 V4.7 的准备步骤安装依赖，使用相应受测提交和新目录重建。工作台最初复验在 9ff8351，五项与十二项在 179dba2，命令均从对应根目录运行。[详细回执与独立复查](evidence/v411/README.md)。

```sh
node scripts/build-workbench-candidate.mjs scripts/content-workbench/examples/night-shop.json "$OUT/night-shop"
node --test tests/ci/workbench-*.test.mjs tests/ci/product-relationship.test.mjs tests/ci/product-twilight-story.test.mjs tests/ci/candidate-guide.test.mjs
node tests/ci/product-release-browser.mjs "$OUT/five"
for w in 0 1; do
  MQ_INTERNAL_WEBKIT=$w node tests/ci/product-relationship-browser.mjs
  MQ_INTERNAL_WEBKIT=$w node tests/ci/product-twilight-story-browser.mjs
  MQ_INTERNAL_WEBKIT=$w node tests/ci/product-short-screen-browser.mjs "$OUT/five"
  MQ_INTERNAL_WEBKIT=$w node tests/ci/product-short-screen-browser.mjs --candidate "$OUT/night-shop"
  MQ_INTERNAL_WEBKIT=$w node tests/ci/workbench-progress-browser.mjs "$OUT/v32"
  for p in five v32; do
    MQ_INTERNAL_WEBKIT=$w node tests/ci/product-draft-conflicts-browser.mjs "$OUT/$p"
    MQ_INTERNAL_WEBKIT=$w node tests/ci/product-candidate-touch-browser.mjs "$OUT/$p" "$p"
  done
done
```

## V4.10 · 解释和同源核对

[题库、工作台和复验命令](evidence/v410/README.md) · [历史面板与原位核对](evidence/v49/README.md)。以 e5d580d 根目录作为受测源码，在 Bash 下设置 OUT、QA_BROWSER_DIR，先按下文安装构建依赖并生成五项与十二项。用 `node docs/evidence/v49/history/retry-history-complete.mjs "$PWD" "$OUT/five" chromium "$OUT/history"` 重放，再将 chromium 换成 webkit。用指南检出检查固定下载。

## V4.9 · 断点和重试

[实测和限制](evidence/v49/README.md)。按下文准备两套制品，OUT 为隔离目录，使用相应检出的脚本和静态资源。e69ed02 四次进程均返回 0。独立驱动 idle-draft 以 green 核对新版，旧版用 red 保存复现。85f155c 中没有该驱动，应先在研发检出记录当前脚本的绝对路径，再从旧版检出用该路径运行。读取历史失败的复现见同页 MQD-202。

```sh
node --test tests/ci/candidate-build.test.mjs tests/ci/candidate-artifact-http.test.mjs
for p in five v32
do
  node tests/ci/product-draft-conflicts-browser.mjs "$OUT/$p"
  MQ_INTERNAL_WEBKIT=1 node tests/ci/product-draft-conflicts-browser.mjs "$OUT/$p"
done
node docs/evidence/v49/drafts/idle-draft.mjs "$OUT/five" "$OUT/images" chromium green
node docs/evidence/v49/drafts/idle-draft.mjs "$OUT/five" "$OUT/images" webkit green
```

## V4.7 交付与 V4.8 集成

[固定脚本和真实响应](evidence/v47/README.md) · [反向导航、刷新与历史](evidence/v48/README.md)。从干净检出运行下列命令。OUT 为新建外部目录，QA_BROWSER_DIR 为已安装 Playwright 1.56.1、Chromium、WebKit 的独立依赖目录。每条命令均应正常退出，失败单列。另跑 [D 单项检查](evidence/v48/reload/README.md)。

```sh
node --test tests/ci/candidate-guide.test.mjs
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-candidate.mjs "$OUT/five"
node scripts/build-internal-candidate.mjs --internal-v32 "$OUT/v32"
for profile in five v32; do
  for w in 0 1; do
    MQ_INTERNAL_WEBKIT=$w node tests/ci/product-report-return-browser.mjs "$OUT/$profile"
    MQ_INTERNAL_WEBKIT=$w node tests/ci/product-summary-conflicts-browser.mjs "$OUT/$profile"
  done
done
```

## V4.4 至 V4.6 · 2026-12-26

[报告、分享与快捷键](evidence/v44/README.md) · [逐题复算](evidence/v45/content/README.md) · [工作台重放](evidence/v45/production/README.md) · [固定交付、停止和回滚](evidence/v46/README.md)。全文区分早期失败、受测源码、集成复验与外部验收。工作区不能覆盖历史制品的验证结论。

## V4.4 改前实跑

9f20476，Node 22、Playwright 1.56.1，指南 2/2，工作区开发预览 Chromium 390×844。运行 `node docs/evidence/v44/compare.mjs "$url" "$output"`，url 是 `node scripts/serve-product-candidate.mjs` 输出的完整网址。实测[狐狸](evidence/v44/before/fox.png) → [默认邀请](evidence/v44/before/fox-share.png)、[五向并列](evidence/v44/before/team.png)与[幸福来源](evidence/v44/before/happy.png)，[量测](evidence/v44/before/screens.jsonl)。

## V4.2 收尾与 V4.3 · 2026-12-26

[受测版本与入口](PROJECT_STATE.md) · [原图、计分核查和实跑回执](evidence/v43/README.md) · [工作流逐项结果](evidence/v43/hosted.json)

本轮在 Linux 用 Node.js 22.24.0、npm 11.19.1、PowerShell 7.4.19、Playwright 1.56.1（Chromium 141.0.7390.37、WebKit 26.0）。QA_BROWSER_DIR 指向独立安装了该版 Playwright 的目录，浏览器路径与系统库另备。下列为使用统一相对目录的复现命令。构建输出用全新目录，避免旧服务与旧缓存。未访问生产、个人电脑或真实答卷。

### 已核实的托管覆盖

| 运行 | 工作流检出 | 验证范围与限制 |
| --- | --- | --- |
| 49023612161 | 762de76 | Linux 六项通过。五项双引擎触控，五项及十二项双引擎草稿冲突，工作台、部署演练及其他回归。六项与十二项触控另在本地补足 |
| 49023615819 | 762de76 | Windows 十二项打包检查使用工作流提交，但该提交的负责人脚本仍锁定 7f4de09 |
| 49023660627 | 931f8e4 | Windows 七入口复建切到 762de76，同屏练习独立 |
| 51882073492、51882198816 | f76fffe | Windows 打包与七入口通过，固定主产品 6d64c55。手动触发 Linux 六项全过，含独立制品、开发预览、工作台及回滚。f76fffe 与功能源差异仅交付脚本、清单和交付断言 |
| 51882712279 | da76c3d | Windows 新增指南校验、打包和七入口通过。托管机脚本测试使用检出文件，真实 raw 下载另在本地执行 |
| 51883840686 | 70b2391 | Windows 两项指南断言、十二项打包及七入口全部通过，增加 MQD-116 指针核对 |

### V4.2 既有修复

读 `js/main.js`、`js/quizModal.js`、`scripts/candidate-build/project-entry.mjs`、`scripts/candidate-build/shell.css` 和对应断言。既有实现会复查另一页存储和连点位置。未重复开发。按 [V4.2 记录](evidence/v42/results.json) 在 762de76 跑触控 30/30（五、六、十二项各 2 引擎 × 5），冲突 60/60（五、十二项各 2 × 15）。覆盖正常单点、同位连点、换位、键盘、主动重答、保存、重开两题、冲突后继续或明确放弃。锁外降级比较最新记录，不能保证同时写入的顺序。

从研发检出先运行 `evidence="$PWD/docs/evidence"`，在同一终端切到相应受测源码的干净工作树。按 [HANDOFF](HANDOFF.md) 安装锁定依赖、构建五项，其他范围按需构建。V4.2 使用 762de767cb6ca20f1a187c4a22e3b60f23f58ec1。V4.3 使用 6d64c55e611360688b80b658d88266db8e77cbfa，两个检出需各用独立父目录。

```sh
# 在已准备好 ../mq-five 的受测根目录执行
node scripts/build-internal-candidate.mjs --internal-six ../mq-six
node scripts/build-internal-candidate.mjs --internal-v32 ../mq-v32
for wk in 0 1
do
  for scope in five six v32
  do
    MQ_INTERNAL_WEBKIT=$wk node tests/ci/product-candidate-touch-browser.mjs "../mq-$scope" "$scope"
  done
  for scope in five v32
  do
    MQ_INTERNAL_WEBKIT=$wk node tests/ci/product-draft-conflicts-browser.mjs "../mq-$scope"
  done
done
```

### V4.3 最终验证

6d64c55 单独验证开发预览与工作台，并重建各范围对比文件。五项补跑双页修改、清除及无锁旧介绍双击。答题与工作台使用虚构样本，见[完整结果](evidence/v43/README.md)。产品内容及扩展测试 53 项在 762de76 通过。最终五项对比原文件并重算，32 条发行浏览器记录含 5 项 × 1440×900 和 390×844 全流程。工作台单元 28 项。复现时保持上方 evidence 指向研发检出，在干净受测根目录执行。

```sh
node --experimental-default-type=module --test --test-reporter=spec tests/ci/product-content.test.mjs tests/ci/product-expansion.test.mjs
node --test tests/ci/workbench-*.test.mjs
node tests/ci/product-release-browser.mjs ../mq-five
node tests/ci/candidate-deployment-rehearsal.mjs
node "$evidence/v43/five-report.mjs" ../mq-five
for engine in chromium webkit
do
  wk=0
  if [ "$engine" = webkit ]; then wk=1; fi
  node "$evidence/v42/supplement.mjs" . ../mq-five five "$engine" "../mq-check-$engine"
  node "$evidence/v42/guarded.mjs" . "$engine" "../mq-check-$engine/preview.png"
  MQ_INTERNAL_WEBKIT=$wk node tests/ci/workbench-editor-browser.mjs ../mq-v32
  MQ_INTERNAL_WEBKIT=$wk node "$evidence/v43/workbench.mjs" ../mq-v32 ../mq-five "../mq-editor-$engine"
done
```

H-02-A 复用 `node "$evidence/v39/content/enumerate.mjs" "$cross"`，cross 下 source、a 分别指向干净源码和五项制品。复算与 [h02](evidence/v43/h02.json) 一致。工作台可通过 MQ_FIVE_URL 与 MQ_EDITOR_URL 指定同机实际启动地址，未传则用相同制品开独立服务。WebKit 原始测试脚本 workbench-final.mjs 的断言保留在 workbench.mjs，仅新增这两个可选入口。

### 按使用说明验收及异常

- 在当前研发树执行 `node --test tests/ci/candidate-guide.test.mjs`。先发现旧说明的脚本摘要仍以 3338c67 开头，更新 RC15 后通过。交接核对又发现 MQD-116.current_rebuild 指向 5cf612f。补充断言复现失败，更新后两项通过。正常克隆另核对 URL 所指 Git 文件，浅检出只核本地版本与登记。固定下载在 Linux PowerShell 实测。
- 逐个使用 [RC15 首段](RC15.md) 的 raw 下载、SHA-256 校验和参数。先用 pwsh 子进程启动五项、十二项和工作台，核对仓库、依赖、目录、清单、下载及哈希。用 `node "$evidence/v43/tour.mjs" "$url" "$preview" "$out" chromium` 核实际新服务，五项另用 webkit。url 是当前输出完整地址，preview 是该次临时目录下含 receipt.json 的 preview，out 是新截图目录。核对两份分享图的文件名、内容和尺寸。工作台检查了 editor.js、editor.css、runtime.js 实际响应。为避免嵌套终端接收中断，最终用同进程调用，另在伪终端从指南提取代码块，逐个实跑三入口，均 HTTP 200，Ctrl+C 退出码 0，原端口关闭。[回执](evidence/v43/owner-guide.json)区分两次运行。
- 早期管道运行时中断外层后子进程曾继续监听。仅清理本次已核身份的服务。请前台直接运行，避免套管道。脚本不自动删除个人临时目录。Windows 本人终端的启动、停止和接收仍待 MQD-116。
- WebKit 首次缺库，补齐后运行。五项冲突有一次介绍页按键超时（14/15，退出 1），同版原断言重跑 15/15。开发预览较宽的重复回归中途停止，未算通过，托管同范围另通过。开发预览大字和工作台悬停均先复现再修复。见[早期异常](evidence/v42/results.json)。
- 截图程序初版只统计按钮，且未滚到的封面尚未加载。调整为核对 12 个 ID 和 5 条独立路由，逐张滚入视口等待解码后重拍。核对实际图片与滚动范围。仅保留本次选取的 16 张原图。托管 Windows、模拟触控、Linux WebKit 不能替代本人、真机 Safari 和完整读屏。MQD-119 两种连续刷新组合仍待单独复验。

### 反向交接

- 以干净检出 70b2391 请未读取本轮对话的开发者独立复核。仅凭仓库定位项目目标、当前阶段、研发分支、已完成及待验工作、体验版本、启动路径、优先任务 MQD-116、开工命令与未授权边界。指出同屏练习归属、初始单分支检出与工作台入口三处含混，已校正 RC10、RC26 与 HANDOFF，并逐项核对实际脚本和操作名。
- 另从仅有 main 7e929d5 的单分支克隆按 [交接步骤](HANDOFF.md) 显式获取研发分支（当时相差 278 提交），在空目录新增研发工作树 70b2391。同时在独立检出验证分离只读路径。指南两项均通过。运行开发预览，首页 200，main.js 与 style.css 响应与工作树一致。
- 独立检出 6d64c55，锁定安装、构建、静态服务均通过。用 `diff -qr` 对比本轮五项复建目录，无差异（含清单 46 文件）。首页 200，candidate-entry.js 和 candidate-shell.css 与制品一致。两种服务均经 SIGINT 退出 0 并确认端口关闭。
- 核查队列 182 项、依赖与证据路径。172 项 VERIFIED 的受测提交均存在，5 项 NEEDS_APPROVAL、4 项 BLOCKED、1 项 DEFERRED，无 RUNNING。所有修改段落的相对链接与图像路径均已核对，首段三入口命令与实跑一致。负责人收件、真实设备、预发布及正式批准仍未完成。

---

**以下是历史 QA**。按受测提交查阅，当前启动以 [RC15](RC15.md) 首段为准。

## V4.1 · 开始、续答和重测

`7f4de09` 本机 79 组命令，核心 259 项全部通过。[工作流](evidence/v41/hosted.json)的 Linux 六项和两次 Windows 检查通过。[复现与实屏](evidence/v41/README.md)包含两种字体、两种引擎和前后版本对照。检查原始进度内容和恢复的第二题，保留一次工作台远端取回 503 与同一脚本复验。

## V4.0 · 启动、重试和禁用脚本

`75f82bd` 本机 79 组命令，核心 259 项全部通过。[工作流](evidence/v40/hosted.json)的 Linux 六项和两次 Windows 检查通过。[复现与实屏](evidence/v40/README.md)包含三组字体及引擎组合、等待 15 秒和两次启动失败后的恢复。触屏连点另记 MQD-178。

## V3.9 · 实际选择、完整加分与旧稿

`e26d037` 本机 77 组命令，核心 259 项全部通过。[工作流](evidence/v39/hosted.json)的 Linux 六项和两次 Windows 检查通过。[复现与实屏](evidence/v39/README.md)区分独立穷举、离屏渲染、实际触控、工作台迁移和同一回环地址的跨版本读取。合成答卷与真实用户理解分开。

## V3.8 · 邀请图片和导出范围

`1a58182` 的本机 77 组命令通过，核心 252 项。[工作流](evidence/v38/hosted.json)的 Linux 六项和两次 Windows 检查通过。[新旧对照](evidence/v38/README.md)保留首次工作流失败和重新验证。另有 20 次浏览器实际下载、20 组首屏与大字复验、四组并列角色撤回与重开。尚未测试用户实际传播。

## V3.7 · 结果和进度分开处理

受测源 `bd982d5`，本机 73 组命令通过，其中核心测试 250 项。[工作流](evidence/v37/hosted.json)的 Linux 六项和两次 Windows 检查通过。[复现与实屏](evidence/v37/README.md)分开记录旧版失败、中间试作、双引擎最终 104 次删除与拒绝场景及解压测试。模拟不能代替读屏、真机或收件人验收。

## V3.6 回访与数据保护

`4fb8c05` 的本机 69 项检查及其中核心 248 项均通过。[专项证据和命令](evidence/v36/README.md)分列旧版失败、开发中焦点线重叠、锁内核对和实际解压测试。[托管复核](evidence/v36/hosted.json)中，Linux 六项和两次 Windows 均通过。仍需真实 Safari 和读屏、负责人及发布环境核验。

## V3.5 报告与介绍

[实测、版本、对照和复现命令](evidence/v35/README.md)。从开工 `c46ce71` 开始追踪，`3433526` 加入原路返回，`86e0f4c` 修正预览页首屏。`f66d917` 修正目录焦点。Windows 助手 `e926c31` 引用最终功能源。双引擎回归脚本 `tests/ci/product-report-return-browser.mjs` 已接入五项和十二项工作流，专门覆盖恢复、前进、目录、刷新、放弃和短屏。真实设备、读屏及自发回访分别验收。

## 五项、独立练习和 Windows 复建

[MQD-162 的产品源、命令、失败及重跑](evidence/v34/notice/README.md)以 23aa99d 为准，脚本为 5cf612f。44 个 A/C 双页场景覆盖旧继续按钮、清除和报告。额外复验跨夜保存、过期、同题改选和跨版本恢复。

[MQD-155 的并发缺陷](evidence/v34/conflict/README.md) · [156 和 157 的报告和大字](evidence/v34/score/README.md) · [158 的换手](evidence/v34/pair/README.md) · [159 的七入口](evidence/v34/turn/README.md) · [160 的下载撤回](evidence/v34/receipt/README.md) · [161 的区分命名](evidence/v34/cards/README.md)。回环操作、模拟时钟及 Linux WebKit 不抵扣真实 Windows 收件、手机、Safari 和完整读屏。

[托管运行警告](evidence/v34/notice/hosted-warning.log)提示 checkout@v4 和 setup-node@v4 已由 GitHub 改在 Node.js 24 执行。它涉及 Actions 自身的运行环境。仓库的复建工具仍要求 Node.js 22 以上，Windows 保留 20.19 的旧版拒绝夹具。后续维护应在隔离分支验证官方支持版本的检出行为、只读权限、七个入口及回退，再调整工作流引用。

## 早期移动复验

[MQD-146、147](evidence/v34/mobile/README.md)从 `805130e` 复核短屏和前进。[MQD-148 至 154](evidence/v34/final/README.md)精确产品 `fa321db` 的 56 个本机进程、Linux 六作业和 Windows 通过。脚本 `9d3696e` 在 Windows 另验六个入口。保留旧回退、字号与托管失败。后续双页须单独重验。

## V3.4 验收索引

[命令、失败、独立评审、兼容、固定入口和精确 CI](evidence/v34/README.md)。`7a73c04` 本地 50 个进程通过，核心 234 项，另跑带 V3.1 制品 25 项，计数有交集。托管 Linux 48999405059、Windows 48999408996，以及固定脚本 `b5ccd80` 的 48999739353 均通过。新增场景在既有门外暴露了短屏和触摸问题，分开验收。

## V3.3 复验索引

| 功能源 | 本轮执行与失败处理 | 原件 |
| --- | --- | --- |
| `8e0038e` | 六组本机流程共 57 步。首次总退出 1。Prisma 两处受日志环境影响，Nginx 浏览器检查受 Headless Shell 代理影响。使用 `RUST_LOG=error,schema_engine=info` 和同版本完整 Chromium 复跑原断言。复验通过，含 344 项 Node 测试、旧站 30 条路径与 13 条可靠性检查。 | [命令、环境及退出](evidence/v33/linux/quality.json) · [初次失败](evidence/v33/linux/first-failures.json) |
| `cafe356` | 两个锁定引擎各过六条导航。历史前进后刷新及连续刷新在 Linux WebKit 26 仍崩溃，最小静态夹具同样失败。27.2 另做对照，保留原锁定版本。 | [实测、命令及复现](evidence/v33/navigation/README.md) |
| `65811a7` | Windows 首次短路径比较失败。以原生路径比较后本机三种范围和真实 Windows 作业通过。 | [脚本与交付证据](evidence/v33/delivery/README.md) |
| `968fe42` | 两案例由界面实际录入。初测字段命名、无效数字、窄屏触控、按钮换行、文本实体、报告归因分别纠正。 | [合同](evidence/v33/contract/README.md) · [预览](evidence/v33/runtime/README.md) · [案例](evidence/v33/cases/README.md) |
| `b8b962f` | 独立检出 23 条命令退出 0，含 65 项 Node、14 次浏览器进程。托管 Linux 及 Windows 通过。 | [本机](evidence/v33/integration/b8b962f.json) · [托管](evidence/v33/integration/hosted-b8b962f.json) · [Windows 输出](evidence/v33/integration/windows-b8b962f.jsonl) |
| `5742d9b` | 跨页倒序导入多份、保护取消、拒绝整批冲突、保留旧版并回退。原失败及修正后均留档。 | [多版本回读](evidence/v33/recovery/README.md) |
| `beeb059` | 干净检出 26 条命令退出 0，含 68 项 Node 和 16 次浏览器进程。另独立构建及复验 A/B。D 从真实下载 JSON 重建与登记原件生成的 20 份文件完全相同。 | [准确命令及退出](evidence/v33/integration/beeb059.json) · [清单](evidence/v33/integration/profiles-beeb059.json) · [D 准入](evidence/v33/integration/D-beeb059.json) · [进度回读](evidence/v33/progress/README.md) · [Windows 原始检查](evidence/v33/integration/windows-beeb059.jsonl) |

本机依赖初装时默认 npm 缓存不可用，构建依赖与服务依赖命令各退 254、Playwright 退 1。用独立可写缓存和已锁定版本重新安装后均退 0。Linux 用户目录补齐浏览器运行库后，两种引擎均真实启动。D 构建测试首次以未还原 HTML 实体的字符串比较嵌入数据，退出 1，修正测试读取方式并保留精确对象断言。[首败及原件摘要](evidence/v33/integration/first-build.log) · [CI 实际步骤](../.github/workflows/quality.yml)

用 [交接命令](HANDOFF.md) 准备候选，用 [生产案例](evidence/v33/cases/README.md) 中的双引擎命令复验。完整矩阵按上表 JSON 的 command 原样运行，目录相对独立检出的源码根，输出位于相邻新目录。Node.js 22.23.5，`QA_BROWSER_DIR` 指向 Playwright 1.56.1 的安装目录。工作流分别由 `gh workflow run quality.yml --ref codex/mindquiz-development` 和 `gh workflow run windows-delivery.yml --ref codex/mindquiz-development` 在推送受测版本后触发，使用运行记录的 headSha 归属结果。后续证据归档不会改变受测源码。

[Linux 48993114437](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/48993114437) 六个作业成功，`gh run watch 48993114437 --exit-status --interval 25` 退出 0。[Windows 48993116653](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/48993116653) 一个作业成功，原生解压、启动条件、完整性恢复、双端口、停止及五项复建六条记录齐全。两者的 [headSha 及每步结果](evidence/v33/integration/hosted-beeb059.json) 均对应 `beeb059`。Linux 仅上传 682 字节的既有来源回执，Windows 无上传物。GitHub 提示部分 Action 的 Node 20 运行时已强制迁至 24。组合刷新在 Chromium 上进入 CI，WebKit 26 两个崩溃组合单独记为失败，见 MQD-119。

[归档后复验 dae2ee6](evidence/v33/integration/dae2ee6.json) 从独立检出执行相同的 26 条本机命令，全部退出 0，再用 `diff -qr` 对照两个源码目录各自产出的 C 和 D，均退出 0。本次没有为 `dae2ee6` 另行触发托管工作流。五项解释、依据排序和摘要替换的临时补丁通过各自实验记录判定，不计入完整托管门。

另在 `beeb059` 干净检出执行两次 `node docs/evidence/v33/integration/keyboard.mjs "$S/source" "$S/v32" "$engine"`，其中 `S` 为含源码和制品的外部目录，`engine` 分别是 chromium 和 webkit，均退出 0。[焦点记录](evidence/v33/integration/keyboard.jsonl)覆盖从页面起点依次用 Tab、Enter、Shift+Tab、键盘文本输入和数字键完成修订、改名、实际下载 v2、人工确认按钮、预览和首题选择。无鼠标点击，程序校验了原始下载内容。这里没有运行读屏软件。

[MQD-135 本机组合试验](evidence/v33/combined/README.md)用 `196bec8` 加五个试作补丁在独立目录重建。68 项测试和 12 次双浏览器进程均通过。实际代码由基线及补丁共同确定，未进入常规制品。原始投影检查失败、驱动错误和无效测试地址另附。

## 早期基线

## 目标

建立每次代码变更后的可重复质量检查。测试通过仅代表用例所覆盖的行为符合断言，不能替代上线、安全、心理测量效度或商业规则验收。

## 三个测试任务

| 任务 | 测试文件 | 覆盖范围 |
|---|---|---|
| Quiz data and scoring | tests/ci/quiz.test.mjs | 所有注册题库；ID、题数、数据结构、结果键与权重、固定种子输入、分数独立核对、确定性、修改答案、回退、非法索引、重置 |
| Isolated SQLite API smoke | tests/ci/api.test.cjs | 实际 Express 服务与迁移后的临时 SQLite；健康检查、注册/登录、用户隔离、管理权限、首次免费/复测扣分、签到、虚拟订单与跨账号隔离 |
| Desktop and mobile guest browser smoke | tests/ci/browser.mjs | Chromium 桌面及手机视口，真实点击五个分类各一个代表性测试；首页、介绍、答题、回退改答、结果一致性、真实 PNG 下载、历史保存、返回与刷新后持久化；游客身份接口模拟为401 |

后端使用随机测试密钥、临时数据库和虚拟账号，不接触真实支付、生产数据或部署环境。浏览器仅允许本机测试站及项目已有 CDN，游客身份接口为明确模拟，不能冒充前后端全链路测试。无测试数据或真实密钥写入仓库。

## 运行方式

GitHub Actions 配置：`.github/workflows/quality.yml`，已随 PR #1 合并至 main。它在 main 的 push、面向 main 的 pull request 和手动运行时触发。浏览器任务固定 Ubuntu 24.04 以兼容 Playwright 1.56.1。以 Actions 实际运行记录为准。

本地可选命令（Node.js 22）：

```sh
node --experimental-default-type=module --test tests/ci/quiz.test.mjs
cd server
npm ci --no-audit --no-fund
npx --no-install prisma generate
cd ..
node --test tests/ci/api.test.cjs
```

浏览器测试需 Playwright 1.56.1 与 Chromium，设定 QA_BROWSER_DIR 指向安装目录，并在 127.0.0.1:5500 启动仅公开前端文件的静态服务。推荐使用工作流中的隔离步骤，不直接暴露仓库根目录。

## 判定规则

- 当前运行结果必须以 Actions 日志或复现命令输出为准；脚本存在不代表测试通过。
- 基线 30 个测试不得被静默删减；若产品负责人批准删减，需同步更新基线与用例。
- 不为绿色状态降低断言、删除失败用例或隐藏异常。
- CI 失败必须定位、记录、修复或形成明确的阻塞报告；未验证不能关闭问题。
- 本轮不修改业务代码、收费模式、题库文案和生产环境。
- 当前仍缺少：剩余25项的完整真实浏览器答题路径覆盖、外部社交平台分享验证、真实移动设备验证、登录态全链路、并发/幂等/异常恢复、完整安全审计、隐私合规、支付退款与对账、性能与无障碍、题库来源与科学效度审查。
- GitHub 分支保护与强制合并检查须另行配置；仅建立 CI 不代表自动阻止合并。

## 2026-11-30 · P00-R03 回归记录

- 受测提交：`026233c0d18bcdbe821d85708cf63303a406d2fb`；[Actions 46417572927](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/46417572927) 三个任务全部成功。
- 题库/计分：91/91 通过，0 失败；隔离 SQLite API：1 个综合用例通过，0 失败。
- 浏览器：五个分类代表性用例通过（桌面 spirit-animal、love-animal；移动视口 mbti-simple、career-power、emotion-energy）。均完成回退改答、结果一致性、真实 PNG 下载和刷新后历史记录持久化验证。
- 上一轮失败：浏览器依赖与运行器不兼容；修正后出现历史断言读取错误存储键的问题。本轮改用实际历史模块公开读取接口，并保留、强化断言，非放宽测试条件。
- [PR #1](https://github.com/QingShanLianJiuYu/MindQuiz/pull/1) 已合并，合并提交 `f84bd54e4a2876d330f8304039f6ba72963e0038`。本轮未修改业务代码，未执行生产测试。
- P00 阶段仍未整体验收：本次建立的是初步自动化回归基线，不是上线许可。账号历史迁移协议待单独处理，见 ISSUES.md；原 Moonlight 控制台接入未完成。

## 2026-12-01 · P00-R04 安全加固复核

- 接管时 `main` 为 `7e929d5`，PR #2 当前基线为 `bb96d99`。[原 Actions 46432753354](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/46432753354) 三项成功。独立工作树复核代码和部署文档，保留原工作区的未提交改动。
- 更新配置、启动入口、数据库初始化和管理员种子、公开站点与代理配置、管理员页面和锁文件。管理员创建复用一条入口，保留已有管理员凭据及角色。生产默认监听环回地址，部署时配置 HTTPS 来源并启用对应的代理信任。关键值和错误在公开日志中脱敏，API 响应不缓存。
- 保留原工作区已准备的依赖升级，统一锁文件下载地址，保持版本与校验摘要。云端原镜像请求受限，确认新版锁文件可直接 `npm ci` 并生成 Prisma 5.22 客户端。接管锁文件 `npm audit --omit=dev` 报 4 项，更新后的全量 `npm audit` 报 0 项，以当次注册表数据为准。
- 独立评审覆盖代理/CORS、初始化兼容性、管理员数据渲染和依赖安装。部署文档据评审补齐 SQLite 父目录与账户权限。使用临时 SQLite 验证生产模式启动及环回健康接口 HTTP 200。Nginx、正式域名与 TLS、备份恢复和生产资产范围需要单独验证。
- 云端以 Node 22.23.5 运行语法检查、91 项题库回归和 3 项隔离 API/配置用例。首次 Prisma 迁移缺少此环境需要的引擎日志设置，使用随依赖下载的 Prisma 引擎，在 `RUST_LOG=error,schema_engine=info` 下复跑通过。云端浏览器直连 CDN 失败，Node 通过已配置代理和 CA 取回资源后，Chromium 完成五条游客路径。通过 `NODE_USE_ENV_PROXY=1` 可在同类云环境复现这一网络适配。GitHub 工作流保留浏览器直接访问现有 CDN 的路径。
- 本轮继续跟踪 MQ-001、MQ-011 和 MQ-017。公开资产的隐私检查、现有凭据处置和真实部署仍需授权环境及脱敏证据。
- 受测变更包括后端加固 `a52a117`、管理员页面 `b21d789`、锁文件 `021858f` 和导出边界 `d1d656d`。管理员页面用合成 API 响应验证订单和审计文本显示，导出通过隔离 API 额外验证表格字段按文本保留。
- [PR #2](https://github.com/QingShanLianJiuYu/MindQuiz/pull/2) 更新至 `d1481b3`。云端隔离 API 4/4、五条游客流程和一条管理员显示流程均通过。[Actions 46472177491](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/46472177491) 的题库、API 和浏览器作业均成功。独立复核完成，可提交仓库合并审查。
- 实际修改文件及每个补丁见 [PR #2 文件清单](https://github.com/QingShanLianJiuYu/MindQuiz/pull/2/files)。

## 2026-12-01 · P00-R05 积分与订单

受测实现 `3bbe8e8`、`df5823d`、`02bd6ad`，集成复核后修正 `911d727`。现有 MQ-004 为 P0，MQ-008 和 MQ-009 为 P1。代码修改覆盖积分服务、注册奖励、签到分享、订单、管理审核、风险日志、过期清理、浏览器答题扣分与充值页面。`server/prisma/migrations/20261201090000_add_mutation_receipts/migration.sql` 新增操作回执，保留旧表与记录。

- 同一 SQLite 事务提交余额、流水、签到或邀请状态，以及订单审核状态和管理员审计。写入条件显式校验可转换的状态。客户端区分新操作和重试，复用已提交操作的标识。省略标识的旧调用保留原接口，无法判别的重复请求仍按旧规则处理。
- 比较过单靠进程锁、按订单请求内容去重和数据库事务加操作标识。采用事务保护原子性，操作标识允许两个内容相同的主动操作同时存在并区分重试。新增回执需要存储和维护，SQLite 单应用进程内串行化写入。多进程负载及长期增长需要另行测量。
- 并发测试覆盖首次免费和复测、重复扣减、签到和分享、邀请配额、创建重放、支付方式切换、确认及审核互斥、订单过期与权限。故障注入覆盖审核审计及积分调整事务回滚与重试。独立复核后，终态订单重试展示实际状态，创建中的选档动作受控。
- 旧基线迁移创建的临时库写入余额、流水、订单和完成记录后执行新迁移，验证这些记录保持，回执表可写。旧账异常的冲销和补记需另行审批；业务费率、奖励、真实支付和退款规则均沿用既有约束。
- 实际文件清单见 [事务改动](https://github.com/QingShanLianJiuYu/MindQuiz/commit/3bbe8e8)、[回归用例](https://github.com/QingShanLianJiuYu/MindQuiz/commit/df5823d)、[终态提示](https://github.com/QingShanLianJiuYu/MindQuiz/commit/02bd6ad) 和 [独立评审修复](https://github.com/QingShanLianJiuYu/MindQuiz/commit/911d727)。

## 2026-12-01 · P00-R06 隐私与用户数据

受测实现 `a044ea2`、`8abd4f4`，集成时序修正 `911d727`。现有 MQ-005 为 P0，MQ-010 和 MQ-020 为 P1。修改登录和退出、历史存储、首页及用户中心、管理与充值页面、受保护写操作的身份校验、JWT 校验、风险日志及页面披露。

- 游客与每个账号拥有独立的设备内结果历史。退出和切换账号会清理页面、关闭残留界面和延迟提示，浏览器会通知同源标签页。明确绑定身份的写操作在服务端核对归属；如会话变更则先拒绝写入，再刷新状态。原浏览和账号 API 的旧调用方式保留。
- 旧共享历史缺少可信归属，停止自动认领，保留原数据。继续自动导入会冒领记录或影响免费与永久权益；显式选择导入需要确认归属及去重；跨设备同步增加收集、存储、备份和删除义务。先采用可逆的设备内隔离，历史迁移、权限和数据政策待确认。
- 测试核对旧存储保留、登录 A 与 B、退出失败、过期请求、同源标签同步和写入身份不匹配。隔离 API 覆盖会话、用户和管理权限。现有已签发的兼容 JWT 仍按原有效期到期，服务端撤销和旧迁移接口的启用范围待评估。
- 独立复核同时记录了跨标签身份通知间隔内的私有读取风险。现有账号重新核对会清理界面，受保护读取与导出的额外归属校验仍待验证。
- 实际文件清单见 [设备内隔离](https://github.com/QingShanLianJiuYu/MindQuiz/commit/a044ea2) 和 [写入主体核对](https://github.com/QingShanLianJiuYu/MindQuiz/commit/8abd4f4)。

## 2026-12-01 · P00-R07 基础阶段验收

### 复现环境

```sh
node --version
(cd server && npm ci --no-audit --no-fund && npx --no-install prisma generate)
node --experimental-default-type=module --test tests/ci/quiz.test.mjs
node --test tests/ci/api.test.cjs tests/ci/security.test.cjs tests/ci/csv.test.cjs tests/ci/ledger.test.cjs tests/ci/privacy.test.cjs
```

使用 Node.js 22、Playwright 1.56.1 和 Chromium 141。按 [quality.yml](../.github/workflows/quality.yml) 准备工具和公开静态目录，执行 `QA_ALL_QUIZZES=1 node --experimental-default-type=module tests/ci/browser.mjs`、`node --experimental-default-type=module tests/ci/admin-browser.mjs` 和 `node --experimental-default-type=module tests/ci/account-browser.mjs`。后一项自行启动 Express 和公开文件服务并迁移临时 SQLite。云端为 Prisma 设定 `RUST_LOG=error,schema_engine=info`，浏览器 CDN 适配使用 `NODE_USE_ENV_PROXY=1`。各 API 测试只使用隔离数据库、随机密钥、虚拟用户和模拟订单。

### 已验证范围与交接

- 新增仓库协作规范 [AGENTS.md](../AGENTS.md)。独立评审复核事务、回放、时序和安全边界。接管前基线与 R04 的本地和远端验证结果见以上记录。
- `6380015` 的 Node 22 语法和题库回归通过，题库 91/91。隔离 API 与隐私回归 22/22，真实 Express 与 Chromium 联动通过，覆盖新账号、重新登录、跨标签退出、结果历史恢复及隔离、取消与确认复测扣分、订单提交时选档、模拟订单创建和余额核对。健康 API 在生产模式、临时库和全部迁移下返回 HTTP 200 和 `Cache-Control: no-store`。
- `911d727` 的游客浏览器运行 30/30，桌面和模拟移动视口各 15 条，覆盖改答、评分、实际 PNG 下载及刷新后的历史。管理员浏览器文字渲染 1/1，使用合成 API 响应。独立评审随后发现切换下一项测试的关闭动画时序问题，`57937b5` 修复并纳入账号浏览器回归。最终候选的最新检查以 PR 上的状态为准。
- 首次集成回归发现两处测试夹具问题。重复读取使订单请求超出服务原有限额，注册选择器命中多个控件。改用数据库核对同一状态并精确定位注册标签后复跑通过，保留了原业务断言和限频规则。
- 使用固定种子 `0x4d515a` 的线性同余序列为每项测试生成 10,000 组均匀随机答案，累计 30 万组，所有 145 个定义结果均有样本。50,049 组最高分并列，现行引擎取声明顺序最靠前的最高分结果。这是程序行为观察，内容解释、样本人群效度和同分策略仍需评审。
- 上线待验收范围包括内容授权和声明、隐私政策和删除保留、真实支付/退款/对账、正式 TLS 与反代、备份恢复、历史资产和凭据、真实移动设备与 Safari、性能和无障碍。按 [ISSUES.md](ISSUES.md) 逐项判断发布门槛。下一阶段可开展用户访谈、竞品、内容来源和量表分类研究，并保留当前阶段的发布约束。

## 2026-12-01 · P01-R01 研究校验

实际受测主线 `7e929d526633607d5d44b3e834f3cec807f18334`。测试使用隔离数据。早期 19 项验收、30 项模拟分布与积分测试清单留作历史参照。其覆盖和版本与本轮各项实测分别记录。 [19 项报告](../qa-output/final-report.md) [30 项模拟报告](../qa-output/distribution-report.md) [积分用例](../tests/points-e2e.md)

| 检查 | 口径与结果 | 后续 |
|---|---|---|
| 题库回归 | Node 22.23.5 执行 `node --experimental-default-type=module --test tests/ci/quiz.test.mjs`，91/91。系统 Node 24.22.3 拒绝旧参数，用 `node --test tests/ci/quiz.test.mjs` 重跑 91/91 | CI 继续用已有 Node 22 口径 |
| 隔离 SQLite API | 冷建库初跑失败，启用现有隔离开发环境的 Prisma 引擎设置及 `RUST_LOG=error,schema_engine=info` 后，Node 22.23.5 执行 `node --test tests/ci/api.test.cjs`，1/1 综合用例通过。临时库、随机密钥、虚拟账号与合成订单 | 并发、安全、隐私、正式恢复和支付仍按版本与发布门槛处理 |
| 游客浏览器 | 公开前端的环回副本、Node 22.23.5、Playwright 1.56.1、系统 Chromium 156。直接跑 `tests/ci/browser.mjs` 时外部样式未载入，等待模态隐藏超时。临时运行副本复用 PR #3 的 CDN 代理及浏览器适配，保留主线页面、题库和断言，5/5。桌面 spirit-animal、love-animal；手机视口 mbti-simple、career-power、emotion-energy。含回退改答、结果、PNG 下载和刷新后已完成历史 | 游客身份响应为模拟 401，未测主线其余 25 个完整浏览器路径、真实手机、Safari、登录全路径和中段草稿 |
| 存量内容与计分穷举 | Node 读取 30 个测试、199 题、145 个定义结果，声明题量与实际一致。对选项整数权重的组合穷举得 1,943,817 组，共 370,013 组首位并列；每个结果存在唯一最高分路径。独立以原引擎逐一执行四项组合，验证同分首项与样例输出 | 穷举只反映输入空间。离线示例、逐项输入及处置建议见下方、[DECISIONS.md](DECISIONS.md) 和 [CONTENT.md](CONTENT.md) |
| 远端候选检查 | [PR #2](https://github.com/QingShanLianJiuYu/MindQuiz/pull/2) 的 `d1481b3` 与 [PR #3](https://github.com/QingShanLianJiuYu/MindQuiz/pull/3) 的 `c604da0` 均开放，对应 [46472177491](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/46472177491)、[46474565821](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/46474565821) 检查通过。PR #3 QA 各验收项目另有精确提交 | 主线继承状态不因候选通过改变 |
| 竞品研究 | 共享 Chrome 五个指定产品的站点直访均返回隧道错误，十个补样的 Cloud HTTPS 请求返回 CONNECT 403；托管许可确认未完成。公开题目结构、方法、样例、条款及外部反馈按站可读 | 竞品实际完成、恢复、移动端、账户、付费、分享边界仍未测试。见 [RESEARCH.md](RESEARCH.md) |
| 专项未测 | 目标用户任务观察、生产安全、真实账务、效度、收益、留存以及全球部署适用性未运行 | 按 [路线图](ROADMAP.md) 及 [五轮评审](DECISIONS.md) 建独立记录 |

### 穷举复现

在仓库根目录以 Node 24.22.3 执行以下只读命令。每项统计的是合法选项组合及最大原始分并列，所有选项按整数权重加总。结果能否支持特定解释须另外验证。

```bash
node --input-type=module <<'JS'
import { allTests } from './js/data.js';

let totalPaths = 0;
let totalTies = 0;
let totalUniqueResults = 0;

for (const quiz of allTests) {
  const keys = Object.keys(quiz.results);
  const scores = new Int32Array(keys.length);
  const optionVectors = quiz.questions.map(question =>
    question.options.map(option => keys.map(key => option.scores[key] ?? 0)),
  );
  const uniqueResults = new Set();
  let paths = 0;
  let ties = 0;

  function enumerate(position) {
    if (position === optionVectors.length) {
      const highest = Math.max(...scores);
      const winners = keys.filter((_, index) => scores[index] === highest);
      if (winners.length === 1) uniqueResults.add(winners[0]);
      else ties += 1;
      paths += 1;
      return;
    }

    for (const option of optionVectors[position]) {
      option.forEach((weight, index) => { scores[index] += weight; });
      enumerate(position + 1);
      option.forEach((weight, index) => { scores[index] -= weight; });
    }
  }

  enumerate(0);
  totalPaths += paths;
  totalTies += ties;
  totalUniqueResults += uniqueResults.size;
  console.log(quiz.id, paths, ties, uniqueResults.size, keys.length);
}

console.log({ totalPaths, totalTies, totalUniqueResults });
JS
```

## 2026-12-01 · P01-R02 样板验证与存量缺陷

起始提交 `75c0ff97ad60dbf9c56a4c1214b107f12fe3e203`，含 R01 九份记录。R02 的生产前端、引擎、数据库及收费相关文件与 R01 相同。以下以 R02 隔离原型和主线等价公开副本分别记录。

| 检查 | 实际操作与结果 | 证据和范围 |
|---|---|---|
| 接管和可恢复提交 | `git ls-remote` 首次无 R01 远端分支；独立推送后读回 `75c0ff97ad60dbf9c56a4c1214b107f12fe3e203`。主线与 P00 候选照旧分开 | [R01 恢复分支](https://github.com/QingShanLianJiuYu/MindQuiz/tree/codex/p01-r01-research) · [接管](BASELINE.md) |
| 存量题库 | Node 24.22.3，`node --test tests/ci/quiz.test.mjs` 91/91。三个样板核对 22 题、88 项选项及权重、20 份解释；11 组固定计分向量通过 | [规格与固定用例](CONTENT.md) · [原型计分固定复核](../prototypes/p01-r02/evidence/review-checks.jsonl) |
| 复现存量缺陷 | Chromium 156，桌面 1440×900 与游客身份 401 模拟。原实现双击灵魂动物首题直接到第 3 题。第 2 题未答，9 题仍生成报告且写本机历史。Enter 开测焦点落到 BODY，下一次 Tab 到无可读文案的关闭按钮。到第 2 题刷新后重新开测回第 1 题 | [脱敏浏览器输出](../prototypes/p01-r02/evidence/legacy-ui.jsonl) · [MQ-012](ISSUES.md) |
| 样板共同主路径 | 通过 Playwright 1.56.1 调用 Chromium 156，静态服务器绑定环回。A/B/C × 3 测试 × 1440×900 或 390×844，18/18。首页、详情、答题、报告、预览、两个其他入口、导出。固定输入输出可复现。同一比较用例保存 30 张截图；6 次下载均验 PNG 签名 | [脚本与截图](../prototypes/p01-r02/README.md) · [主链记录](../prototypes/p01-r02/evidence/core-paths.json) |
| 样板独立回归 | 第二个验证者再跑 18 条主链和 22 条状态用例，共 40/40。实际动作涵盖取消和改答、重新开始、过期和清除、分享字段同意隔离、报告刷新、独立收件人、并列和重复提交。浏览器权限拒绝及 PNG 编码异常通过故障注入验证回退路径 | [逐项用例](../prototypes/p01-r02/evidence/edge-checks.json) |
| 键盘、移动与画面 | 其他验证者在 1440×900、390×844 和 320×760 检查每套方向，9/9。图像加载、首页／答题无横向溢出、初始 Tab 跳转入口、Tab/方向键单选、Enter 开始和推进、安全焦点移动通过。人工查看三套桌面和移动截图并修复换行和类别暗示 | [视口与键盘记录](../prototypes/p01-r02/evidence/compare-checks.jsonl) · [设计修订](DESIGN.md) |
| 原型初版失败及修复 | 首版方向切换选择器会把整个页面当作按钮；首次 Tab 跳过跳转链接；多测试曾共享卡片授权；同 tick 二次提交会在状态删除后接触旧处理。已收窄选择器、修正初载焦点、限制预览授权、忽略已完成会话触发，分别复测通过 | [内部交叉评审](DECISIONS.md) · [复测](../prototypes/p01-r02/evidence/review-checks.jsonl) |
| 未验证或保留 | 用户动机、行为指标、可用性偏好，移动真机、Safari、读屏完整体验，外部竞品现场交互、生产后端、既有权益、真实支付、专业效度、授权发布和部署均未验收 | [用户验收计划](PRODUCT.md) · [P0 列表](ISSUES.md) |

本轮样板故障注入包括拒写／拒删本机存储、剪贴板拒绝、编码器错误，以及加载完成后断网。过期测试使用注入记录，验证下次读取清理，不表示物理定时擦除。开发日志和监视均不采集真实答卷。独立评审以内部交叉验证记录，不替代目标用户到场。

## 2026-12-01 · P02-R01 Gate 0 独立候选核验

从 P01-R02 `07f6b7c` 以独立合并提交 `566f180477fe19c43ebbfe6ccee5beb4f817138e` 继承 PR #3 头 `c604da0`。它已包含 PR #2 头 `d1481b3`。接管时主线为 `7e929d5`，PR #2 和 #3 开放。以下均为本轮在 `566f180` 的冻结源码重跑，不沿用历史 CI 的结果判断当前候选。 [完整分支证据](BASELINE.md#10-p02-r01-gate-0-候选整合2026-12-01)

| 实际运行 | 结果 |
|---|---|
| 用 Node.js 22.23.5、npm 11.19.1 锁定安装并生成 Prisma 5.22 客户端 | 第一次因默认缓存目录不能创建失败。换独立快照及工作区缓存重试，锁定安装 124 个包并成功生成。前端与后端 JavaScript 语法检查通过。 |
| 仓库题库与计分回归 | 91/91，覆盖全部 30 项的注册数据、确定性、改答及重置。 |
| 隔离 API／安全／CSV／账务／隐私 | 22/22，含实际 Express、临时 SQLite 迁移、配置限制、认证、受保护输出、并发、重放、事务回滚和设备内历史隔离。 |
| 既有游客浏览器 | 30/30，30 个不同测试 ID。桌面与手机模拟视口覆盖答题、改答、结果一致、真实下载且验 PNG 文件签名、返回和刷新后历史。游客接口明确模拟 401。 |
| 既有账号及管理浏览器 | 两套均通过。真实本地 Express 与 SQLite 的签入、访客、账户切换、跨标签、复测确认和模拟订单通过。管理页以合成 API 响应核验订单、审计及错误文本。 |

复现时从目标提交用 `git archive` 导出独立源码，用临时数据库、虚拟账号、随机密钥和仅环回的公开资产服务。GitHub Actions 的默认浏览器为固定 Chromium 版本，本轮使用 Playwright 1.56.1 与云实例的系统 Chromium 156。访客与账号路径通过现有适配器转发允许的公共 CDN 资源，已验证的操作和断言不变。无需生产密钥、生产数据库或真实收款。

```sh
# 在已导出的隔离源码目录执行
(cd server && npm ci --cache "$SCRATCH_NPM_CACHE" --no-audit --no-fund && npx --no-install prisma generate)
node --experimental-default-type=module --test tests/ci/quiz.test.mjs
node --test tests/ci/api.test.cjs tests/ci/security.test.cjs tests/ci/csv.test.cjs tests/ci/ledger.test.cjs tests/ci/privacy.test.cjs
# 按 quality.yml 准备浏览器和环回公开站点，设置 QA_BROWSER_DIR 和 QA_SITE_ORIGIN
QA_ALL_QUIZZES=1 node --experimental-default-type=module tests/ci/browser.mjs
node --experimental-default-type=module tests/ci/admin-browser.mjs
node --experimental-default-type=module tests/ci/account-browser.mjs
```

## 2026-12-01 · P02-R01 Gate 1 核心答题可靠性

| 版本 | 实际复现与判断 |
|---|---|
| 修复前 07f6b7c | 在独立静态副本，灵魂动物首题鼠标双击、Enter 连续激活与手机触屏仿真双触会进入第 3 题。9 题就能看到完整报告和历史。键盘开测焦点落到 BODY，刷新重开回首题。快速退出并切题可被旧计时器推进，末题双点可重复写历史和游客次数。 |
| 整合基线 566f180 | PR #3 已包含点击与过期会话的保护，普通双击、重复 Enter、双触和跨测试旧回调对照通过。用隔离用例注入非法选项后仍可推进，仅提交 9 个合法答案便生成完整报告，重复写 2 次历史并记 1 次游客额度。同一合法末题重复激活也能重复写历史。 |
| 修复 bc2344f | 单次会话绑定当前题、计时器和账号版本，非法选项无推进作用。提交前逐题校验，本次状态只发布一次结果并执行一次原有完成行为，过期异步回调失效。焦点随开始答题、推进和取消退出更新。存量流程刷新后明确重新答题，未完成时不写历史或扣减，候选样板续答另验。 |

修复前记录区分原历史分支、整合分支已有保护和仍待修复的失败。修复后 11/11 浏览器用例通过，覆盖首题／中间题双击、重复 Enter 和数字键、手机双触、非法索引、强制缺答、末题重复提交、回退改答、未完成刷新、退出快切和旧完成回调。缺答用例用隔离注入复现，确认回到缺失题且无报告、历史、游客额度或写入请求；完整末题重复只安装一次报告并分别写入一次历史及游客额度。 [修复前记录](evidence/p02-r01/gate1-red.json) [绿色回归](evidence/p02-r01/gate1-green.json)

修复后冻结快照的 60 个源文件与 `bc2344fa27b0999d4d813bd17a736984badcca07` 对应代码、静态资源和测试逐字节一致。题库与计分 92/92，隔离 API 家族 22/22，30/30 条既有游客浏览器路径均通过，覆盖 30 个不同测试 ID。管理页与真实本地账号浏览器也通过。真机、Safari、完整读屏、生产环境、真实支付、内容版权和正式首发另行验收。

```sh
# 保持仅公开资产的环回服务，无需生产后端
QA_SITE_ORIGIN=http://127.0.0.1:5500 node --experimental-default-type=module tests/ci/reliability-browser.mjs
```

## 2026-12-01 · P02-R01 真实样板和故障复验

样板代码位于现有前端与共享引擎。独立入口在启动时注入候选标记，通过环回主机、路由和标记联合识别。在该入口使用只读访客 fixture，无账户、交易或生产数据访问。继承的账户及交易回归另用实际 Express 和隔离 SQLite。

### 启动与访问

在仓库根目录执行：

```bash
node scripts/serve-product-candidate.mjs 5501
```

从实际运行这条命令的环境打开 `http://127.0.0.1:5501/candidate/`。可直达 `/candidate/tests/spirit-animal`、`/candidate/tests/communication-style` 和 `/candidate/tests/happiness-source`。启动器只监听 IPv4 环回，在本次实验的 `/api/health` 已返回 `isolated-guest-fixture`。当前 Cloud 环境只有 SSH 门户，没有供外部访问的 HTTP 预览。以上为同机或获准的 SSH 转发用地址。

### 重跑

按 [质量工作流](../.github/workflows/quality.yml) 安装锁定后端及 Playwright 1.56.1。设置 `QA_BROWSER_DIR` 到该 Playwright 的安装根。下面的 Chromium 运行由 Playwright 启动隔离服务，截图输出目录可选。Node 22 可在调用 `node` 时显式加 `--experimental-default-type=module`。

```bash
node --test tests/ci/quiz.test.mjs tests/ci/product-content.test.mjs
MQ_CANDIDATE_PHASE=3 MQ_CANDIDATE_EVIDENCE_DIR=/tmp/mindquiz-p02-evidence node tests/ci/product-browser.mjs
```

现有后端和账户检查使用工作流的隔离 SQLite 配置。已有游客、管理员、可靠性浏览器测试读取仅公开的静态路径，具体命令见上节。测试中的存储、网络拒绝、资源 503 和剪贴板／图片编码异常属于明确注入，运行于实际 Chromium。

### 样板实测

| 检查 | 结果与版本 | 可核对证据 |
|---|---|---|
| Gate 2 灵魂动物 | **8/8 通过**，功能提交 `486ecf3`。完成桌面 1440×900、平板 768×1024、手机视口 390×844 及窄屏 320×780。四条完整路径覆盖不同固定向量、实际 PNG 和历史写入、读取、清除。额外验证续答、退出、离线答题、存储失败、隔离服务访问范围及启动模式 | [Gate 2 日志](evidence/p02-r01/gate2-browser.jsonl) |
| Gate 3 三类复用与 Gate 4 候选体验 | **21/21 通过**，功能提交 `e6197a9`。三项 × 四视口完整路径 12 条，三项跨中断及存储边界各测两条，另有启动边界/模式两条及封面失败一条。真实导出 12 张 PNG。缺答禁止生成，改答保留，失效/撤销草稿安全回起点。资源失败保持报告并给复制或重试路径 | [浏览器记录](evidence/p02-r01/candidate-browser.jsonl) · [11 个源文件一致性](evidence/p02-r01/candidate-source.sha256.txt) |
| 评分和内容 | **103/103 通过**，其中 92 项原题库/完整性和 11 项候选内容。九组固定分值在独立计算后写入测试。验证三组多重并列、正常和极端答案、88 个选项权重不漂移、真实支持选择及非法/不完整输入 | [候选固定用例](../tests/ci/product-content.test.mjs) · [内容及权利](CONTENT.md) |
| 独立浏览器与视觉复核 | 逐个在 320 仿真查 15 页面状态和 84 处抽样文字对比度，最小 6.62∶1。额外确认触控、触控加鼠标、触控加键盘三条混合输入实跑，均完整作答。观察旧版未选项外框约 2∶1，标记及文字仍有更强的非色彩提示 | [独立八项复核](evidence/p02-r01/independent-ui-review.json) · [混合输入回归](evidence/p02-r01/mixed-input-retest.jsonl) |
| 原型与实际画面 | 重新运行暖页、清晰记录和角色图鉴三套历史原型。真实应用采用 B 的蓝色归档式布局。实际查看三种报告、手机历史、PNG 的轮廓及文案。保留 40 张真实应用截图与 3 张原始下载图片供复核 | [截图及原始 PNG](evidence/p02-r01/README.md) · [重新打开原型记录](evidence/p02-r01/prototype-recheck.jsonl) |

样板浏览器全量日志使用 Chromium 156、Node 24.22.3、Playwright 1.62.1。独立 320px 复核使用 Playwright 1.56.1。以 Node 22.23.5、Playwright 1.56.1 和系统 Chromium 156 复跑工作流新增样板脚本，21/21 通过。 [固定版本运行](evidence/p02-r01/pinned-product-browser.jsonl)所有截图来自仿真视口。首轮发现空选提示文本还处于隐藏状态，修复后可见并能再次选择。沟通报告初验的通用局限措辞断言不匹配，实际已有范围说明。本轮加了可扫描的「使用范围」标题，并保留各报告精确的范围断言。混合设备第二次真实点击被旧计数规则拒绝的问题通过候选选项幂等更新修复。 [首轮报告检查](evidence/p02-r01/candidate-first-report-check.json)

对真实移动设备、Safari、完整读屏、正式授权、真实用户、生产性能、日志与访问控制、真实订单和支付政策，仍按各自发布验收。五项 P0 保持开放。

### 最终候选与存量综合回归

精确归档 `e6197a9` 重新锁定安装，在 Node 22.23.5、Chromium 156 和 Playwright 1.56.1 下实跑。**103/103** 题库与内容单元，**22/22** 临时 SQLite 后端用例，**30/30** 个不同存量测试的游客浏览器路径，合成管理员界面和实际隔离账号浏览器通过。账号回归覆盖访客/登录和账号、标签切换隔离、复测确认与合成订单。相同版本额外重跑定向可靠性 **11/11** 和工作流固定版本的候选浏览器 **21/21**。工作流继承已存回归，并加上定向可靠性和三个样板测试。当前精确结果来自本轮隔离运行。 [存量证明及退出码](evidence/p02-r01/integrated-regression.json) · [最终定向可靠性](evidence/p02-r01/final-reliability.jsonl) · [固定 Playwright 版本样板](evidence/p02-r01/pinned-product-browser.jsonl)

Gate 5 准备了独立远端候选分支。PR #2 和 #3 的既有状态与产品候选分别记录。前轮新建接口返回 403，按不重复已知无效请求的约定，以独立远端分支保留待审实现。 [结构化评审](P02-R01.review.json)

## P02-R02 候选体验审计与回归

2026-12-01（上海时区）。以远端 P02-R01 的 `4f54e09e4c5e07e6744bd2bddd28314098fd342c` 冻结基线，候选功能受测提交为 `2fc64d00869c35587540a0d34dd55c96e035d990`。基线已包含 PR #2、#3，二者仍为开放状态。原有提交与本轮候选分别运行。测试后追加的文档与证据文件不属于功能变更。 [PR #2](https://github.com/QingShanLianJiuYu/MindQuiz/pull/2) [PR #3](https://github.com/QingShanLianJiuYu/MindQuiz/pull/3) [页面与实际 PNG 索引](evidence/p02-r02/README.md)

### 启动与数据范围

在已检出的候选分支根目录运行 `node scripts/serve-product-candidate.mjs 5502`，打开 `http://127.0.0.1:5502/candidate/`。本轮该端口的访客健康接口与实际测试详情均返回 HTTP 200。实例的 5501 当时已被占用，可换另一空闲端口。启动器只监听环回地址，按同源允许名单提供六张新增 WebP 与候选模块。自动化使用临时环回端口、合成答卷及独立浏览器存储，后端回归使用临时 SQLite 与虚拟账户。 [隔离记录](evidence/p02-r02/launcher-isolation.jsonl)

### 八项实际体验评审

| 维度 | 发现与取舍 | 复验 |
| --- | --- | --- |
| 首页与内容发现 | 旧版 390×844 的第三项顶边约 y841，只露边缘。三个相同列表可维持简洁，但大图占用首屏和入口样式雷同削弱发现。采用三个紧凑主题图文入口 | 新版第三项约 y591–731。本轮桌面、手机、平板及窄屏均可读全部入口、题量、预计用时 |
| 品牌与主题 | 旧版首页、报告和实际导出的三张图卡复用蓝色玻璃。改用暖纸和主题色，以森林、交流和生活画面区分用途，三种结果角色绘制匹配画像 | 六张新资产实际同源解码，狮子、狐狸和猫头鹰的报告或卡片均可辨认。其余九种保留名称及解释，卡片用符号 |
| 答题 | 旧版答题的手动推进和真实错误反馈值得保留，外观的统一边框和薄进度条缺少重点。保留显式动作，增强进度、焦点与选中反馈 | 选择、改答、连续点击、键盘和触屏回归通过。320×600 回到自然滚动，320×780 的导航保留粘性，末项均可触选。未答提示和退出保护保留 |
| 报告价值 | 旧版在依据之前呈现分享、保存与通图，一组三并列沟通标题分成两行并拆词。移操作区至正文之后，采用短总标题和所有结果分组 | 三种报告的独立分值、真实选择证据、局限、解释版与并列复验。沟通在 390×844 先见实际开场句，生活先回想片段，动物先给角色线索与答卷证据 |
| 分享图片 | 旧图三张的顶部 318 像素完全相同。拒绝默认显示私人结果。改用共同预览和导出绘制，主动动物角色及另外两项公共邀请各有主题 | 14 个实际下载均与当前预览位图摘要相同。核对狐狸、狮子、猫头鹰、熊回退、移动并列、12 名压力图与长中文标题。公开邀请的同主题输出不受答卷或视口影响 |
| 移动、可访问性与性能 | 检查 1440×900、768×1024、390×844、320×780。版面小屏先放正文，装饰后置 | 无检查目标产生横向溢出，常用目标最小 44 像素，键盘焦点描边可见，使用减少动态设置跑通候选路径。320 宽 84 个文字样本最低 5.52∶1。首页三个主题图文件共 245,000 字节，带原画的下载约 0.98–1.10 MB，旧图约 0.50–0.52 MB |
| 安全、隐私与恢复 | 历史实际只写摘要，旧按钮表达范围偏泛。明确本机摘要、手动保存与清除。维持环回、只读访客及资源允许名单 | 缺答、失效草稿、退出、拒绝存储、断网和资源失败都实跑。503 时无虚假下载且可返回报告；离线角色图消失但仍可读。未观察到候选向账户或商业接口写入 |
| 代码复用与存量 | 原入口、共享计分和存储机制继续使用。权重和旧结果名称兼容。完成后保存及从分享返回需恢复当前操作焦点 | 22 题、88 选项与 20 个结果名称冻结比较。新增内容和浏览器断言核对改答的真实证据、公开字段限定与焦点 |

上表比较了实际页面和交互，未以诗意文案、自动化通过或位图下载推断用户喜好。真实用户、外部 AI 同任务、真机触控、Safari、完整读屏、生产性能、生产数据与真实支付均待验证。当前环境无已配置的 HTTP 预览门户。 [对照图](evidence/p02-r02/README.md) [窄屏与短屏证据](evidence/p02-r02/edge-review.jsonl) [用户研究材料](PRODUCT.md#p02-r02-用户任务观察与替代方式对照待执行)

### 可复跑的候选测试

```sh
MQ_CANDIDATE_PHASE=3 node tests/ci/product-browser.mjs
```

需要按本库质量门配置 Playwright 与 Chromium。环境已使用 Node 22.23.5、Playwright 1.56.1 与系统 Chromium 156 运行精确版本。可选的 `MQ_CANDIDATE_EVIDENCE_DIR` 用于保存截图及下载。合成拒绝存储、断网、HTTP 503 和 Canvas 生成失败的检查保留明确例外；正常候选路径要求没有页面异常、控制台错误、非同源请求或意外服务写入。 [基线 21 项日志](evidence/p02-r02/baseline-browser.jsonl) [候选 24 项日志](evidence/p02-r02/candidate-browser.jsonl)

### 精确提交的完整回归

| 明细 | 4f54e09 基线 | 2fc64d0 候选 |
| --- | --- | --- |
| 单元测试 | 103/103 | 105/105，含新增 2 项 |
| 临时 SQLite 后端 | 22/22 | 22/22 |
| 存量游客 | 30/30 | 30/30，对应完整注册清单，桌面与移动视口各 15 |
| 账号和后台 | 本地账号联动与合成管理员均通过 | 本地账号联动与合成管理员均通过 |
| 候选浏览器 | 21/21 | 24/24，包含四尺寸 12 条主流程，14 次真实 PNG 下载 |
| 存量可靠性 | 上轮对应功能 SHA 与基线冻结源一致 | 本轮实跑 11/11，核查缺答、重复完成、焦点、改答和会话过期 |
| 锁定依赖、Prisma、脚本语法 | 通过 | 通过 |

独立体验复核另记录 26 个观察及 20 个真实下载，作为截图、并列布局与图像可读性的补充证据。它和自动化路径重合，覆盖口径分别保留。 [完整测试与运行退出码](evidence/p02-r02/integrated-regression.json) [原始回归摘要](evidence/p02-r02/regression/) [独立观察及快照校验](evidence/p02-r02/independent-observations.json)

### 评审交接

此轮从 `codex/p02-r01-product` 开始，评审差异为该基线到 `codex/p02-r02-experience`。先集中过目候选视觉、报告解释、原始下载和素材范围，再由负责人确认后续。正式主线、收费、付费墙、权益和生产开关由其各自的发布门约束。 [分支比较](https://github.com/QingShanLianJiuYu/MindQuiz/compare/codex/p02-r01-product...codex/p02-r02-experience) [负责人待签收事项](DECISIONS.md#负责人签收事项)

候选分支已成功推送。外部 GitHub 草稿 PR 的创建请求由自动审批拦截，原因涉及持久写入和既有 403 后避免重复尝试的约束。使用分支比较评审本轮候选差异。

## P02-R03 品牌、角色和首发候选验证

2026-12-01（上海时区）。冻结基线为远端 P02-R02 交付 `5da52e920514c1239c353d5c4b1b5c158fea3f19`。本轮功能受测提交为 `a3402cdce9a0c97756a1e3b58d1cb803766abab0`。Chromium 156.0.8078.79、Playwright 1.56.1。正式取证使用归档源，浏览器和 SQLite 采用独立的访客、答卷、账号和模拟订单。 [继承关系](BASELINE.md#p02-r03--继承与集成路线) · [本轮证据](evidence/p02-r03/README.md)

### 反向评审与修订依据

| 维度 | 基线与影响 | R03 判断及验收 |
| --- | --- | --- |
| 目录 | 已有三张主题图、真题量、免费与估时。390×844 能发现三项，基础布局值得保留。更多内容是否难找不能由三项推断 | 保留平铺，实测 3/5/8/30。320×600 的无图长卡曾留下约 70px 空图列，终版回收该列。已知图片加载失败保留主题色占位 |
| 品牌 | R02 方框斜线正常显示，通用轮廓与产品语义关联较弱。用户是否偏好新造型须另测 | 比较三套小尺寸轮廓，候选用寻页。核对 16px favicon 反相、双语导航、实际 PNG 及候选样式加载失败 |
| 答题及历史 | 手动推进、返回改答、错误提示、主动续答和摘要对照准确，改写状态机没有本轮需求 | 保留共享引擎和存储，实际触摸走查 320×600 末题操作，复跑历史主动保存、刷新及清除 |
| 角色及报告 | 旧版只有三张角色画像，桌面结果标题与角色图分离。旧版真实选项、具体建议和范围说明值得保留 | 12 张画像各按稳定键关联。用同一狮子答卷复核图进入首屏，390×844 纵坐标约 985→127。体积受控的移动画像与结论同排；并列可跳到准确标题再返回 |
| 沟通和生活 | 沟通会出现长标题并列。幸福来源的行动在 320×600 仍低于首屏，属可滚动完整报告 | 沟通并列全部可跳转，键盘焦点准确。保留幸福的近况与小行动，实测短屏需要滚动。具体内容价值待用户检验 |
| 分享 | R02 解码和下载真实有效，未绘制的角色只能以占位符号可见。更多角色若重试中重新绘制会造成像素变化 | 实际导出全部 12 个真实角色及公开邀请。优先导出当前已渲染的 Canvas；单角色插画失败保留同名图符，公共邀请主题图失败给重试 |
| 长期内容 | 5–8 本属候选假设。目录压力不能证明真实内容质量，旧量表存在统计、解释或权利缺口 | 用隔离旧入口验证五项，建议优先准备社交恢复与会议协作。按逐项条件准入，保留三项作为质量回退 |
| 隔离与发布 | 上轮 PR #2/#3 已含在候选历史中，正式发布五项问题继续开放 | 实测只读候选启动器和确切资产名单。回归原有隔离但保留正式数据库、实机、公共预览与授权边界 |

### 目录规模及真实角色

3 项来自实际候选。5、8、30 项用候选渲染器、带合成文字的夹具，禁用进入测试，重新加载后恢复真实三项。五个视口场景共 40 项通过。首屏完整卡片在 1440×900/768×1024/390×844/320×780/320×600 的实际 3 项场景为 3/3/3/2/1。30 项可到末卡，顺序到达用 35 次 Tab，320×600 目录高度 5670 CSS 像素。长标题、极端图片比例、真实图片失败与空态可用。模拟筛选零匹配复用空提示，未来需要查询条件和清空功能时再评审。此处为几何与键盘行为，真实找题效率待观察。 [40 个场景](evidence/p02-r03/catalog-browser.jsonl) · [压力截图及复现](evidence/p02-r03/README.md)

12 角色测试从冻结权重表独立核算固定向量，检查引擎分值、实际结果键、图像自然尺寸与 URL。Canvas 记录实际绘图素材 URL，下载核对 PNG 标头/IEND 和当时预览的字节摘要。候选报告和分享图片按 12 键覆盖，保留原有并列按实际分值呈现。角色图失败对文字与同名图符实测，通用主题图 503 给失败与返回；Canvas 编码失败可重试。首页三个 WebP 245,000 字节，12 张画像共 1,016,556 字节，九张新增共 801,336 字节。角色按报告或主动卡片需要加载，测的是编码文件大小。 [真实资产响应](evidence/p02-r03/art-a3402cd.jsonl) · [固定答卷](evidence/p02-r03/frozen-role-vectors.json)

### 本地复跑

```sh
node scripts/serve-product-candidate.mjs 5503
MQ_CANDIDATE_PHASE=3 node --experimental-default-type=module tests/ci/product-browser.mjs
node --experimental-default-type=module tests/ci/product-catalog-browser.mjs
```

本轮使用 5503，现场的 5502 已被占用。入口 `http://127.0.0.1:5503/candidate/` 与实际测试详情均返回预期内容。浏览器脚本复用质量门的 Playwright，`QA_BROWSER_DIR` 可指定其安装目录。覆盖 1440×900、768×1024、390×844、320×780、320×600。真实找题效率、真实用户、外部 AI 同题、Safari、真机、完整读屏、生产和正式性能未验证；实例仅配置 SSH，没有可授权的 HTTP 预览入口。 [候选启动器证据](evidence/p02-r03/isolation-a3402cd.jsonl) · [参与者材料](PRODUCT.md#p02-r03-可交付的参与者资料待执行)

### 精确提交的实际回归

| 回归 | 5da52e9 基线 | a3402cd 候选 |
| --- | --- | --- |
| 单元与内容 | 105/105 | 105/105 |
| SQLite 隔离后端 | 22/22 | 22/22 |
| 存量游客浏览器 | 30/30 | 30/30，实际 15 桌面加 15 手机宽度 |
| 核心可靠性 | 11/11 | 11/11 |
| 账号与合成管理员 | 均通过 | 管理员通过。真实本地账号初跑超时，原脚本原提交重跑通过 |
| 产品候选浏览器 | 24/24 | 37/37，15 条核心路径，26 次实际下载 |
| 候选目录 | 本轮新增场景 | 40/40，5 个视口各 8 个场景 |
| 锁依赖安装、Prisma、语法及启动器隔离 | 通过 | 通过，启动器 4/4 组 |

账号初跑使该次整合脚本退出 1。15 秒报价响应观察在答完八题前启动，首轮确切延时未记录。相同提交使用原脚本重跑退出 0。另一次带计时器的诊断复跑退出 0，复测观察用时 10,159 毫秒，实际请求至 200 响应用 30 毫秒。保留首次失败以跟踪此间歇现象。建议将测试观察点靠近实际触发动作，保持余额、授权和订单断言。 [原始超时](evidence/p02-r03/regression/account-browser-first-attempt.log) · [原脚本复跑](evidence/p02-r03/regression/account-browser-rerun-1.log) · [计时观测](evidence/p02-r03/regression/account-browser-timing-events.jsonl) · [汇总及退出码](evidence/p02-r03/integrated-regression.json)

回归于上海时间 20:31 完成。旧账号、后台、账务、题库和存储实现保持沿用，现有质量门新增目录测试。候选主线未作合并。已有草稿 PR 自动审批拦截仍适用，本轮交付独立远端分支和比较链接。 [评审记录](P02-R03.review.json) · [分支比较](https://github.com/QingShanLianJiuYu/MindQuiz/compare/codex/p02-r02-experience...codex/p02-r03-launch-candidate)

## P03-R01 题库扩展与账号观察窗口

2026-12-01（上海时区）。基线 `defc75f` 使用固定源重跑，四项阶段门为 `f47f873`，五项初版功能为 `f3c9666`，启动时序修复后的受测提交为 `6c428ab`。环境使用 Playwright 1.56.1、Chromium 156、Node 22.23.5。候选为环回访客，账户、数据库和订单为独立合成环境。 [提交祖先与回退](BASELINE.md#p03-r01--继承与候选分段)

### 发现、修订和实际边界

| 发现 | 修订及复核 |
| --- | --- |
| 旧社交测试把接近选择合成 E/I，部分题目混入酒局与公开发言 | 改用七个社交恢复安排、四种行为方向及对应当天可试做法。单项评分、真实四项目录、桌面和移动主路径通过后，开始团队项 |
| 旧团队测试带固定项位、权重不对称，以及选项语义和能力表述问题 | 用五种实际情境及五类等分贡献，显示位均衡轮换，按所选行为生成正文。每类都能达到最高，报告提出不同的具体协作动作 |
| 近分容易被理解成唯一结论 | 封存的独立权重文件和固定输入核对全部最高项与接近项。差 1 的唯一最高打开接近段，真正并列保留全部最高，依据逐条对照实际选择 |
| 原候选的产品和主题映射绑定在三项，旧账号测试在开始答题前就计入网络等待时间 | 由候选内容注册驱动目录、详情、报告和相关推荐，合并主题与公共卡素材声明。账号响应观察移到末题触发前，不改业务计分、付款和账号逻辑 |
| 新的社交邀请卡默认字体留下尾字 | 浏览器取证后对中等长度邀请标题做有限缩放。最终社交与团队邀请在小屏均完整显示；长标题仍换行。三项既有卡片尺寸不变 |
| 新测试怎样匹配现实情境尚无真实受试者结果 | 独立任务只验证流程、信息正确性及观察材料。心理测量效度、真机、Safari、完整读屏、生产性能及长期价值均待验证 |

### 账号专项 A/B

R03 首次失败原件已保留。旧测试在复测答题开始前创建 15 秒响应等待，题目交互占用了响应预算。P03 使用同一冻结基线、合成账户及额外 16 秒的受控停顿，因未触发请求而让旧观察窗口超时。修复仅在测试中把监听移至实际触发的末题点击前。修复后的同样停顿、三次独立进程及额外无计时观察的运行通过，保留 15 秒与原断言。三个子运行的报价等待分别为 1,183、1,228、1,269 毫秒。其外层采集曾返回 1，原因为未观察到，三个子退出码及原日志逐一核对均为 0。最终功能提交另有原样账号调用。这个结果支持修正监听时序，精确 R03 初次超时的系统调度不可确认。 [时间线汇总](evidence/p03-r01/account/account-timing-summary.json) · [旧受控事件](evidence/p03-r01/account/account-old-controlled.jsonl) · [修复受控事件](evidence/p03-r01/account/account-fixed-controlled.jsonl)

### 可复现路径与证据

```sh
node scripts/serve-product-candidate.mjs 5505
node --experimental-default-type=module --test tests/ci/quiz.test.mjs tests/ci/product-content.test.mjs tests/ci/product-expansion.test.mjs
MQ_CANDIDATE_PHASE=5 node --experimental-default-type=module tests/ci/product-browser.mjs
MQ_CANDIDATE_PHASE=5 node --experimental-default-type=module tests/ci/product-catalog-browser.mjs
```

在对应精确 SHA 运行。四项时在 `f47f873` 使用阶段 4。阶段仅选择测试的独立预期，应用的真实目录取自提交中的明确注册。原有三个样板仍使用原 ID、题目、版本和历史契约。测试覆盖 1440×900、768×1024、390×844、320×780、320×600。样板冷启动用环回地址 `http://127.0.0.1:5505/candidate/`，媒体即使 503 仍可留在目录。当前实例的访问仅环回或获准 SSH 转发。 [截图、实际 PNG 和评分证据](evidence/p03-r01/README.md)

### 390px 直达详情的首加载回归

五项初版 `f3c9666` 的全套浏览器运行在社交恢复并列用例的详情初始化检查处失败。此时视口 390px，文档与 body 的滚动宽度均为 782px。把真实候选样式响应暂时挂起可独立复现。在旧版启动中，样式链接动态加入后详情即渲染。终版从候选 HTML 头部加载布局样式，主模块在样式完成后开启详情。在相同 390×844 模拟触屏条件下，挂起字号与布局样式时文档宽度保持 390px，候选与 Start 控件尚未开启。释放现有样式后读取真实 390px 宽度并点击进入第一题。新增脚本保留原无溢出断言并覆盖该加载时序。旧入口 HTML、计分与历史协议维持原样。 [首次实际失败](evidence/p03-r01/regression/f3-candidate-first-run.log) · [旧版和终版直接对照](evidence/p03-r01/mobile-style-repro-and-fix.json) · [HTTP 顺序](evidence/p03-r01/startup-art-6c428ab.jsonl)

### 受测提交的完成结果

| 检查 | `defc75f` 三项 | `f47f873` 四项 | `6c428ab` 五项 |
| --- | --- | --- | --- |
| 单元和内容 | 105/105 | 120/120 | 138/138，33 项内容扩展测试 |
| 产品候选浏览器 | 37/37 | 49/49 | 63/63，25 条主路径，38 次实际 PNG |
| 候选目录 | 40/40 | 50/50 | 55/55，五种尺寸各五项逐项进入和返回 |
| 隔离后端 | 22/22 | 见基线、终版 | 22/22 |
| 存量游客及核心可靠性 | 30/30 和 11/11 | 见基线、终版 | 30/30 和 11/11 |
| 本地真实账号、合成管理员 | 均通过 | 账号启动时序独立复验 | 均通过 |
| 锁定依赖、Prisma、语法及隔离启动器 | 通过 | 候选启动和素材响应通过 | 通过，启动器 4/4 组 |

终版自动化各套件均返回 0，受测代码保存在独立提交。保留四项工作区试跑因跨入并行改动而出现的初始化超时，以及五项初版移动溢出的真实记录。独立五项审阅首轮把详情失败后的图片占位误设为应可见，原记录保留，修正观察条件后 24 项通过；终版受控加载进一步确认实际宽度及触控。 [各阶段日志和退出](evidence/p03-r01/integrated-regression.json) · [独立检查](evidence/p03-r01/independent-user-journeys.json) · [可保存的实际 PNG](evidence/p03-r01/download-manifest.json)

最终候选只注册五项，三项回退使用 `defc75f`。首发内容权利、真实用户研究、正式免费模式、生产数据和收费继续单列。原五项 P0 开放。沿用既有 GitHub 审批边界交付独立分支及比较。 [结构化评审](P03-R01.review.json) · [分支比较](https://github.com/QingShanLianJiuYu/MindQuiz/compare/codex/p02-r03-launch-candidate...codex/p03-r01-content-expansion)

## P03-R02 五维量表研究与回归

2026-12-01（上海时区）。冻结继承基线为 `102f802`。独立评分与题库 `41073b5`，研究初版 `6ebb2b6`，修复短屏重复触控后的受测功能提交为 `6f9d2d5`。实测使用 Node 22.23.5、Playwright 1.56.1 与本地 Chromium 156，所有答卷为合成数据。 [继承关系](BASELINE.md#p03-r02--继承与研究入口)

| 验证面向 | 查证与采取的方案 |
| --- | --- |
| 来源和使用权限 | 官方编号样表及因子键逐题一致。英文为 IPIP 公有领域题项，选择 50 题词汇因子版本。原始研究不能迁移到独立简体初译及当前施测。 [内容与使用边界](CONTENT.md) |
| 中文适配 | 逐题登记英文、简体初译、所指范围、方向与待复核理由。五级响应衡量自我描述是否符合。保留按通常情况自述，省略源样卷同龄同性别比较提示，记录为研究呈现差异。 |
| 评分与反向 | 用另行整理的官方键验证所有 50 题。逐个核对 250 个题项×响应，并验证固定上下限、中点、人工混合向量、256 组固定种子、改答、重排及拒绝无效数据。保留正式类型引擎不变。 |
| 结果解释 | 按官方顺序展示五个独立原始分，各自用固定理论范围 10–50。情绪稳定性按稳定方向计，智性／想象力的自述不用于估计智力。没有目标人群常模。 |
| 五十题体验 | 沿用单题手动推进、上一题、实答数、键盘焦点、退出确认及 50 题完整校验。独立短屏实测后收紧间距，典型题五个选项同时可见，选项仍至少 48 CSS px。 |
| 隐私与网络 | 研究时配对响应由本页计算，完成后释放原始答卷。旧历史不作为研究存储，既有数据实际保持不变。不提供登录、分享、草稿和摘要入口。追踪实际请求、URL、cookie 及本机存储调用。 |
| 结构与兼容 | 原类型计分、版本、目录、历史及分享继续沿用。研究导入由特定路径、环回地址、启用标记控制，普通目录不呈现研究。 [方案比较](DECISIONS.md#p03-r02--建立第二种评分入口) |
| 真用户范围 | 工程结果不会给出信度、效度、临床结论或发布授权。认知访谈、真实用时、测量复核、常模、真机、Safari 与完整读屏各自待验证。 |

### 保留失败与短屏修复

研究初次工作区测试已经完整作答并生成报告，脚本仍等待较早的 `dt` 节点。将断言改成实际标题语义，同时保留原始分、范围及图条核对。随后 320px 的缺答探针在上一题推进后 49ms 同位置再次触控，真实 `detail=2` 被现有防连击挡住。把缺答探针改为不同位置的独立触控，继续要求提示、留在原题和已答数不变。正式脚本另保留真实连击用例。

独立正式连续触控发现初版 320×600 的实际缺陷。第一击推进到第二题，同位置第二个 `detail=2` 真实落点变成了新选项 `BF50-02-5`，导致已答数错误升至 2。终版对研究选项也应用既有重复点击判别。相同第二击仍落在第五项，已答数保持 1，随后独立触控正常响应。普通五项原有选中逻辑保持沿用。 [初版归档实际失败](evidence/p03-r02/regression/research-real-touch-before-fix.log) · [触控原始日志](evidence/p03-r02/regression/short-touch-click-trace.log) · [最终浏览器证据](evidence/p03-r02/scale-browser.jsonl)

### 复跑入口

```sh
node scripts/serve-product-candidate.mjs 5508 --research
node --experimental-default-type=module --test tests/ci/product-scale.test.mjs
node --experimental-default-type=module tests/ci/product-scale-browser.mjs
```

终版候选的研究路径为 `http://127.0.0.1:5508/candidate/research/big-five/`。默认启动时研究路径和新增文件返回 404。现有 `/candidate/` 和五个详情的 HTTP 文档在研究开关两侧均保持一致。研究浏览器质量门单列，保持现有浏览器工作预算。当前仅环回使用，云环境门户只有 SSH。 [运行和证据索引](evidence/p03-r02/README.md)

### 精确提交的实际回归

| 回归 | `102f802` 继承基线 | `6f9d2d5` 终版 |
| --- | --- | --- |
| 单元与内容 | 138/138 | 155/155，含新增 17 项多维度测试 |
| 隔离后端、旧访客、核心可靠性 | 22/22、30/30、11/11 | 22/22、30/30、11/11，旧访客分别为 15 桌面与 15 手机宽度 |
| 账号及管理员 | 均通过 | 本机真实 Express／临时 SQLite 的合成账户及订单通过，管理员模拟响应通过 |
| 五项候选产品与目录 | 63/63、55/55 | 63/63、55/55，25 条逐题主路径，12 种动物结果与分享映射，38 次 PNG 下载 |
| 研究浏览器 | 无此入口 | 7/7，五个视口各 50 题，另有开关隔离与封面 503 回退 |
| 锁定依赖、Prisma、语法及隔离启动器 | 通过，启动器 4/4 组 | 通过，基础 4/4 组及研究资源双模式 2/2 |

终版冻结快照的整合继承用例于上海时间 21:59:02 收齐。初版 `6ebb2b6` 的产品与目录回归返回 0，研究浏览器返回 1，实测短屏跨题误选。终版研究、产品、目录进程均返回 0，独立短屏同动作复验返回 0。另保留初始脚本路径拼写失败记录。研究页运行记录的 API、存储修改、控制台消息和下载均为 0。 [全部退出及原始记录](evidence/p03-r02/integrated-regression.json) · [38 次旧候选 PNG 字节清单](evidence/p03-r02/inherited-png-manifest.json) · [评审记录](P03-R02.review.json)

## V2 接管与发布准备

2026-12-02（上海时区）将远端 `07a1718` 冻结在隔离 Git 快照，以 Node 22.23.5、Playwright 1.56.1、Chromium 156 复验。155 单元、22 API、30 游客、11 可靠性、63 候选、55 目录、7 大五、真实本机合成账户与合成管理员均通过。12 个实测子进程均退出 0。保留普通候选的 38 次实际下载结论。 [精确基线实测](evidence/mq-v2/takeover/07a1718-verification.json) · [原始退出](evidence/mq-v2/takeover/07a1718-exits.jsonl) · [继承关系](evidence/mq-v2/takeover/refs.json)

发布范围工作 `5a0371f` 用显式 17 项首页文件暂存到新目录。4 项单测及 5 条旧游客代表路径通过，首页和主模块请求 200，本次范围外的 9 个路径在暂存服务返回 404。管理员与充值按声明的文件组合各自测试，暂存工具未接入实际部署。 [实测 HTTP、命令和文件](evidence/mq-v2/public-staging/summary.json) · [暂存说明](../deploy/points-system-deploy.md#nginx-与公开文件)

SQLite 演练用两个真实迁移、合成账本和带 WAL 的临时数据库，在线备份后恢复出备份时余额 80，源库保留备份后余额 85。实际环回健康检查和 Prisma 查询通过。精确 `5a0371f` 归档的默认缓存安装退出 254，改用工作区缓存后安装成功。首次恢复子进程的 schema engine 空错误退出 1。随后从归档根目录运行并启用 schema engine 诊断，实测退出 0，原错误未提供更具体原因。 [演练说明](evidence/mq-v2/restore/README.md) · [精确复验与原失败](evidence/mq-v2/restore/exact-5a0371f.json)

## P03-R03 独立正误和故障恢复

冻结实现 `a0d07ca` 完成五种视口的全部 16 题。独立内容按无键题库与原图数据推导，再核查运行题库。正误新增单测 12/12，含 64 个题项／选项映射、未完成、跨题、重放、全对、全错、分类汇总与舍入。浏览器逐题查真实选择与解析，物理键盘和模拟触控覆盖改答、缺答、连点、退出、返回及资源异常。 [原始题键](evidence/p03-r03/independent-key.json) · [截图与失败记录](evidence/p03-r03/README.md)

初版资源 503 的选择器能够找到提示，但是短屏初始位置不在视口内。`a0f7579` 给专用恢复页、可见焦点、刷新和返回目录。两种手机尺寸独立实跑，320×600 标题从 y≈48 开始，两个操作均在首屏。 [独立前后对照](evidence/p03-r03/bootstrap-before-after.json) · [冻结的候选浏览器](evidence/p03-r03/logic-browser.jsonl)

最终 `a0f7579` 的 14 个独立回归进程于 2026-12-02 上海时间 00:40:50 全部完成并退出 0。167 单元、4 发布文件、22 API、30 游客、11 可靠性、63 产品、55 目录及两个研究入口各 7 项浏览器。实际本机账号和合成管理员通过。五项产品保留 12 种动物结果和 38 次真实 PNG 下载。初版的全量结果独立留存。 [初版精确回归](evidence/p03-r03/initial-regression.json) · [终版精确回归](evidence/p03-r03/final-regression.json) · [原始退出码](evidence/p03-r03/final-exits.jsonl) · [评审](P03-R03.review.json)

当前 Playwright WebKit 未安装，依赖检查见七个未满足的系统包。Safari、实体手机及完整读屏按独立环境验收。 [WebKit 环境](evidence/mq-v2/compatibility/dependency-inventory.jsonl)

### 并行存量审计

`a0f7579` 的 `js/data.js` 和 `js/tests.js` 已核对。对决策与思维两套旧题的全部合法位置向量，独立加总及旧引擎交叉验证共 4,096 / 4,096 组一致。审计命令在实际工作区重新运行并与独立原始结果逐字节相同。候选交互及正式文案另验。 [逐题对照](evidence/p03-r07/decision-audit/README.md) · [实际结果](evidence/p03-r07/decision-audit/mechanical-evidence.json)

## P03-R04 独立顺序复原

`1f4a111` 冻结浏览器 7/7，包括 5 个视口各完整 5 轮、独立开关和模块 503 短屏恢复。最终全量于 2026-12-02 上海时间 00:58:58 收齐，15 个进程退出 0。180 单元含新增记忆 13 项，另有 4 发布文件、22 API、30 游客、11 可靠性、63 产品、55 目录和 3 个研究入口各 7 项。真实本机账号和合成管理员通过，保留 38 次实际 PNG。 [五视口](evidence/p03-r04/README.md) · [全部回归](evidence/p03-r04/final-regression.json) · [退出码](evidence/p03-r04/final-exits.jsonl) · [结构化评审](P03-R04.review.json)

用固定数字走全对、全错、错序和重复位。平板与短屏复现 1/111，通过真实触控缩小跨阶段保护范围，再实测相同坐标屏蔽与正常数字连续输入。单独的真导航和缓存夹具验退出清除，`visibilitychange` 以明确的合成事件验证，因为当前 Chrome 标签切换和最小化均未发生 trusted hidden。 [独立前后对照](evidence/p03-r04/independent/independent-review-summary.json)

## P03-R05 职业活动原始分

`3486afe` 在 2026-12-02 上海时间 01:13:01 完成精确全量，16 个进程退出 0。191 单元含新增 11，另有 4 发布文件、22 API、30 游客、11 核心可靠性、63 活动产品、55 目录、既有三个研究各 7，职业兴趣 6。真实隔离账号与合成管理员通过，实际下载 38 张 PNG。五视口独立作答 18 题，含各 3、9、15 分及手算混合 4、6、8、11、13、15。原大五介绍和报告精确相同。 [截图和来源](evidence/p03-r05/README.md) · [全量](evidence/p03-r05/final-regression.json) · [真实退出码](evidence/p03-r05/final-exits.jsonl)

## P03-R06 同设备轮流与授权

`e30423e` 于上海时间 01:33:08 完成冻结全量，17 个隔离进程退出 0。通过 207 单元（新增 16）、4 发布文件、22 API、30 游客、11 可靠性、63 产品、55 目录，四个研究各 7、职业 6，隔离账号与管理员，38 张实际 PNG。旧版标准套件仍保留其实际通过结果。独立补充测试发现同点原生单选误填，因此验收使用修正提交。终版同点清零并保留有意输入，五视口、空闲清理、撤回及实际导航清除另有证据。 [证据](evidence/p03-r06/README.md) · [全量](evidence/p03-r06/final-regression.json) · [退出码](evidence/p03-r06/final-exits.jsonl)

## P03-R07 决策候选与存量专项

`5562516` 于上海时间 01:49:19 完成 18 个冻结进程，全部退出 0。207 单元、4 发布文件、22 API、30 游客、11 可靠性、63 产品（38 次实际 PNG）、55 目录、四套研究各 7、职业和决策各 6，运行了实际隔离账号和合成管理员。决策五视口及四分支、旧路径和另行 503 故障回退通过。 [分支与对照](evidence/p03-r07/checklist/README.md) · [全量](evidence/p03-r07/checklist/final-regression.json) · [原始退出](evidence/p03-r07/checklist/final-exits.jsonl) · [结构化评审](P03-R07.review.json)

同文决策对照从冻结 `0ee77fa` 内容直接读取 26 个字段，两种呈现逐项一致。实跑桌面键盘、320×600 触控和无脚本三条均通过，并在新临时目录复跑。记录四项的滚动距离，真实理解、完成时间与使用价值等待受批对照观察。 [视口截图及复现](evidence/p03-r07/checklist/equivalent-control/README.md) · [重新运行](evidence/p03-r07/checklist/equivalent-control/replay.jsonl)

一字修正 `ce877f6` 由相同题库及引擎全枚举 16,384 组并对照旧访客、旧历史和实际下载。后续冻结 `c5fdc5a` 增加了候选元信息过滤及旧圆环动画上限，各自有定向前后证据。实际发布范围仍需签收。 [错字证据](evidence/p03-r07/life-copy/README.md) · [元信息](evidence/p03-r07/metadata/README.md) · [圆环](evidence/p03-r07/animation/README.md)

从 `1b55a5d` 读取人生电影 Q2、Q3 的八个实际映射。五组独立相加与旧引擎结果相符，确认修改题意需要显式版本。另有五条原创镜头提示通过匿名独立校阅和文本对照，保留纸面稿。 [两题复核及复现](evidence/p03-r07/life-q2q3/README.md) · [五组合成答卷](evidence/p03-r07/life-q2q3/frozen-check.json)

## P03-R08 内容合同与继承回归

`c5fdc5a` 于上海时间 02:03:18 完成 20 个冻结进程，全部退出 0。217 单元、4 发布文件、22 API、30 游客、11 可靠性、63 产品（38 次实际 PNG）、55 目录、六项研究、5 条启动复原、分离的实际账号和合成管理员，以及离线登记 41 条。摘要保护在既有正常浏览器保存流程通过。 [全量](evidence/p03-r08/final/final-regression.json) · [退出码](evidence/p03-r08/final/final-exits.jsonl) · [登记实产](evidence/p03-r08/final/content-registry.json) · [结构化评审](P03-R08.review.json)

## P04-R06 量表焦点与 P05 制品实验

独立键盘审查复现关闭来源详情后的焦点泄漏。`fc8a0c7` 在 02:15:48 完成 21 个冻结进程，全部退出 0，含四条真实 Chromium。临时 Debian 运行的 WebKit 26.0 通过 16 条代表性路径和六条量表焦点。Safari、实体移动设备及完整读屏仍待验证。 [焦点](evidence/mq-v2/research-focus/README.md) · [全量](evidence/mq-v2/research-focus/final/final-regression.json) · [WebKit 取证](evidence/mq-v2/compatibility/webkit/README.md)

独立的 32 文件制品在环回通过 70 条 HTTP、10 次五项实际流程、62 条适配继承回归。旧数据、管理、支付和研究资源都在该制品范围外。源代码形状锁定的投影用于验证可行性，迁移会逐步移出共用职责。现有默认制品及生产边界另行验收。 [实验和复现](evidence/mq-v2/candidate-closure/README.md) · [导入边界](evidence/mq-v2/candidate-architecture/README.md)

独立 WebKit 触控复验发现 P03-R06 同点重复会替用户选择单选项。`602489d` 的 WebKit 精确八条及 Chromium 七条通过。`b6bb64e` 抽出共用模态框，新增旧发布白名单的一处文件。02:27:11 完成 21 个冻结进程，全部退出 0，38 次精品 PNG 与此前候选逐字节一致。 [连触](evidence/p03-r06/webkit-consent/README.md) · [模态职责](evidence/mq-v2/modal-slice/README.md) · [完整继承](evidence/mq-v2/modal-slice/final/final-regression.json)

复用真实模态模块的 33 文件制品再次在环回通过 70 HTTP、10 次实际五项流程和两种宽度的焦点、关窗时序。旧默认制品为独立 18 文件。两套的静态 JS 只共享答题引擎与模态模块。 [复跑和源哈希](evidence/mq-v2/candidate-closure-modal/README.md)

`6ecf3bd` 含旧锁定页和旧完整报告说明。两组各五个实际场景定向通过。精确继承 20/21，旧界面首次键盘开始超时。保留错误及复现。两次匿名更新在旧归档均导致目录或模态返回失焦，`8adbf7f` 保持实际控件，前后独立对照通过。 [报告](evidence/p03-r07/full-report/README.md) · [原失败](evidence/p03-r07/full-report/inherited-initial/exits.jsonl) · [焦点](evidence/mq-v2/catalog-focus/README.md)

`cce38ef` 两精确浏览器归档五条通过，有十二个原分、锁定范围及旧实际下载字节对照。`fbb5324` 02:53:14 完成全部 21 个进程，223 单元、4 发布文件、22 API、30 旧游客、13 可靠性、63 精品、55 目录、六个研究及合计 38 份实际精品 PNG 与基准字节一致。独立 30 套合计 1,943,817 个合法完整作答的旧引擎合约完全一致，唯一改变的通用说明逐组对应真实最高项。 [精确全量](evidence/mq-v2/attempt-slice/final/final-regression.json) · [原分](evidence/p03-r07/raw-points/README.md) · [全组合](evidence/p03-r07/exhaustive-compatibility/README.md)

34 文件精品制品的第二次复用同时提供真实作答和模态模块。70 HTTP、10 条完整路径、独立焦点和竞态两条及旧暂存四项通过，276 次浏览器请求均为同源 GET。默认旧版 19 文件，两制品 JS 只共享计分、作答和模态模块。 [复验及源码证明](evidence/mq-v2/candidate-closure-attempt/README.md)

`0ee77fa` 于上海时间 03:10:29 完成 22 个精确进程，全部退出 0。223 单元、4 发布文件、22 API、30 旧游客、13 可靠性、63 精品、55 目录、六项研究、五条账户作用域及实际隔离账号和合成管理员通过。38 份实际精品 PNG 与接管基准字节一致。浏览器区分真实导航重新加载与持续会话的事件夹具。独立 35 文件制品完成 70 条 HTTP 和十条实际答题。 [账户作用域](evidence/mq-v2/auth-isolation/README.md) · [路由与真 503](evidence/mq-v2/candidate-route/README.md) · [全量](evidence/mq-v2/candidate-route/final/final-regression.json) · [退出](evidence/mq-v2/candidate-route/final/final-exits.jsonl) · [清单](evidence/mq-v2/candidate-route/final/verified-manifest.json)

`1b55a5d` 于上海时间 03:21:43 完成 22 个精确进程，全部退出 0。223 单元、4 发布文件、22 API、30 旧游客、13 可靠性、63 精品、38 次实际 PNG、55 目录、六项研究、五条账户作用域、实际隔离账号和合成管理员通过。精确四条历史路径和一条研究边界通过，三条独立交互验证重新进入后点击次数、拒绝清除和历史范围。36 文件独立制品完成 70 条 HTTP 和十条完整旅程，旧默认 19 文件另验。 [本机历史与归档](evidence/mq-v2/candidate-history/README.md) · [全量](evidence/mq-v2/candidate-history/final/final-regression.json) · [退出](evidence/mq-v2/candidate-history/final/final-exits.jsonl)

分享补充夹具在同一 `1b55a5d` 上用原生剪贴板、PNG 编码和可控完成时序复现三项。`a1cfb5e` 修订由 Chromium 和 WebKit 独立通过 16 条，守卫与独立制品各通过七条。37 文件制品完成 70 条 HTTP 和十次完整旅程。精确版本于上海时间 03:36:56 完成全部 22 个进程，都退出 0。精品 64 条，38 个既有 PNG 与此前精确版逐字节一致，追加用例另验证两个真实邀请 PNG 与预览相同。 [基线、独立与制品证据](evidence/mq-v2/share-visit/README.md) · [精确全量](evidence/mq-v2/share-visit/final/final-regression.json)

## P04-R05 台账显示和运维口径

`7858a43` 精确解包并选择管理端文件，完成真实迁移、合成登录以及扣积分和审批的端到端复核。八个 JSON 聚合字段保持原值。匿名与普通账号分别被拒绝。另行恢复样本读取快照的 80 分、两笔流水，源库快照后为 85 分、三笔。 [管理端、合成证据与恢复](evidence/mq-v2/ops-metrics/README.md)

独立 320px 和 390px 读取 `e8964f7` 及 `489d546` 的精确管理端文件。日期说明对比超过 9.5∶1，四张卡和两视口共八处辅助文字为 5.484∶1。标签完整，无横向溢出。合成订单验证服务器上海零点与 UTC 日期的差异。 [日期说明](evidence/mq-v2/ops-metrics/mobile-contrast.json) · [指标卡](evidence/mq-v2/ops-metrics/card-contrast.json)

## P04-R06 候选首次静态依赖

`194bb26` 在真实 Chromium 通过 26 条对照和六条独立启动检查，包含静态 `/js/data.js` 503、焦点、隐藏旧入口、触控刷新和第一个决策。旧版挂起关键 CSS 时两视口没有首次绘制，新局部首屏在相同条件可见。独立 WebKit 五条指向同一运行源码，旧静态包四项白名单及全部 19 文件的字节一致另验。 [失败与恢复](evidence/mq-v2/initial-bootstrap/README.md)

含相同启动源码的 `400a979` 于上海时间 03:46:42 完成 22 个进程，全部退出 0。新增启动为六条，六项研究、五条账户作用域、64 条精品、55 目录、38 份旧精品 PNG 和独立账号等继承范围继续通过。 [真实回归](evidence/mq-v2/initial-bootstrap/final/final-regression.json) · [退出码](evidence/mq-v2/initial-bootstrap/final/final-exits.jsonl) · [校验清单](evidence/mq-v2/initial-bootstrap/final/verified-manifest.json)

## P04-R04 管理导航和退出

`400a979` 从精确归档验证三种宽度的原生按键和触控，合成拒绝后可重试并且没有双发退出。真实本机 SQLite 和 Chromium 在 320px、1280px 登录管理员、读取订单列表、调用实际退出并返回成功。当前浏览器的会话和管理权限随之被拒绝，普通账号为 403。组合 22 个进程已通过。 [窄屏、权限与真实退出](evidence/mq-v2/admin-navigation/README.md)

`6efc834` 的精确管理端文件在 Chromium 两种强制色彩下保持已选面板的 3px 系统色标记和独立键盘焦点。初始测试显示 `400a979` 的渐变和阴影被强制替换，以致离开焦点无法区分。 [两种色彩及精确文件](evidence/mq-v2/admin-navigation/forced-colors.json)

Linux WebKit 26 独立通过真实本机登录、窄屏触控退出及后续权限复验。`72cb74f` 把真实按键后首次取样的焦点轮廓从 0px 提高到 2px，持续采样和稳定截图均通过。同一版本 Chromium 两种强制色彩复验通过，上海时间 03:55:55 完成精确 22 个进程，全部退出 0。默认 19 文件逐字节等于 `400a979`，明选管理端时仅 `admin.html` 改变。 [实际操作与取样](evidence/mq-v2/admin-navigation/README.md) · [精确全量](evidence/mq-v2/admin-navigation/final/final-regression.json)

## P05 精品报告呈现

`c3bb1db` 在两个视口和四种守卫／独立运行方式对照单结果、三项并列、分享返回及主动保存，16 条通过。独立 WebKit 两条另验三项键盘跳转以及关闭后不受旧剪贴板回调影响。38 文件本地制品通过 70 条 HTTP 和十条完整旅程。旧默认仍为 19。上海时间 04:05:28 完成 22 个精确进程，全部退出 0。包含 223 单元、4 发布文件、22 API、30 旧游客、13 可靠性、64 精品、55 目录、六项研究、六条启动、五条账户作用域及实际本机账号。38 份既有精品 PNG 与前一精确版字节一致。 [报告及制品](evidence/mq-v2/candidate-report/README.md) · [精确全量](evidence/mq-v2/candidate-report/final/final-regression.json)

38 文件实验制品从干净远端 Git 克隆和另一归档实跑两次。每次只读取固定的源码、六份构建补丁、既有校验器和两份壳，输出同一清单，70 条 HTTP、十条流程及两个焦点竞态通过。历史脚本固定到早期输入的失败保留。 [重建命令和数据](evidence/mq-v2/candidate-report/README.md#从干净克隆复建)

## P05 白名单上的旧站 CI

此前完整归档的旧站浏览器使用继承的整目录夹具，另有实际默认暂存范围和首页冒烟。`1991daf` 将旧站工作流直接切到现有白名单，并显式包含管理端。21 文件上的指定 404、30 游客、13 可靠性和管理端均记录通过。环境切换造成外层 Bash 退出码缺失，定向管理冒烟独立退出 0。GitHub Actions 仍未触发。 [范围及实际步骤](evidence/mq-v2/ci-public-stage/README.md) · [最后通过日志和限制](evidence/mq-v2/ci-public-stage/result.json)

## RC01 独立精品构建

工作从 `890faad` 继续。本地与远端 SHA 相同，工作区无未提交内容。`890faad` 的旧站 21 文件工作流 Bash 原样提取，上海时间 10:18 至 10:26 完整执行，30 游客、13 可靠性、1 管理均通过，外层退出 0。使用隔离的系统 Chromium 和声明的工具路径。GitHub 托管运行另行记录。 [源与命令](RC01.md) · [完整退出与序列](evidence/rc01/legacy-workflow/verified.json) · [原始日志](evidence/rc01/legacy-workflow/browser-step.stdout)

`6ca3d1f` 从两份远端干净克隆分别锁定安装和构建。46 个实体文件逐字节一致，含 45 个校验文件、17 个可达模块和 7 个独立 HTML。构建与实际 HTTP 检查 11 项，外层退出 0。 [构建对照](evidence/rc01/build/reproducibility.json) · [原始测试](evidence/rc01/build/packaging-tests.tap) · [清单](evidence/rc01/build/artifact-manifest.json)

精确同一制品通过 23 条 Chromium 检查，其中五项各有桌面和手机完整流程。记录实际 PNG 下载、修改答案、刷新、错误输入、历史和恢复。观测 1,196 个请求，均遵守请求合同，含一条明确测试的 404。旧守卫入口单独通过 64 条，两个进程均退出 0。 [原始范围与截图索引](evidence/rc01/browser/browser-evidence-summary.json) · [手机报告](evidence/rc01/browser/standalone/screens/spirit-animal-phone-report.png) · [样式加载中的首屏](evidence/rc01/browser/standalone/screens/release-critical-style-pending-320.png)

独立隐私复验确认五项从源文件进入制品、主动保存范围、邀请地址及排除项。旧默认暂存 19 文件字节一致，合成账号和隔离 SQLite 继续通过。实际普通静态服务重启和版本切换通过 6 条，故障样本缺文件时校验按合同退出 1。 [隐私](evidence/rc01/privacy/privacy.jsonl) · [来源清册](evidence/rc01/privacy/content-provenance.json) · [模拟发布](evidence/rc01/mock-deploy/mock-deploy-summary.json) · [结构化评审](RC01.review.json)

## RC02 产品任务回归

`c5ea6e4` 中，报告和本机摘要的原生版本详情进入共用键盘焦点范围。旧制品同一断言退出 1，焦点实际跳到底部「返回目录」。修订后的独立与守卫三视口各通过 3 条，Linux WebKit 独立另通过 3 条，研究焦点四条及独立制品全量 23 条均退出 0。独立取证为桌面、平板与模拟触控。 [过程退出](evidence/rc02/report-version-focus/processes.json) · [修复前](evidence/rc02/report-version-focus/before-mobile.png) · [修复后](evidence/rc02/report-version-focus/after-mobile.png)

`264428e` 的沟通报告区分主分与辅分，并列按总分说明。保存前提示和摘要页覆盖真实字段。原有表述的两条定向失败已保留。22 条内容与存储测试及 23 条独立浏览器检查实际退出 0。本轮主动保存的沟通报告为解释 v2，原题库和计分版本继续复用。常设部署演练六条也退出 0，记录真实缺文件、原端口恢复与版本切换。 [真实退出](evidence/rc02/report-evidence/processes.json) · [辅分截图](evidence/rc02/report-evidence/after-copy-only-mobile.png) · [部署演练](evidence/rc01/mock-deploy/portable-264428e.jsonl)

`e831192` 复核实际注册定义和素材引用。在源文件或制品里分别放入五类错误，构建与验证皆按同一合同拒绝。21 条构建、HTTP 及原发布暂存检查退出 0，正常制品与 `264428e` 逐字节相同。 [负例和结构化记录](evidence/rc02/build-contract/independent-receipt.json) · [实际退出](evidence/rc02/build-contract/processes.json)

`b4f58cf` 校正直达详情关闭的键盘落点，也恢复冷启动时本机历史和隐私段落。Chromium 的实际直达在桌面及 320px 返回可见目录标题，下一次 Tab 到首项。由目录卡进入再关闭仍回到原卡。新版独立制品覆盖 25 条并退出 0。真实 Back 与 Forward 保留已明示的草稿选择，未开启时不保存草稿。 [焦点对照](evidence/rc02/detail-navigation/return-focus-proof.json) · [冷启动对照](evidence/rc02/detail-navigation/anchor-audit-after.json) · [实际退出](evidence/rc02/detail-navigation/processes.json)

### 托管 CI 的真实耗时及分组

`6ca3d1f` 的 GitHub Actions 中，独立制品、评分、隔离 API 和研究作业均成功。原组合浏览器作业的 21 文件旧站步骤托管成功，耗时 8 分 32 秒，依赖安装耗时 3 分 36 秒。守卫及目录步骤也成功，合成账号执行到 15 秒时被组合任务的 15 分钟总上限取消，整组结论为 `cancelled`。`3d63be9` 按实际耗时把旧站与守卫及合成账号分组，留存原 Bash 和全部断言。 [已完成的运行](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/46795549979) · [退出及时间口径](evidence/rc01/remote-ci/46795549979-legacy-timing.json)

`457c075` 显式返回后复用真实目录条目。原制品的新增断言退出 1，第一次 Back 仍停留目录。修订的真实 Chromium 独立路径 14 条和 Linux WebKit 6 条通过，含直接分享、从目录刷新详情、本机草稿、相关测试及片段滚动。独立窄屏分享与报告另有跨引擎 6 条。原生 SQLite 引擎首次在本机初始化失败，改用已锁定适配后合成 API 22 项和真实账户浏览器均退出 0。 [历史证据](evidence/rc02/browser-history/receipt.json) · [本机进程和账号](evidence/rc02/integrated-457c075/processes.json) · [窄屏复核](evidence/rc02/independent-457c/chromium.json)

`b4236e6` 在 320×600 实际扣留关键样式时将完整品牌留在一行，原版本新断言退出 1。当前独立制品全量 26 条通过。`adfe548` 同时复验逻辑挑战已登记的用途说明，七条实际研究浏览器与十二条正确性测试退出 0。逻辑资源仍出现在明示选择的研究入口。两份最新干净克隆的 46 实体文件逐字节相同，逻辑说明修订前后的五项制品完全相同。 [加载对照](evidence/rc02/boot-wordmark/after-mobile.png) · [研究对照](evidence/rc02/logic-use-boundary/actual-trace.jsonl) · [独立复验和命令](evidence/rc02/delivery-adfe548/processes.json)

分拆后的 `457c075`、`adfe548` 托管作业各六项成功，两个旧组合的真实取消状态另存。 `0b520de` 之后单独增加真实 WebKit HTTP 恢复用例。 [首轮分拆](evidence/rc01/remote-ci/46797887166-completed.json) · [后续分拆](evidence/rc01/remote-ci/46798506918-completed.json)

`adfe548` 在 Linux WebKit 26 上原生刷新、程序刷新及浏览器刷新都发出第二份文档请求但沿用失败的预加载。`0b520de` 实际扣留样式，首屏仍可读，同一触控刷新使服务器记录样式 `503→200` 和目录五项。精确本机新回归退出 0，基线退出 1。独立四组实际故障还包括品牌样式、入口模块和启动模块，从直达页恢复仍带原始合成查询。最新功能源码的干净构建逐字节一致，独立 Chromium 26 条、保护合同 21 条及静态演练 6 条均退出 0。 [WebKit 前后](evidence/rc02/webkit-retry/independent-receipt.json) · [原始回归](evidence/rc02/webkit-retry/exact-webkit.jsonl) · [精确受测](evidence/rc02/delivery-0b520de/processes.json)

`0b520de` 的 GitHub Actions 六项均成功，真实 WebKit 恢复新增步骤通过。`gh run watch 46800086384 --exit-status` 退出 0。最终制品的实际移动下载样本 348,691 字节，原文件经 PNG 解码匹配同一合成答卷的 960×614 下载记录。 [托管六项](evidence/rc01/remote-ci/46800086384-completed.json) · [真实下载](evidence/rc02/delivery-0b520de/share-downloaded-mobile.png) · [本机和托管的命令退出](evidence/rc02/delivery-0b520de/processes.json)

## V2.8 RC03 网页邀请与可追溯体验包

在精确开工提交 `bfd75ff` 的守卫与独立制品实际复制，剪贴板写入环回地址，界面显示复制成功。新合同在基线退出 1。`8d665ac` 的精确归档重新构建后，31 条 Chromium 检查、22 项制品合同测试外层退出 0。覆盖未配置 HTTPS、环回、验收地址不匹配、合成公开地址、真实剪贴板许可拒绝、手动选择、当前视图较旧回调、重新开启及实际 PNG。 [基线](evidence/rc03/share/baseline-loopback.json) · [精确命令与退出](evidence/rc03/share/processes.json) · [合成公开地址手动复制](evidence/rc03/share/manual-link-fixture.png)

`d8b3184` 从远端干净检出完成 Node 22 锁定安装、独立复建和 46 个文件逐字节比对。实际生成内部五项 tar.gz，解包后独立收据相同。7 项复核覆盖正确提交、另一真实提交、缺失及篡改、内部哈希自洽但来自脏源码、清单字节改变、配置地址错配。 [制品与收据](evidence/rc03/provenance/processes.json) · [负向用例](evidence/rc03/provenance/tests.tap)

隔离 Nginx 1.26.3 验收覆盖 45 文件及 12 条路由、缓存条件响应、同 URL 切换回滚、320×600 首屏遇到模块 404 后真实恢复。实际合成 TLS 复制规范详情并打开；默认运行只提供卡片。两次运行及服务进程退出 0。 [Nginx 默认](evidence/rc03/nginx/default.jsonl) · [Nginx 合成 TLS](evidence/rc03/nginx/configured.jsonl)

## RC04 真实七项与两种练习

`c56a988` 的精确归档中，逻辑与记忆守卫浏览器各七条，新计分回归 25 项，全部退出 0。保持原题库与答案。两种报告首屏均可到首处差异或首个结果并展开解释。独立七项的合成桌面／短屏 Chromium 和 Linux WebKit 各七条退出 0。覆盖 16 道逻辑题、5 轮记忆、焦点、结果解读、重置、无存储变更和 19 个排除路径。首次断言把此前目录加载的存储模块误计作练习请求，原记录保留。按实际练习文档请求定分界后的复验仍检查完整练习请求和存储边界。 [守卫逻辑](evidence/rc04/practice/guarded-logic-c56a988.jsonl) · [独立 Chromium](evidence/rc04/seven/chromium.jsonl) · [独立 WebKit](evidence/rc04/seven/webkit.jsonl)

## RC05 原创内容的隔离试作

旧库从当前源码重新枚举 30 项、199 题、802 选项，保留位置和权重矩阵结果。两项隔离候选复用品牌、无登录及当前会话。短屏真实点按最初暴露从结果返回说明的误拦截，改为仅防止覆盖后同点双触误露原文。最终桌面键盘、390px 与 320px 触控的两个练习和隔离允许列表全部通过。学习核对以合成输入分别取得 1／2 和 2／2，说明正确项和所选错项理由。压力候选两种观点使用同一作者材料并验无存储。五项和七项均拒绝试作资源及入口。 [旧库复核](evidence/rc05/legacy-bank/audit.json) · [真实浏览器](evidence/rc05/practice/browser.jsonl) · [原短屏失败](evidence/rc05/practice/touch-red.stderr)

## RC06 真实目录导航与退出确认

桌面和短屏的 Chromium 与 Linux WebKit 在五项及七项候选复核真实返回。答题退出确认开启时，旧版浏览器返回后仍覆盖目录，前进也遮挡新详情。新条件在旧制品实际退出 1。修订使离开路线的确认清除，保留焦点、合法显式退出和原草稿值。七项目录可用 Tab 到达两个入口，用键盘打开逻辑，用触控打开记忆，两者的标题均获得焦点。 [原始前后](evidence/rc06/base-chromium.json) · [独立 WebKit](evidence/rc06/fixed-webkit.json) · [精确独立复验](evidence/rc06/exact-ceffbde.json) · [七项发现](evidence/rc06/seven-discovery.json)

`ceffbde` 的精确本机全量通过。该提交托管研究作业在等待非必需站标响应时退出 1。`1b9c86a` 修订后，选定站标仍须通过 HTTP、类型和 HTML 引用检查。两组实际 Chromium 对照中，本机 156 各有一次站标请求，托管 141 各无请求，两者均通过三种视口、两个练习与隔离边界。 [本机旧版本回归](evidence/v28/final/ceffbde-local-processes.json) · [托管原失败](evidence/v28/final/ceffbde-hosted-research-failure.log) · [托管修复通过](evidence/v28/final/1b9c86a-hosted-practice.log)

`4430645` 为目录开场补上已有标题对应的区域名称。实际角色定位回归在旧制品退出 1。新候选在 320×600 与 1440×900 均可定位区域，首个 Tab 仍到「跳到测试」，两组配对截图像素一致。axe 八个取样无自动规则违规，箭头装饰对比项仍由工具标为人工检查。完整辅助技术和真实设备待 MQD-017。 [原断言](evidence/rc06/landmark/baseline.log) · [语义前后](evidence/rc06/landmark/paired-catalog.jsonl) · [画面比对](evidence/rc06/landmark/paired-visual.json) · [axe 样本](evidence/rc06/landmark/candidate-axe.json)

`4430645` 的远端干净克隆中，五项独立浏览器 32 条，七项 Chromium 与 Linux WebKit 各七条，原创练习七条，发行与内部边界单元 24 条，来源验证七条，均退出 0。默认 Nginx、本机合成 TLS 和静态包解包也通过。最新托管制品与本机收据的 SHA、Git 树、依赖和 46 文件摘要一致。 [实际命令及退出](evidence/v28/final/processes.json) · [本机源码收据](evidence/v28/final/provenance-local.json) · [托管源码收据](evidence/v28/final/provenance-hosted.json)

320×600 Chromium 的环回性能抽样使用冷缓存、150ms 延迟、1.6Mbps 下载及 4 倍 CPU 降速。目录和沟通详情各跑三次，首次内容绘制为 416–444ms，目录卡片或开始按钮可见为 2.13–2.20 秒。该候选总请求 27 条，资源响应约 539kB，含 374kB 的五张封面。抽样仅反映该模拟配置，正式网络和手机另验。 [六次原始记录](evidence/v28/final/performance-sample.json)

五项包解包后的实际 CLI、七项以及两个原创单项的环回启动均返回 200，排除路径返回 404，四个服务正常退出。`4430645` 的 GitHub Actions 六个作业通过，包含旧站、守卫与实际合成账号、独立构建及 Nginx、隔离研究、计分和 SQLite API。监控进程退出 0。早期失败和测试修订的完整托管状态各自保留。 [实际启动](evidence/v28/final/local-launch.txt) · [最终六项](evidence/v28/final/46877543760.json) · [托管监控命令与退出](evidence/v28/final/hosted-monitor.json)

## V2.9 · 从实际七项到九项扩展

开工 `36333e4`，七项内部制品运行五项各桌面和手机全程，另测逻辑和记忆。临时脚本首次遗漏监听的制品清单，补齐后五项完整旅程和异常用例通过。目录在 375、768、1280 像素重新查看。 [精确基线及失败](evidence/rc07/baseline/README.md)

`e1a6de0` 统一内部目录。Chromium 和 Linux WebKit 各七条，制品合同 19 条通过，五项全文件与前功能版逐字节一致。练习区域名、内容类别、真题量和封面有永久断言。 [目录复验](evidence/rc07/catalog)

`0cefa4b` 从实际详情、答题和记忆返回验证两个浏览器各八条聚焦用例。历史摘要用新名称关闭后焦点回原条目。首轮测试在离场动画完成前读焦点，等实际关闭后五项 32 条通过。 [独立导航与原失败](evidence/rc07/navigation)

`95f38db` 逻辑及记忆各七条，计分 25 项通过。同一混合答卷为逻辑 4/16 与记忆 13/20。逻辑可筛到 12 道错题，记忆指出重复数字轮的第 3、4 位。满位后键盘从 12 个 Tab 降为 3 个，删除后重新可选数字。 [报告与评分](evidence/rc07/cognition)

`1e134ee` 学习与日常应对原独立用例七条，扩展 Chromium 与 Linux WebKit 各五条。首次内部入口在新返回链接用错了变量名，根视图没有画出。改用原内容别名后实际重建通过。 [扩展与失败证据](evidence/rc08/original-practices)

`88f7730` 三个横向尺寸看到九项。同一扩展的两个引擎各完整完成关系桌面键盘和 320px 触屏。两组不同结果的通用 PNG 字节相同，实际下载匹配 Canvas。新话题部件的固定答卷和存量相关单元 147 项通过。独立观察员另测实际新文档 Back 四条，返回新的介绍。观察中的两个引擎都没有恢复旧缓存文档。 [关系与目录](evidence/rc08/relationship) · [独立边界与返回](evidence/rc10/independent)

`5140bc8` 职业研究浏览器六条及职业和五维单元 28 项通过。旧报告首屏动作的新增断言首次实际失败，改进说明后通过。双视角写作的独立复验再沿用此可信源，四条旧版、四条改写、三条决策及原兼容入口复跑退出 0。 [职业报告](evidence/rc08/career) · [写作复建](evidence/rc09/life-writing)

最终源 `1d4fb34` 启动同提交质量门 `46894727443`。真机、Safari、完整读屏与真人观察另记。 [质量门](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/46894727443) · [外部验收](RC10-EXTERNAL-ACCEPTANCE.md)

精确远端干净检出完成 18 个本机进程，均退出 0。包含五项浏览器 32 条，七项 Chromium 与 Linux WebKit 各七条，扩展各五条，关系桌面键盘和 320px 触控各引擎两条，内容及计分 200 项，发行合同 24 项。三个实际 CLI 以允许路径 200、排除路径 404 和正常关闭通过。额外用真实浏览器扣留一幅练习图并返回 503，320px Chromium 和 Linux WebKit 仍可找到入口并到达介绍。 [命令与退出](evidence/v29/final/processes.json) · [制品版本和范围](evidence/v29/final/profiles.json) · [503 封面回退](evidence/v29/final/cover-fallback.jsonl) · [实际下载](evidence/v29/final/relationship-invitation.png)

本机同提交补跑真实 Nginx 默认和合成 HTTPS，三个相关进程均退出 0。托管第一轮有五个作业成功。独立制品已生成与本机相同的来源收据，但系统软件包仍在下载时到达 15 分钟上限。托管监控退出 1，已只复跑该作业，功能源保持 `1d4fb34`。 [Nginx 命令及退出](evidence/v29/final/nginx-processes.json) · [首轮托管](evidence/v29/final/hosted-attempt1.json) · [取消前依赖日志](evidence/v29/final/hosted-attempt1-dependencies.log) · [托管来源收据](evidence/v29/final/provenance-hosted.json)

同一提交的定向复跑在 37 秒装完固定浏览器及依赖。独立作业完成五项、七项及九项范围的实际浏览器和部署回归。其余五项沿用第一次运行的同源成功记录。最终六项均成功，监控退出 0。两次托管的五项清单摘要和本机一致。 [复跑作业](evidence/v29/final/hosted-artifact-retry.json) · [最终托管结果](evidence/v29/final/hosted-final.json) · [命令与退出](evidence/v29/final/hosted-processes.json)

## V3.0 · RC11–RC16 精确验证

开工提交 `0f4f258`。九项同内容四方案用真实 Chromium 仿真触控和键盘走 40 条。组合阶段新增 10 张目录卡、14 个逻辑地址，Chromium 和 Linux WebKit 分别实际回归目录、复练、第二套逻辑和原创故事。职业和双人研究仍在各自开关，原短屏跨题触控失败及修订保留证据。 [发现原始数据](evidence/rc11/discovery/tasks.jsonl) · [组合及取舍](V3.0-product.md) · [职业触控前后](evidence/rc16/scale-touch)

精确源 `ee0a3f2` 的两份远端干净检出均以锁定依赖构建。V3 79 个文件、解包后 83 个成员两份逐字节一致，五项 46 个文件与 V2.9 也逐字节一致。各生成 ZIP 的时间戳随打包时刻变化。真实 Chromium 用 390×844 触控仿真下载包，验证 SHA-256 后解包并运行 `node start.mjs --check`、`node start.mjs`，显示 10 张卡、走完故事八幕和第二套逻辑、完成新记忆首轮。零 API、答卷持久化和 Cookie。首次探针在页面导航完成前检查地址而退出 1，等待相同地址后完整复跑退出 0，保留两份记录。 [独立构建](evidence/rc15/final/independent-rebuild.json) · [首次探针](evidence/rc15/final/first-probe/) · [真实下载](evidence/rc15/final/browser/smoke.jsonl)

首份功能候选 `ee0a3f2` 的 GitHub Actions `46904089627` 六项通过，监控退出 0。同一提交的本机内容与计分 238 项、发行及公开暂存合同 32 项、隔离 SQLite 22 项通过。五项 Chromium 32 条及恢复通过，原七项和九项有两引擎实际回归，五项 Nginx 默认、合成 HTTPS 和部署回退均退出 0。 [首份托管运行](evidence/v30/first-exact/hosted.json) · [CI 来源收据](evidence/v30/first-exact/hosted-source.json)

首份本机兼容检查的 30 个旧测试、13 条答题可靠性、管理端及隔离账号均有退出 0 的运行。原 Prisma 工作目录参数、本机无预装固定 Chromium、旧站账号加载公开 CDN 样式的三次环境或命令失败均保留。后续分别在 `server` 运行 Prisma、用系统 Chromium 执行相同旧站断言，以及用仓库已有允许列表代理加载公开样式后复跑账号。 [命令和退出码](evidence/v30/first-exact/processes.json) · [原失败](evidence/v30/first-exact/initial-local-errors/)

独立追加验收对 320×600 的报告返回建立失败断言。Chromium 在主题片段下恢复正确焦点，但卡片位于 y=629.17 至 834.58。只忽略主题片段事件仍离屏。末次源 `3c4ff0f` 在 V3 分组离屏时按最近位置滚动，Chromium 恢复到 y=394.17 至 599.58，Linux WebKit 维持 y=199 至 401；两引擎前进均打开干净介绍，另用解包版验证 Tab 与 Return。九项等原范围的三个制品与 `ee0a3f2` 逐字节一致。末次 V3 79 文件经第二个远端干净检出逐字节比对。 [前后证据](evidence/rc16/return-focus/) · [实包键盘](evidence/v30/final/delivery/keyboard-green.jsonl) · [末次复建](evidence/v30/final/delivery/independent-rebuild.json)

末次源两引擎各走目录五条、记忆两条、逻辑三条、故事两条。Chromium 用 axe 在 320 和 1280 像素各抽查目录、故事介绍与答题，共六次无自动规则违规，对比度留有人工检查节点。前一源的 375 像素模拟慢网冷测中，九项到十项的目录资源正文由 856,589 增至 975,130 字节，三次样本中卡片可操作时间范围相近。两个结果都属于本机受控抽样。 [可访问性抽样](evidence/v30/final/accessibility.json) · [模拟冷加载](evidence/v30/final/directory-cold-load.json)

末次 `3c4ff0f` 的 GitHub Actions `46906412580` 六项通过，`gh run watch` 退出 0。托管源码、Git 树、依赖锁和五项摘要与本机交付收据一致，托管双引擎通过真实故事返回与前进和 V3 压缩包解包启动。末次本机 25 个进程均退出 0。生产候选、真机、真实 Safari、读屏和真人验收按原签收条件。 [命令和退出](evidence/v30/final/processes.json) · [托管摘要](evidence/v30/final/hosted.json) · [托管来源与抽样](evidence/v30/final/hosted-source.json) · [外部验收](RC10-EXTERNAL-ACCEPTANCE.md)

## V3.1 · RC17–RC22 精确验证

`c60f849` 重建原 V3，十项 320×600 Chromium 触控完整通过，记录实际 PNG、摘要写入和清除。另有 Chromium 与 Linux WebKit 的主题返回和关联入口，以及封面与模块 503 恢复。同点连触反例在五、七、九及十项均失败。共享守卫复用量表的可信触点与题次核对，初期复验保留触控很快且缺答反馈夹具混用的记录，后续用键盘独立检查缺答而保留相同物理连触断言。末次五项、V3 和 V3.1 用两引擎通过新断言。 [实跑基线](evidence/v31/baseline/README.md) · [反例](evidence/v31/weighted-touch/)

相同十项、375×812、150 ms 延迟、每秒 200,000 字节和四倍 CPU 降速，各三轮。原布局十张图片、774,836 字节，改进后三张、246,514 字节。首屏三图完成中位时间约 4.80 秒及 3.62 秒，目录可操作时间分别约 2.23 秒及 2.21 秒且样本范围重叠。首屏图完整解码后截图逐像素一致。图片容器尺寸稳定，既有启动壳布局偏移在两方案均测得约 0.378。故事及学习卡的 503 均保有占位与可用入口，刷新可恢复原图。 [弱网数据](evidence/v31/directory-images/repeats.jsonl) · [图片和回退](evidence/v31/directory-images/README.md)

末次 `fb396c2` 的精确干净检出完成内容与计分 251 项、制品与登记合同 43 项。目录图片、原创故事、印样观察、生成记忆和短屏介绍各在 Chromium 与 Linux WebKit 实跑。原五项 Chromium 保持完整 32 条，七项、九项及 V3 继续两引擎验证。故事覆盖四个结局、同点连触和相同公共 PNG。观察含全部 256 个计分组合和双引擎实际答卷，原两套逻辑题保留。生成记忆涵盖四个独立预定种子及 4,096 个完整会话的结构约束抽样，两引擎答题、重做和清除已验。 [故事验收](evidence/rc18/tide-letter-story/receipt.json) · [观察盲解](evidence/rc20/observation/blind-verdict.json) · [记忆](evidence/rc20/memory/assessment.md) · [短屏](evidence/v31/short-intro/comparison.json)

320×600 的 Chromium 六个抽查状态从实际制品读取。初次在介绍进入动画中报告观察文字对比度，等同一界面动画完成后再次检查，六个取样无自动违规。目录及故事选择仍有对比度人工核对点。真实读屏和设备按 MQD-017 执行。 [动画中取样](evidence/v31/final/accessibility-before-animation.json) · [稳定后取样](evidence/v31/final/accessibility-settled.json)

同源两份 V3.1 的 91 个静态文件及 96 个解包成员逐字节一致。ZIP 真实下载后在含中文和空格的路径解包，原启动器自检、运行及 HTTP 范围通过。真实回环内容和两个浏览器的实包移动触控均保留证据。Windows 批处理已实际从包中核对内容、编码和 CLI 路径，实际 Windows 设备及负责人的直接下载渠道尚待验收。 [打包收据](evidence/v31/final/delivery/producer.json) · [独立复建](evidence/v31/final/delivery/receipt.json) · [浏览器下载](evidence/v31/final/delivery/browser.jsonl) · [正式签收](RC21-RELEASE-DECISIONS.md)

末次功能源的本机 44 个进程均退出 0。精确同源托管运行 `47019061882` 的六个作业通过，监控命令退出 0。托管登记、ZIP 解包与五项制品清单的来源摘要已同本机交付收据核对。旧站、守卫账号、隔离 API、研究和部署合同由同次质量门覆盖。 [实际命令与进程状态](evidence/v31/final/processes.json) · [托管结果](evidence/v31/final/hosted.json) · [托管摘要与输出](evidence/v31/final/hosted-source.json)

## V3.2 · 十二项、稳定首屏、内容检查和候选交付

从开工 `d5b7f69` 的干净存档实跑十二项和一个关联练习，记录七项独立权重复算、3 次真实 PNG、环境故障、单页数据及回退。实际 Chromium 和 Linux WebKit 复验四条剧情及改选，运行五项、六项以及历史扩展的独立构建。对照来源解释内容、材料、呈现及相关内容，内部编辑器独立环回。 [基线原件](evidence/v32/baseline-audit/README.md) · [内容检查](evidence/v32/inspector/README.md)

在当前锁定版本中，从干净检出按构建命令重建 A、B、C 及历史制品，分别核对清单。A 与 V3.1、V3、九项和七项的回退不需要数据库迁移。受控 Chrome 实际下载 ZIP、核对摘要、解到中文空格目录并运行。Windows Server 2022 单独实测重建、真实 CMD 和 Node 错误、校验、端口冲突、Ctrl+C。失败原件与通过运行分别留档。Windows 的 ZIP 容器与 Linux 摘要分别登记，静态清单摘要可直接比较。 [构建和启动](RC15.md) · [命令和退出](evidence/v32/final/processes.json) · [制品清单](evidence/v32/final/profiles.json)

原 V3 的 Chromium 141 问题由真实浏览器和托管日志定位，迟到的主题回调覆盖已到下一卡的焦点。旧制品和它的正确单次 Tab 断言保留，历史流程等待导航事件完成，当前 V3.2 增加明确的快速 Tab 竞态测试。快速原生回退、前进、再回退的另一个继承问题仍在队列。 [时序及失败](evidence/v32/layout/README.md)

本机、GitHub 六项 Linux 与独立 Windows 分开记录。实体手机、Safari、真人与完整读屏尚待外部资源。私有外传审批状态和实际浏览器下载不互相替代。 [托管 Linux](evidence/v32/final/hosted.json) · [实际 Windows](evidence/v32/final/windows-hosted-summary.json) · [交付边界](evidence/v32/final/private-delivery-status.json)

最终精确源码为 `c43418c`。45 个本机进程退出 0，内容与计分 255 项，制品与登记 46 项，来源验证 7 项。Linux 托管运行 `47028984873` 六项通过，监控退出 0。Windows 托管运行 `47028974805` 五条实际验收通过，监控退出 0，未上传制品。V3.2 有 92 个静态文件，ZIP 另有五个运行及交接文件。 [完整收据](evidence/v32/final/processes.json) · [静态清单](evidence/v32/final/profiles.json) · [Windows 五条](evidence/v32/final/47028974805.checks.jsonl)


## 固定指南的提交可达性

在完整检出运行 `node --test tests/ci/candidate-guide.test.mjs`。除字节与清单外，检查当前提交历史包含固定脚本提交，脚本历史包含产品提交。浅检出会明确跳过历史检查，Windows 交付作业改用完整检出。

脚本与指南仍分开提交。两者均在本地时，先在脚本提交读取原始字节和摘要，再把该 SHA 与摘要写入指南，提交配套指南。运行上述测试、复查远端和全部待推范围。确认两次提交成套后一次普通快进推送，避免指南仍指旧版的中间提交单独成为分支头。推送后读回分支、固定脚本字节和指南 SHA 的 Windows 八入口结果。若脚本已推送，先按该远端提交核实脚本字节。不得改写历史消除已有失败。

MQD-273 在隔离仓库创建同树但不在 HEAD 历史的脚本，原有两项都通过。增加历史检查后原两项仍通过，第三项按预期失败。另在合成脚本提交中指向同树的未合入产品，更新所有配套摘要，第三项也拒绝。真实 V4.43 和 V4.44 对照各 3/3。私有接收端按研发历史从 2152609 一次快进至 f6c261a，包含 431cb32，脚本 SHA-256 为 20700ff1ef1312cf3a85de0f9d164c451ff8b5a74b0a948f75f5fac57cdab7c0，指南 3/3。模拟只验证 Git 关系和内容，实际 V4.44 在远端分两次推送。

## 核对暂存的交接内容

运行 `node scripts/check-handoff.mjs --staged` 查看将要提交的六份文档和任务队列。提交后用 `node scripts/check-handoff.mjs HEAD` 检查实际提交，或把 HEAD 换成完整提交号。脚本只读取 Git 快照，不改索引，不安装钩子。它能发现文档缺标题或正文、文件重复、任务编号冲突、无效依赖及 VERIFIED 缺证据条目。仍需阅读差异和验证证据内容。

MQD-274 使用 7b7992e9c6cb8412bb451a75fbbed4401d5ab58b 重放，普通差异空白检查通过，新检查退出 1 并指出 QA.md。修正版本 cfe464e8420e7412f26d0d43da4993c9117f419e 通过。运行 `node --test tests/ci/handoff.test.mjs` 在临时仓库核验工作区和暂存区两种相反情况、三类队列错误及索引不变。
