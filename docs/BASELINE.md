# MindQuiz 项目基线审计（P00-R01）

- 审计日期：2026-11-30
- 基线：`main`，提交 [d87f526](https://github.com/QingShanLianJiuYu/MindQuiz/commit/d87f526bb1fadc7b7d0bfb1f35567a5b6e2dd2da)
- 范围：远程仓库文件与历史文档的静态核对；不包含生产环境、真实支付、本地未提交文件。
- 阶段结论：**静态审计已完成，运行基线尚未通过。禁止将本报告视为上线验收。**
- 公开版说明：认证、支付及个人信息相关细节仅保留必要的检查范围和验收要求，不发布敏感数据或可利用细节。

## 1. 项目目标与边界

项目目标为可正式上线、长期维护的在线测试网站（心测 / MindQuiz）。当前产品定位、首发功能、收费规则、目标用户和部署地区仍待确认；历史需求仅为参考。现有代码应按价值与验证结果决定保留、修复或重构，不预设全面重写。

## 2. 技术与资产基线

| 模块 | 静态证据 | 结论 |
|---|---|---|
| 前端 | `index.html`、`css/style.css`、`js/main.js` | 原生 HTML/CSS/JS 模块，外部 Tailwind 与 Font Awesome 资源；不是已确认的 SPA 框架工程 |
| 页面 | `index.html`、`admin.html`、`recharge.html` | 测试主页面、管理页、充值页 |
| 答题与评分 | `js/main.js:314-630`、`js/tests.js`、`js/components.js` | 存在开始答题、选项处理、结果计算及渲染代码；运行待验证 |
| 题库 | `js/data.js:679-1100` | 30 个不同测试 ID，5 个实际内容分类 |
| 历史记录 | `js/history.js:14-82` | 使用浏览器本地存储，跨设备完整报告同步未证实 |
| 分享 | `js/share.js:11-182` | 分享卡片生成与下载实现；跨浏览器、移动端待验证 |
| 账号与用户 | `js/auth.js`、`js/authModal.js`、`server/routes/auth.js`、`server/routes/user.js` | 有注册、登录、登出、当前用户和旧数据迁移接口 |
| 积分 | `js/paywall.js`、`js/userCenter.js`、`server/routes/points.js`、`server/services/pointsService.js` | 有签到、消耗、分享奖励、流水等代码 |
| 订单 | `recharge.html`、`js/recharge.js`、`server/routes/orders.js` | 有创建、确认、查询订单代码；历史设计为人工核验，真实支付未验证 |
| 管理端 | `admin.html`、`js/admin.js`、`server/routes/admin.js` | 有订单、用户、积分调整、统计、审计与风险相关接口 |
| 后端 | `server/index.js:49-68`、`server/package.json` | Node.js / Express，Prisma 5.x、JWT、bcryptjs 等依赖 |
| 数据库 | `server/prisma/schema.prisma` | SQLite；User、PointsLog、Order、Invitation、TestCompletion、AuditLog、RiskAlert 共 7 个模型 |
| 部署 | `deploy/`、`server/README.md` | 有历史 Nginx、后端启动和部署说明；现行域名、TLS、备份和恢复未核验 |
| 测试资产 | `qa-output/`、`tests/points-e2e.md`、`.codebuddy/plan/quiz-qa-audit/` | 有历史 QA 脚本、截图、报告和积分手工用例；当前未复跑 |
| 工程入口 | 根目录和 `server/.gitignore` | 基线根目录未找到 README、AGENTS、.gitignore 或 package.json；后端有独立说明、忽略规则及依赖锁文件 |

## 3. 题库与内容基线

对基线 `js/data.js` 中 allTests 的静态 ID 与分类声明进行了计数（ID 唯一性：30/30；不代表运行通过）。

| 分类 | 静态数量 |
|---|---:|
| 性格 | 9 |
| 趣味 | 8 |
| 爱情 | 6 |
| 职业 | 4 |
| 情绪 | 3 |
| 合计 | 30 |

- 旧 QA 报告 `qa-output/final-report.md`（2026-05-09）记录的是 19 项测试；不能继承为当前 30 项的通过结果。
- `js/tests.js:144-162` 将区分度、集中度、答题一致性加权后通过 S 曲线映射到 45%–98%。这是算法生成的内部匹配指标，不是经外部验证的科学准确率或置信度。
- `js/tests.js:400-447` 存在随机答题与结果分布模拟。结果可达性、分布均衡和心理测量效度是不同的概念。
- `js/data.js` 中有显式题目数量、时长、热度等元数据。题数与实际题目、热度与真实数据的对应关系仍须核查；未经核实的热度不得作为真实访问人数展示。
- 每项测试的题目完整性、权重合理性、边界输入、同分策略、结果差异、文案原创性/来源/授权及非诊断提示均待逐项审核。娱乐测试与专业量表必须明确区分。

## 4. 历史需求冲突与决策候选

| 冲突/决策 | 证据 | 待处理 |
|---|---|---|
| 免费额度、首次免费与积分扣减规则 | `.codebuddy/plan/points-system/requirements.md`、`tests/points-e2e.md` | 统一游客/登录/复测规则，首发是否保留付费待定 |
| 邀请奖励触发时机 | 同上 | 明确注册与完成测试的区别，避免重复发放 |
| 分享奖励条件 | 同上 | 保存图片并不等于实际完成外部分享；须定义可验证事件 |
| 收费模式 | `.codebuddy/plan/wechat-pay-ui/requirements.md`、`server/README.md` | 不默认延续旧人工核验方案；确认合法支付路径、订单对账与退款 |
| 数据迁移与历史记录 | `js/history.js`、`server/routes/user.js`、`server/prisma/schema.prisma` | 先确认数据类型、同步需求和隐私边界 |
| 品牌与部署 | `index.html:6-26`、`deploy/` | 旧站名称和旧域名仍在，确认最终品牌及域名后统一更新 |

## 5. 验证记录

| 验证 | 结果 |
|---|---|
| 远程仓库读取与基线提交识别 | 已静态确认 |
| 核心页面、模块、接口、数据模型存在性 | 已静态确认 |
| 30 个测试 ID 和分类声明计数 | 已静态确认；未执行题库 JS |
| 题库每项评分、异常输入、结果一致性 | 未验证 |
| 依赖安装、前后端启动、数据库初始化 | 未验证 |
| 首页 → 介绍 → 答题 → 修改答案 → 结果 → 分享 | 未验证 |
| 注册登录、跨账号隔离、积分和订单事务/并发 | 未验证 |
| 后台权限、支付可靠性、隐私与安全 | 未验证；需隔离环境和私下安全复核 |
| 移动端、兼容性、断网、性能、无障碍 | 未验证 |
| 线上运行、TLS、备份与恢复、合规 | 未验证 |

运行阻塞：尝试通过 Git 拉取公开仓库时，当前执行环境无法解析 GitHub 主机名；可通过仓库读取接口进行静态核对，但未能建立完整运行环境。未执行安装、数据库迁移、真实浏览器点击、接口或真实支付测试。未连接生产环境。

现有启动参考：`server/README.md`、`tests/points-e2e.md`。后续在隔离的 CI 或本地环境中审查脚本、使用锁定依赖、临时数据库及虚拟账号，执行迁移和测试；不复用生产凭据、不连接真实支付。

## 6. 建议保留与暂缓

- 保留为候选资产：题库、答题引擎、结果界面、历史记录、分享模块；先验证内容、体验、授权及稳定性。
- 评估后修复：品牌残留、工程入口、生产依赖、运行配置、隐私与安全。
- 暂缓扩建：积分、邀请、签到、充值、会员、复杂管理后台；在商业规则与安全验证通过前不建议对真实用户开放收费。
- 不默认重写：先比较现有架构的维护成本与实际瓶颈。
- 所有建议尚未成为最终需求。任何核心产品、收费和架构决策必须记录确认依据。

## 7. 下一步与阶段门槛

问题台账见 [ISSUES.md](ISSUES.md)。建议下一轮 P00-R02 先完成隔离运行及可重复自动化测试基线，同时私下处理 P0 风险；之后进入竞品研究与产品定位。具体运行顺序、结果记录、通过/失败/阻塞证据必须可复现。

P00 退出条件：核心路径运行通过或明确阻塞并批准处理计划；安全阻断项完成风险处置；30 项测试有可核对的覆盖清单；旧需求冲突明确列入决策台账。未满足不得宣布基线验收完成。

本轮仅新增审计文档和问题台账，不修改业务代码、数据库、支付规则及生产环境。

## P00-R04–R07 云端接管（2026-12-01）
接管时远端 `main` 在 `7e929d5`。历史 PR #1 已合并至 `f84bd54`。当时唯一开放的 PR #2 头提交为 `bb96d99`，原分支的三个质量作业已通过。原云端 `work` 工作区另有 10 个未提交文件。独立工作树从 PR #2 头提交建立，核对并继承已有 R05 实现和依赖修复，原工作区仍保留。

当前运行基线使用 Node.js 22、Express 4、Prisma 5.22 和临时 SQLite。前端无需构建，Playwright 1.56.1 使用固定 Chromium 构建，静态站只提供测试所需文件。锁文件经干净安装验证。前后端、数据库和交互实测见 [QA.md](QA.md)，未关闭的发布风险见 [ISSUES.md](ISSUES.md)。

当前按存量架构渐进修复。SQLite 新增操作回执表，仍使用现有订单和积分模型。会话和结果历史继续使用浏览器存储与现有认证接口，用户归属和保留政策等待单独决定。受测资产没有部署至生产；归档与历史资产的私下核验仍待完成。原评审控制台只支持 Moonlight 项目，接管记录保留在仓库。

## 8. P01-R01 接管记录（2026-12-01）

- 远端 `main` 与工作区起始提交为 `7e929d526633607d5d44b3e834f3cec807f18334`。PR #1 已合并，PR #2 和 #3 开放，两个候选精确头的 GitHub Actions 均成功。#3 包含 #2 的头提交；最新协作规范位于 #3。 [PR #1](https://github.com/QingShanLianJiuYu/MindQuiz/pull/1) [PR #2](https://github.com/QingShanLianJiuYu/MindQuiz/pull/2) [PR #3](https://github.com/QingShanLianJiuYu/MindQuiz/pull/3) [AGENTS.md](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c604da03f130c600776aa9fc9654bfa44d64014f/AGENTS.md)
- 原生前端、Express 和 SQLite 基线保留。三者题库和核心计分等内容资产一致；实际注册 30 项、199 题、145 个定义结果。首发白名单、旧版结果和改版均待评审。[逐项盘点](CONTENT.md#7-存量-30-项测试逐项盘点)
- P00 发布安全、完整工程、可信内容、商业与支付、隐私五项 P0 继续开放。对当前证据、历史报告、双分支差异及回填记录的解释见 [QA.md](QA.md)、[ISSUES.md](ISSUES.md) 和 [DECISIONS.md](DECISIONS.md)。

## 9. P01-R02 接管与恢复（2026-12-01）

起始 checkout `codex/p01-r01-research` 的 `75c0ff97ad60dbf9c56a4c1214b107f12fe3e203` 包含 R01 九项记录，初始工作区干净。首次远端查询只找到 `main` 与 P00 分支。已将 R01 保存为独立远端分支并读回同一完整 SHA。R02 从该恢复提交单独发展。 [恢复分支](https://github.com/QingShanLianJiuYu/MindQuiz/tree/codex/p01-r01-research)

主线仍基于 `7e929d5`。PR #1 已合并；PR #2 和 #3 在接管核对时开放，双方精确头的 Actions 成功。已读取 PR #3 的最新协作规范，PR #3 包含 PR #2 的候选提交。候选记录、主线程序验证、样板和生产边界按各自证据维护。 [AGENTS.md](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c604da03f130c600776aa9fc9654bfa44d64014f/AGENTS.md) [主线和样板 QA](QA.md)

研发工作集中于文档和 `prototypes/p01-r02/` 静态样板。五项 P00 P0 继续开放，由发布候选接受对应审查。 [台账](ISSUES.md)

## 10. P02-R01 Gate 0 候选整合（2026-12-01）

起始工作区干净，`codex/p01-r02-blueprint` 在 `07f6b7cac3ae41f5d08c4c9a6eef856d973083cf`，其祖先 `75c0ff97ad60dbf9c56a4c1214b107f12fe3e203` 保存 P01-R01。远端两条 P01 分支均核对为相同完整 SHA。远端默认分支为 `main`，头 `7e929d526633607d5d44b3e834f3cec807f18334`。 [P01-R01 恢复分支](https://github.com/QingShanLianJiuYu/MindQuiz/tree/codex/p01-r01-research) [P01-R02 恢复分支](https://github.com/QingShanLianJiuYu/MindQuiz/tree/codex/p01-r02-blueprint)

接管检查中，PR #1 已合并，PR #2 与 #3 仍开放。PR #2 头 `d1481b3ca0f441bbcf7d4c2797540f518f923b7b` 是 PR #3 头 `c604da03f130c600776aa9fc9654bfa44d64014f` 的祖先，两者精确头的历史 Actions 都显示成功。PR #3 的 `AGENTS.md` 已读取并继承。 [PR #1](https://github.com/QingShanLianJiuYu/MindQuiz/pull/1) [PR #2](https://github.com/QingShanLianJiuYu/MindQuiz/pull/2) [PR #3](https://github.com/QingShanLianJiuYu/MindQuiz/pull/3) [PR #2 Actions](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/46472177491) [PR #3 Actions](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/46474565821)

从 P01-R02 建立独立分支 `codex/p02-r01-product`，只合并已包含 PR #2 的 PR #3。合并提交 `566f180477fe19c43ebbfe6ccee5beb4f817138e` 的两个父提交为 `07f6b7c` 和 `c604da0`。候选代码、部署、数据库迁移、CI 及测试树逐字节与 PR #3 一致，包括生产配置、管理员输出安全、依赖锁、积分与订单事务、设备内历史分区和账号切换保护。冲突仅限 BASELINE、ISSUES、QA，合并保留 P00 历史证据与 P01 风险。产品、内容、设计、研究、评审和原型与 P01-R02 对应路径一致。该次合并没有变更远端 `main` 或关闭上游 PR。 [QA](QA.md)

合并基线此次实测语法、91 条题库用例、22 条隔离 API／安全／账务／隐私用例、30 条游客 Chromium 路径及真实本地账号联动，另有合成响应的管理页验证。核心答题修复独立落在 `bc2344fa27b0999d4d813bd17a736984badcca07`，历史版本与修复前后证据分别记录。五项 P0 都保持开放。 [当前实测](QA.md#2026-12-01--p02-r01-gate-0-独立候选核验) [现行问题](ISSUES.md)

## P02-R03 · 继承与集成路线

远端 default/main 为 `7e929d5`，P01 研究 `75c0ff9` → 产品蓝图 `07f6b7c`。开放的 PR #2 `d1481b3` 是 PR #3 `c604da0` 的祖先，`566f180` 已整合蓝图和 PR #3。随后为 P02-R01 `4f54e09` → P02-R02 功能 `2fc64d0` → P02-R02 交付 `5da52e9`。本轮从交付提交直接开新分支。P02-R02 功能与交付的运行文件逐路径一致。 [PR #2](https://github.com/QingShanLianJiuYu/MindQuiz/pull/2) [PR #3](https://github.com/QingShanLianJiuYu/MindQuiz/pull/3) [本轮基线与回归](QA.md)

负责人确认首发范围且正式发布门逐项完成后，先读取届时 main 和远端 PR 的真实头部，按祖先关系核对整合。主线没有分岔时，建议以最新候选作为一次整体评审的内容，包含祖先里的安全、账务与账号改动和本轮候选。若维护者先处理既有 PR，按 #2 → #3 依赖复查并只吸收缺失差异。用最终拟发布的精确 SHA 执行完整质量门，核对锁定依赖、访问范围、账本平衡、账号归属及回滚。存在分岔时在独立集成分支处理冲突并重跑质量门。当前只有本轮独立候选交付，已有自动审批拦截继续适用。 [候选分支差异](https://github.com/QingShanLianJiuYu/MindQuiz/compare/codex/p02-r02-experience...codex/p02-r03-launch-candidate)

## P03-R01 · 继承与候选分段

从远端 `codex/p02-r03-launch-candidate` 的 `defc75f` 开始。它与上一轮功能受测 `a3402cd` 的应用、脚本、测试和依赖完全一致。远端 main 仍为 `7e929d5`。PR #2 `d1481b3` 为 PR #3 `c604da0` 祖先，两者已包含在候选历史中，继续沿用 P02-R03 集成路线。

本轮分段保留账号回归工具 `34c4e4d`、四项阶段门 `f47f873`、五项初版 `f3c9666` 和五项终版 `6c428ab`。四项归档已通过社交恢复的单项评分及实际候选操作后才实施团队协作。需回退到三项时，可切回本轮原始候选 `defc75f`。正式集成由维护者在届时目标分支复核祖先、差异及发布门。 [本轮 QA](QA.md#p03-r01-题库扩展与账号观察窗口) · [相对上一轮的差异](https://github.com/QingShanLianJiuYu/MindQuiz/compare/codex/p02-r03-launch-candidate...codex/p03-r01-content-expansion)

## P03-R02 · 继承与研究入口

本轮从远端 `codex/p03-r01-content-expansion` 的交付提交 `102f802` 起步。其应用、构建、测试、脚本与上一轮实际功能提交 `6c428ab` 一致。远端 main 为 `7e929d5`，开放的 PR #2 `d1481b3` 是 PR #3 `c604da0` 的祖先，两者均存在于本轮候选的历史。未重复合并。

默认候选仍是继承的五项，旧目录的 30 项和账户入口依原合同。新增研究只由环回候选启动器显式开启，以路径及标记进入。需停用研究时，用默认启动命令恢复五项候选。正式集成前重新核对届时的祖先、发布和用户数据门。 [本轮 QA](QA.md#p03-r02-五维量表研究与回归) · [分支比较](https://github.com/QingShanLianJiuYu/MindQuiz/compare/codex/p03-r01-content-expansion...codex/p03-r02-ipip-scale)

## V3.3 接管

2026-12-12（上海）云端初始干净检出 work 为 7e929d5，与远端 main 一致。按明确 refspec 获取并切到 codex/mindquiz-development 的 88ad931188ad04a1eaab490e167144fd4a151fbe。切换前没有未提交文件或本地领先成果。开放 PR #2 d1481b3、#3 c604da0 和 main 均已是该提交祖先。既有最后托管成功为 c43418c，Linux 47028984873、Windows 47028974805。未找到试作对象 4badf89，核实目标脚本与 c43418c 相同后使用已存补丁。五项、登记检查器、既有启动器和历史安全修复均属继承。新增从 MQD-119 续作、MQD-120 起登记。

## V3.4 连续研发接管

2026-12-13（上海）本地 `codex/mindquiz-development` 干净，HEAD 与远端均为 `66b44b4effbc7648dfdba96e96d67641d7657328`，main 仍为 `7e929d5`。实际受测产品为 `beeb059`。MQD-130 至 135 解释稿、摘要保护和组合检查仅为隔离试作。先处理同源写入竞争，再将经核验的修复放入可体验候选，沿用户路径检查入口、角色报告与自愿分享。工程验收与真实传播、复访及正式签收分别取证。


### V3.4 本机交付与恢复

开工仍以 66b44b4 为准。产品复核 23aa99d、同屏练习 be2e3ad、脚本 5cf612f 各自对应独立提交。[本机与托管证据](evidence/v34/notice/README.md)和[任务归属](V3.4.review.json)保留前版失败与本次增量。文档归档提交与候选来源分别识别。

## V3.5 内部体验增量

从 `c46ce717df0e0d9becea4736b291bd22eb6693ae` 的干净研发分支开工。对照 23aa99d，首个产品检查点 3433526，短屏复测源 86e0f4c，最终功能源 f66d917，脚本 e926c31。同屏独立练习仍单独锁定 be2e3ad。[版本与证据](evidence/v35/README.md) · [任务](TASK_QUEUE.json)。

## V3.6 回访

从 `a9bfbe2` 立项，上一功能源 `f66d917`。回访和多条冲突保护在 `92a2640`，清除和保存保护在 `4fb8c05`。七入口脚本 `e3c91b1`，同屏独立练习沿用 `be2e3ad`。[对照和限制](evidence/v36/README.md)

## V3.7 · 本机记录的清除范围

功能受测源 bd982d5dcd1cb4a9a9d597dcb2bdc0134b41a5e0，脚本 3447a7a8790c1ed6a5e61d1ee2c2bb1a05182131。沿用 A 五项、B 六项、C 十二项及独立 D。没有修改生产数据、正式准入或原始存储格式。[过程与复核](evidence/v37/README.md)

## V3.8 · 两人看图猜一题

产品 1a58182572f446300b0aebc161a0847348e54dbc，脚本 a97ee08dde4941f3d0d78d6b23f19c1ba0de2236。首版扩展故事检查失败后按原测试修复。没有改变首发范围、计分、历史格式和授权。[过程与复核](evidence/v38/README.md)

## V3.9 · 解释实际选择和辅助加分

产品 e26d03798f31329e5cec34cbf91842aeb993db02，脚本 97ea3d52f6be67e15b16af5f93871b3470838818。沿用原 A/B/C 与两个独立 D 范围。三个报告版本与旧稿升级入口变更。没有改动正式分支、真实数据或审核状态。[复现与核对](evidence/v39/README.md)

## V4.0 · 窄屏启动与重试

产品 75f82bd775e215bd125bffe5ff4d0448f8cee853，脚本 24b3de2695faab8c77ce1f3005ab75e53eb7cb36。启动页面变更，不调整候选准入、制品分发和真实用户数据。[启动复核](evidence/v40/README.md)

## V4.1 · 开始与续答的触控保护

产品 7f4de093f84b969c1d3ff0341b31466f6b470125，脚本 055c9d06afc60148fc306198a1e011bd4f676fdf。各范围只更新两个共享模块，仍需处理旧页视图失效。[触屏复验](evidence/v41/README.md)

## 2026-12-26 · V4.2 接管与 V4.3 内部评审

核实 QingShanLianJiuYu/MindQuiz。云端 work 在 main 7e929d5，仅跟踪 main，非浅克隆。显式获取研发分支后为 0 领先、274 落后，原树干净。保留原树，在独立研发工作树从 bf5cedb 接续。未见其他本地修改，未合并 PR #2、#3 维持原状。无法核实原电脑私有进度。历史实现、当前范围和未签收条件见[项目状态](PROJECT_STATE.md)。
