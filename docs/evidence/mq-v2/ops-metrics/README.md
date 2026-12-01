# P04-R05 · 运营口径和合成台账

基线 `d211c86591806cbbc19e25afae54ba41d5aef184`。当前管理端是账务、账号和工程检查的入口。P01 已提出用户价值、开始、完成、留存和分享实际发生等业务问题，本轮确认现有数据哪些可以直接用，哪些仍缺观察对象和分母。使用同一冻结仓库的 Express、Prisma、真实迁移和公开制品。仅启动环回和每次新建的临时 SQLite，通过实际登录访问管理端。合成账号、订单、用途和秘密不进入报告。浏览器截取管理端汇总面板，外部资源请求均阻断或使用空资源。 [项目定位与测量计划](https://github.com/QingShanLianJiuYu/MindQuiz/blob/d211c86591806cbbc19e25afae54ba41d5aef184/docs/PRODUCT.md)

## 两处实际显示误导

| 管理端现有显示 | 实测数据和含义 | 窄修订 |
| --- | --- | --- |
| 累计测试次数 | 两个合成账号分别首次取得同一项资格。第三次合法请求使用预置永久权益。管理端仍显示 0。报价不扣积分。重复同一确认只增加一笔，另一确认再次增加一笔。最终累计 2 笔、40 分，两笔都来自同一个账户和测试。这是 `PointsLog.type = consume` 的交易行数，不能用作用户数、完成数、答题量或报表已阅读次数。 | 显示「累计测试扣积分笔数」「今日 2 笔」。JSON 的 `totalTests` 与 `todayTests` 为既有兼容键。 |
| 今日充值金额 | 两张合成订单于同一服务器日实际通过审核，金额分别为 100 分和 500 分。前一张在前日创建。当前累计显示 ¥6，今日显示 ¥5。经真实审核事件对照，当日获通过订单合计 600 分。重复审核被拒绝，每张仅有一条积分入账。当前字段按订单创建时间和当前已批准状态统计，无法回答今日审核金额、资金实际到账或退款后净收入。 | 显示「累计已通过订单金额」「今日创建且已通过 ¥5」。今日依服务器进程本地日期零点起算，此次固定 UTC 仅用于复现。保持按创建时间口径和既有 JSON 键。 |

`/api/admin/stats` 的两组今日条件使用服务器时区的 `setHours(0,0,0,0)` 做下界。报告使用现有查询，审批动作的发生时间可从合成审计行验证。以后若经批准需要审批日金额，应确定统一时区和半开日窗口，并按互不重复的有效审批事件与订单关联。订单的 `updatedAt` 含状态及其他变更时间，不能默认解释为审核时间。历史审批记录缺失时，口径需标明覆盖边界。 [后台统计读取](https://github.com/QingShanLianJiuYu/MindQuiz/blob/d211c86591806cbbc19e25afae54ba41d5aef184/server/routes/admin.js#L24) · [时间助手](https://github.com/QingShanLianJiuYu/MindQuiz/blob/d211c86591806cbbc19e25afae54ba41d5aef184/server/utils/helpers.js#L18) · [积分交易](https://github.com/QingShanLianJiuYu/MindQuiz/blob/d211c86591806cbbc19e25afae54ba41d5aef184/server/routes/points.js#L82) · [审批事务](https://github.com/QingShanLianJiuYu/MindQuiz/blob/d211c86591806cbbc19e25afae54ba41d5aef184/server/routes/admin.js#L107)

## 目前可验收的最小运维指标

| 记录项 | 首次验收与判断 |
| --- | --- |
| 环回进程健康 | 实际 `GET /api/health` 返回 HTTP 200。记录二值、受测提交和合成环境角色。失败停止同一轮与该实例有关的结论。一次健康请求只核进程，不取代测量在线率、性能或恢复。 |
| 备份快照恢复 | 本次重新运行现有恢复脚本。真实迁移，WAL 在线备份，恢复库完整性通过且外键错误 0。实际恢复应用返回 200，读出合成快照的 80 分、2 笔，同时保留源库后续 85 分、3 笔。锁定数据和权限不进入输出。此验收不含生产备份周期、RPO 或 RTO。 |
| 台账与面板一致 | 已实际验证两次独立扣积分加总 40，重复键只计一笔，审批重试只允许一次入账，两个汇总时间口径可独立对照。匿名和普通账户分别得 401、403。指标只有合成检查通过与否，输出计数和单位，拒绝暴露个人行和键。 |
| 已有账户行数 | 当前 User 表包含管理和普通账户，已验证受控样本 1 个管理账户和 2 个普通账户返回总量 3。这可作隔离初始化点检。自然使用为现存账户行，不能证明活跃用户或去重的人。 |
| 业务漏斗和传播 | 现有来源既无同口径的开始和结果展示分母，也未记录游客、永久权益展示和真实外部转发。唯一的账户／测试资格行用于权益，不能当完成事件。分享积分流水为已有奖励资格交易。保留待研究的业务信号，不新增客户端跟踪、身份标签或答题内容。 |

账务和恢复证据可按候选环境及受测 SHA 记录，并与生产或真实用户数据隔开。合成额度与订单测试不证明实收、退款、转化、真实支付或用户量。若需真实业务指标，先用获准的访谈或聚合手工记录验证用处与分母，再走单独的隐私和数据保留审批。现有 CSV 含逐人行数据，本轮证据不使用，也不读取用户列表或真实审计内容。

## 独立补丁的实际复核

`7858a43c548c467a61b783baba04343cccd49496` 只改 `js/admin.js` 的文字与本地零点说明。在同一冻结服务器上重新建立两份独立合成 SQLite，分别运行原公开制品与只替换这一份页面模块的本地制品。两份的实际登录、统计权限、八个 API 聚合字段及其值、确认去重、订单审核、币种和单位均相同。修订版实际浏览器显示准确的两个标签和时间提示。精确提交重新解包、明确选择 `--admin`、执行真实迁移和实际登录后再次通过。首次隔离迁移遇到无详细输出的 schema engine 错误，按既有研发日志用 `RUST_LOG=error,schema_engine=info` 后使用同一迁移成功。 [补丁](admin-metric-labels.patch) · [原版合成证据](before.jsonl) · [修订合成证据](labels.jsonl) · [精确提交](integrated.jsonl) · [同源核对](comparison.json) · [恢复证据](restore.json) · [修订后截图](aggregate-only-labels.png)

独立 320px 和 390px 实跑发现新增时间说明的原绿色约为 2.35∶1。`e8964f7` 只调此说明颜色，真实背景取样复验为 9.534∶1 和 9.540∶1。两种宽度无横向溢出，文字完整，导出链接有键盘焦点。另将服务器设为 `Asia/Shanghai`，合成订单项目实际跨本地零点但处在同一 UTC 日期。当天创建且已通过的仍为 ¥5，全量已通过的为 ¥6。 [精确文件及背景取样](mobile-contrast.json) · [两种视口](mobile-contrast.jsonl) · [320px 截图](mobile-320.png)

`489d546` 将四张指标卡的 12px 绿色说明提高到 5.484∶1，旧值 2.537∶1。两种窄屏显示的八处文字均用实际计算颜色和白底图像取样验证，标签、金额和日期说明一致。 [八处取样](card-contrast.json) · [最新版 320px](mobile-card-contrast-320.png)

在 Node 22.23.5、锁定 Prisma 和 Chromium 156 下复现。复制 [验证脚本](verify.mjs) 到临时目录，在 `commit.txt` 放入冻结版本的 Git SHA，把其源码放入 `source/` 并安装锁定依赖。执行 `node source/scripts/stage-public-site.mjs public --admin > staged.json`，复制制品得到 `public-labels/` 并只应用列出的页面补丁。精确修订可直接暂存到 `public-labels/`。设置 `QA_BROWSER_DIR` 指向 Playwright 安装目录，`MQ_CHROMIUM_EXECUTABLE` 可指定 Chromium。

```sh
RUST_LOG=error,schema_engine=info node verify.mjs before
RUST_LOG=error,schema_engine=info node verify.mjs labels
```
