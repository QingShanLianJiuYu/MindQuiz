# 积分系统后端服务

## 快速开始

```bash
cd server
cp .env.example .env       # 首次：复制环境变量模板
# 必须配置独立随机 JWT_SECRET；创建管理员前设置 ADMIN_EMAIL、ADMIN_PASSWORD
# 管理员密码至少16字符且不超过72 UTF-8字节；不得使用模板或历史凭据

npm install                 # 安装依赖
npm run prisma:migrate      # 首次建表（会在 data/ 下生成 quiz.db）
npm run seed                # 创建管理员账户
npm start                   # 启动服务（默认 3001 端口）
```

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
│   ├── migrate.js            # 首次初始化（data 目录 + 管理员）
│   └── seed.js               # 独立管理员种子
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
