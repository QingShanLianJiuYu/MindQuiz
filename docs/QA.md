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
