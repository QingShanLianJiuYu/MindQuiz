
# 实施计划 · 趣味测试站积分系统（青铜版）

> 基于 [requirements.md](./requirements.md) 的编码任务清单。按"后端基建 → 前端改造 → 管理后台 → 联调部署"顺序推进。

---

- [ ] 1. 搭建后端服务骨架与数据库
   - 在项目根目录新建 `server/` 目录，使用 Express + SQLite（better-sqlite3）+ Prisma ORM 初始化服务
   - 在 `server/prisma/schema.prisma` 定义 5 张表：`users`、`points_log`、`orders`、`invitations`、`test_completions`
   - 创建 `server/db/migrate.js` 执行首次建表并插入一个超级管理员账户（从环境变量读取）
   - 在 `server/index.js` 挂载基础中间件（cors、express.json、rate-limit、静态资源）并监听 3001 端口
   - _需求：6.1、6.5、非功能性要求-安全、非功能性要求-兼容性_

- [ ] 2. 实现用户认证模块（注册/登录/JWT）
   - 新建 `server/routes/auth.js`，实现 `POST /api/auth/register`、`POST /api/auth/login`、`POST /api/auth/logout`
   - 注册接口内置"设备指纹+IP 24h 限频"逻辑（同设备 > 3 拒绝、同 IP > 10 触发验证码），密码用 bcrypt 哈希
   - 新建 `server/middleware/auth.js` 导出 `requireAuth` 中间件，校验 JWT 并注入 `req.user`
   - 新建 `server/utils/jwt.js` 封装签发/校验；Token 存入 httpOnly Cookie
   - 实现 `GET /api/user/me` 返回当前用户信息+积分
   - _需求：1.2、1.3、1.6、9.1、9.2、9.3、6.4_

- [ ] 3. 实现积分核心服务（消耗/签到/分享/流水）
   - 新建 `server/services/pointsService.js` 封装原子操作：`addPoints(userId, delta, type, meta)` 使用事务同时更新 `users.points` 和插入 `points_log`
   - 新建 `server/routes/points.js` 实现 5 个接口：
     - `POST /api/points/signin`（每日签到 +10，按自然日去重）
     - `POST /api/points/consume`（消耗 20 分，先查 `test_completions` 判断首次免费 / 查 v1 解锁列表豁免 / 否则扣费）
     - `POST /api/points/share-reward`（+5，日限 3 次）
     - `GET /api/points/log`（分页返回最近 30 条）
     - `GET /api/points/status`（返回签到状态、今日分享次数等前端渲染所需状态）
   - 所有接口接入 `requireAuth` 并挂 1 分钟 10 次限频
   - _需求：2.1、2.2、2.3、2.5、2.6、3.1、3.2、3.3、6.2、6.3、6.5_

- [ ] 4. 实现邀请与充值订单接口
   - 在 `server/routes/auth.js` 的注册流程中处理 `inviteCode` 参数：校验邀请人存在 → 写入 `invitations` 表 → 给双方各 +50 积分（同 IP/指纹则状态置"待审核"延迟发放）→ 检查邀请人当日上限 5 人
   - 新建 `server/routes/orders.js` 实现：
     - `POST /api/orders/create`（入参档位，生成订单号，返回订单详情+收款码 URL）
     - `POST /api/orders/confirm`（用户上报付款截图/订单号末 4 位，状态置"待审核"）
   - 新建 `server/jobs/orderCleanup.js` 定时任务（setInterval 每小时跑一次），将 24h 未确认订单置"已取消"
   - _需求：1.4、3.4、3.5、3.6、3.7、4.1、4.2、4.3、4.5、4.6_

- [ ] 5. 改造前端 paywall.js 对接后端积分
   - 新建 `js/api.js` 封装所有 API 调用（fetch 包装、统一错误处理、自动携带 Cookie）
   - 新建 `js/auth.js` 管理登录态：`getCurrentUser()`、`login()`、`register()`、`logout()`，并在页面加载时自动拉取 `/api/user/me` 缓存到内存
   - 改造 `js/paywall.js`：在 `shouldShowPaywall()` 中新增"已登录用户走积分逻辑"分支；新增 `consumePointsForTest(testId)` 调用 `/api/points/consume`；保留原 localStorage 逻辑作为未登录降级方案
   - 改造 `js/main.js` 的 `showResult()` 流程：已登录 → 调用积分消耗确认层 → 确认后请求后端扣费 → 成功则渲染完整结果；失败（积分不足）则跳转到"获取积分"页
   - _需求：2.1、2.2、2.3、2.4、2.5、2.7、5.4、5.5、8.2、8.3_

- [ ] 6. 新增积分徽章与个人中心抽屉 UI
   - 修改 `index.html` 顶部新增 `#points-badge` 占位元素（固定右上角）和 `#user-center-drawer` 抽屉容器
   - 新建 `js/userCenter.js`：渲染积分徽章（未登录态/已登录态/低余额态）+ 抽屉内容（当前积分、今日签到按钮、邀请链接复制、积分流水列表、充值入口）
   - 在 `css/style.css` 追加样式：`.points-badge`、`.points-badge--warning`（橙色抖动）、`.user-center-drawer`、`.signin-card`、`.points-log-item` 等，使用现有紫粉渐变风格
   - 积分徽章旁播放 `-20` / `+10` 飘字动画（CSS keyframes）
   - 进入个人中心时调用 `GET /api/points/status` 和 `GET /api/points/log` 填充
   - _需求：1.7、2.5、5.1、5.2、5.6、5.7、3.1、3.2_

- [ ] 7. 改造首页测试卡片动态标签与结果页分享返积分
   - 修改 `js/components.js` 的 `renderTestCards()`：去除原 `isTestFree` 标签逻辑，改为根据用户状态（`test_completions` + 积分余额 + v1 解锁）动态渲染 4 种标签（首次免费/消耗 20 积分/积分不足/已解锁）
   - 为"积分不足"卡片绑定点击事件：打开个人中心抽屉并高亮"获取积分"区域
   - 修改 `js/share.js`：分享按钮成功触发后调用 `POST /api/points/share-reward`，显示 `+5` 飘字；失败（达每日上限）提示"今日分享积分已领完"
   - 新增首次日登录"签到 +10"吐司提示（当日 sessionStorage 去重）
   - _需求：5.3、5.7、3.3、2.4_

- [ ] 8. 实现注册/登录弹窗与付费墙"引导注册"改造
   - 新建 `js/authModal.js`：渲染注册/登录弹窗，集成 FingerprintJS v4（CDN 引入）采集设备指纹随请求上传
   - 修改 `js/paywall.js` 的付费墙弹窗：在未登录状态下显眼展示"注册立得 100 积分"主按钮，点击打开 `authModal`；已登录用户则展示积分充值引导
   - 登录/注册成功后：调用迁移接口 `POST /api/user/migrate` 把 localStorage 的 `quiz_unlocked_tests` 和 `quiz_history` 上传到服务端合并
   - URL 带 `?invite=xxx` 时弹窗默认切到"注册"tab 并高亮"邀请双方各得 50 积分"提示
   - _需求：1.1、1.2、1.4、1.5、8.1、8.3、8.4、9.1_

- [ ] 9. 实现充值流程前端 + 管理后台最小可用版
   - 新建 `recharge.html` + `js/recharge.js`：展示 4 档充值卡片、选择档位 → 调 `/api/orders/create` → 显示收款码（`assets/pay.jpg`，微信/支付宝 Tab 切换）→ "我已付款"表单上报凭证
   - 新建 `admin.html` + `js/admin.js`（独立页面，需超级管理员登录）：
     - 订单审核页：列表+通过/拒绝按钮，调用 `POST /api/admin/orders/:id/approve`
     - 用户列表页：分页 + 手动加减积分（调用 `POST /api/admin/users/:id/adjust-points`）
     - 数据概览页：4 个数字卡片（新增用户、测试次数、消耗积分、充值金额）+ 导出 CSV 按钮
   - 新建 `server/routes/admin.js` 实现对应接口，中间件校验 `req.user.role === 'admin'`，非管理员返回 403
   - _需求：4.2、4.3、4.4、7.1、7.2、7.3、7.4、10.1、10.2_

- [ ] 10. 联调、风控告警与部署上线
   - 在 `server/services/riskControl.js` 添加"积分日增长 > 500 告警"逻辑（写入管理后台告警列表，不阻断用户）
   - 关键操作审计日志：`server/middleware/audit.js` 记录注册、充值入账、人工扣分事件到 `audit_log` 表
   - 端到端测试清单（写入 `tests/points-e2e.md`）：未登录 2 次免费 → 触发付费墙 → 注册送 100 → 首次免费 → 再测扣 20 → 积分不足 → 签到 +10 → 分享 +5 → 充值 → 管理员审核入账
   - 编写 `deploy/points-system-deploy.md` 部署文档：宝塔 Node 项目配置（pm2 启动 server/index.js 3001 端口）、Nginx 反向代理 `/api/*` 到 3001、首次运行 Prisma migrate、环境变量清单（JWT_SECRET、ADMIN_EMAIL、ADMIN_PWD）
   - 在 `deploy/fun.yaoxing.store.conf` 追加 `/api/` location 反向代理配置
   - _需求：6.3、6.6、9.4、9.5、10.1、10.2、10.3、非功能性要求-安全、风险与依赖_

