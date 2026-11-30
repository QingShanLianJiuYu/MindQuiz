# P00-R02 自动化测试说明

## 目标

建立每次代码变更后的可重复质量检查。测试通过仅代表用例所覆盖的行为符合断言，不能替代上线、安全、心理测量效度或商业规则验收。

## 三个测试任务

| 任务 | 测试文件 | 覆盖范围 |
|---|---|---|
| Quiz data and scoring | tests/ci/quiz.test.mjs | 所有注册题库；ID、题数、数据结构、结果键与权重、固定种子输入、分数独立核对、确定性、修改答案、回退、非法索引、重置 |
| Isolated SQLite API smoke | tests/ci/api.test.cjs | 实际 Express 服务与迁移后的临时 SQLite；健康检查、注册/登录、用户隔离、管理权限、首次免费/复测扣分、签到、虚拟订单与跨账号隔离 |
| Desktop and mobile guest browser smoke | tests/ci/browser.mjs | Chromium 桌面及手机视口，真实点击两个代表性测试；首页、介绍、答题、回退改答、结果、历史保存、返回与刷新；游客身份接口模拟为401 |

后端使用随机测试密钥、临时数据库和虚拟账号，不接触真实支付、生产数据或部署环境。浏览器仅允许本机测试站及项目已有 CDN，游客身份接口为明确模拟，不能冒充前后端全链路测试。无测试数据或真实密钥写入仓库。

## 运行方式

GitHub Actions 配置候选路径：`.github/workflows/quality.yml`。如果已获工作流写入权限并成功创建，它会在 main 的 push、面向 main 的 pull request 和手动运行时触发。以 Actions 实际运行记录为准；若配置未能写入，本文件不是已经启用 CI 的证明。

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
- 当前仍缺少：所有30项的真实浏览器覆盖、真实分享下载验证、真实移动设备验证、登录态全链路、并发/幂等/异常恢复、完整安全审计、隐私合规、支付退款与对账、性能与无障碍、题库来源与科学效度审查。
- GitHub 分支保护与强制合并检查须另行配置；仅建立 CI 不代表自动阻止合并。
