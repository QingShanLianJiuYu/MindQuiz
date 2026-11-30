# P00-R02/R03 自动化测试说明与回归证据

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
