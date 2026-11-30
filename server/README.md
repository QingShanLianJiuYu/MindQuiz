# 积分系统后端服务

## 快速开始

```bash
cd server
cp .env.example .env        # 首次：复制环境变量模板
npm ci                      # 安装锁定依赖
npm run prisma:generate
npx --no-install prisma migrate deploy
npm start                   # 默认端口 3001
```

- 本地 SQLite 的默认相对路径解析为 `server/prisma/data/quiz.db`。
- 需要管理后台时，配置有效的 `ADMIN_EMAIL` 和独立随机的 `ADMIN_PASSWORD`，再运行 `npm run seed`。密码至少 16 个字符，至多 72 个 UTF-8 字节。重复初始化已有管理员会保留其密码。历史 `npm run migrate` 仍可用于执行管理员初始化，应用数据库迁移请使用 Prisma CLI。
- 生产环境使用 `NODE_ENV=production` 和独立的随机 `JWT_SECRET`。可用 `openssl rand -hex 32` 生成并保存到运行环境的秘密配置。设置 `CORS_ORIGIN` 为实际 HTTPS 前端来源，生产监听默认仅限 `127.0.0.1`。使用本机受控的 Nginx 反代时设置 `TRUST_PROXY=loopback`，并按部署配置覆写客户端 IP 头。

## 目录结构

```
server/
├── index.js                  # Express 主入口
├── config.js                 # 配置加载（环境变量 + 默认值）
├── package.json
├── .env.example
├── .gitignore
├── prisma/
│   └── schema.prisma         # 数据库 schema（7 张表）
├── db/
│   ├── prisma.js             # PrismaClient 单例
│   ├── migrate.js            # 兼容旧版管理员初始化命令
│   └── seed.js               # 显式创建管理员
├── routes/                   # （任务 2-9）
│   ├── auth.js               # 注册/登录/登出
│   ├── user.js               # /api/user/me
│   ├── points.js             # 积分消耗/签到/分享/流水
│   ├── orders.js             # 充值订单
│   └── admin.js              # 管理后台
├── middleware/
│   ├── auth.js               # JWT 鉴权
│   └── audit.js              # 审计日志
├── services/
│   ├── pointsService.js      # 积分原子操作（事务）
│   └── riskControl.js        # 风控告警
├── utils/
│   └── jwt.js                # JWT 签发/校验
└── jobs/
    └── orderCleanup.js       # 定时取消超时订单
```

## 数据表速览

- `users` - 用户账户（邮箱、密码哈希、积分、角色、邀请人、设备指纹）
- `points_log` - 积分流水（类型、变动值、余额、meta）
- `orders` - 充值订单（订单号、金额、积分、状态、支付方式）
- `invitations` - 邀请关系（邀请人、被邀请人、状态）
- `test_completions` - 测试完成记录（识别首次免费）
- `audit_log` - 审计日志
- `risk_alerts` - 风控告警

## API 一览（完整实现后）

### 公开
- `GET  /api/health` 健康检查
- `POST /api/auth/register` 注册
- `POST /api/auth/login` 登录
- `POST /api/auth/logout` 登出

### 需登录
- `GET  /api/user/me` 当前用户信息
- `POST /api/user/migrate` 合并 localStorage 老数据
- `POST /api/points/signin` 每日签到
- `POST /api/points/consume` 消耗积分做测试
- `POST /api/points/share-reward` 分享返积分
- `GET  /api/points/log` 积分流水
- `GET  /api/points/status` 签到/分享状态
- `POST /api/orders/create` 创建充值订单
- `POST /api/orders/confirm` 上报已付款

### 管理员
- `GET  /api/admin/orders` 订单列表
- `POST /api/admin/orders/:id/approve` 订单通过
- `POST /api/admin/orders/:id/reject` 订单拒绝
- `GET  /api/admin/users` 用户列表
- `POST /api/admin/users/:id/adjust-points` 手动加减积分
- `GET  /api/admin/stats` 数据概览
