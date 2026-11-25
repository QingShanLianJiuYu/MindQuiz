# 积分系统部署文档

> 目标环境：宝塔面板 + CentOS/Ubuntu + Node.js 18+ + Nginx。
>
> 域名：`fun.yaoxing.store`（前端） / `fun.yaoxing.store/api/*`（后端，通过 Nginx 反代到 `127.0.0.1:3001`）

---

## 📋 部署前置

- 服务器已安装：Node.js 18+、npm 9+、pm2（`npm i -g pm2`）
- 宝塔面板已配置域名 `fun.yaoxing.store` 并指向项目目录 `/www/wwwroot/quiz-fun`
- 已将整个项目（含 `server/` 目录）上传到 `/www/wwwroot/quiz-fun`

## 🔧 Step 1 · 后端部署

```bash
cd /www/wwwroot/quiz-fun/server

# 1. 安装依赖
npm install --production

# 2. 复制环境变量
cp .env.example .env
vim .env
```

**`.env` 必填项：**

```ini
NODE_ENV=production
PORT=3001
DATABASE_URL="file:./prisma/points.db"
JWT_SECRET="换成一段 32 位以上的随机字符串"
COOKIE_NAME="quiz_session"
COOKIE_DOMAIN=".yaoxing.store"      # 让 fun.yaoxing.store 和 yaoxing.store 共享登录态
COOKIE_SECURE=true                  # 生产必须开 HTTPS
CORS_ORIGIN="https://fun.yaoxing.store,https://yaoxing.store"

# 管理员账号（首次 seed 时写入数据库）
ADMIN_EMAIL="你的邮箱@xx.com"
ADMIN_PASSWORD="一个强密码"

# 积分规则（可选覆盖，默认值见 config.js）
POINTS_REGISTER=100
POINTS_SIGNIN=10
POINTS_SHARE=5
POINTS_INVITE=50
POINTS_PER_TEST=20
```

```bash
# 3. 生成 Prisma Client + 创建数据库
npx prisma generate
npm run migrate

# 4. 创建管理员账号
npm run seed

# 5. 用 pm2 启动
pm2 start index.js --name quiz-points-api
pm2 save
pm2 startup          # 按提示把 pm2 设为开机自启
```

验证：`curl http://127.0.0.1:3001/api/health` 应返回 `{"status":"ok",...}`

## 🌐 Step 2 · Nginx 反代配置

编辑宝塔面板中 `fun.yaoxing.store` 的站点配置（或直接改 `/www/server/panel/vhost/nginx/fun.yaoxing.store.conf`），在 `server {...}` 块内添加：

```nginx
# ========== 后端 API 反代 ==========
location /api/ {
    proxy_pass http://127.0.0.1:3001;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 60s;
    proxy_send_timeout 60s;
    # 跨域由后端处理，此处不再加 Access-Control 头以免冲突
}

# ========== 管理后台额外保护（可选：IP 白名单） ==========
# location = /admin.html {
#     allow 你的家庭宽带IP;
#     deny all;
#     try_files $uri =404;
# }
```

重启 Nginx：`nginx -t && nginx -s reload`

## 📂 Step 3 · 前端静态资源

前端仍由宝塔默认 Nginx 托管 `/www/wwwroot/quiz-fun/` 目录（index.html、admin.html、recharge.html、js/、css/、assets/）。

**无需额外构建**，所有前端代码都是原生 ES Module + CDN Tailwind，浏览器直接跑。

确保以下文件已上传：
- `index.html`、`admin.html`、`recharge.html`
- `js/*.js`（api、auth、paywall、userCenter、authModal、admin、recharge 等）
- `css/style.css`
- `assets/pay.jpg`（收款码）
- `favicon.svg`

## 🔐 Step 4 · HTTPS 和安全

- 在宝塔申请 Let's Encrypt 免费证书，开启"强制 HTTPS"
- 确保 `.env` 里 `COOKIE_SECURE=true`
- 管理后台建议加 IP 白名单（见 Nginx 配置注释）或使用临时 Basic Auth

## ✅ Step 5 · 上线自检

1. 访问 `https://fun.yaoxing.store`，页面正常渲染
2. `https://fun.yaoxing.store/api/health` 返回健康状态
3. 注册一个测试账号，完成 [tests/points-e2e.md](../tests/points-e2e.md) 清单中的核心用例（至少 Case 1-3、9、10）
4. 管理后台 `https://fun.yaoxing.store/admin.html` 能正常登录并查看数据概览

## 🔄 后续更新流程

```bash
cd /www/wwwroot/quiz-fun
git pull                                  # 如果用 git 管理
cd server && npm install --production    # 依赖有变化时
npx prisma generate                       # schema 有变化时
npm run migrate                           # 数据库有新迁移时
pm2 restart quiz-points-api
```

## 🆘 常见问题

**Q1：前端请求 `/api/*` 报 404**
→ 检查 Nginx 的 `location /api/` 块是否正确，`proxy_pass` 地址是否含端口。

**Q2：Cookie 不生效、每次刷新都要重新登录**
→ 检查 `.env` 的 `COOKIE_DOMAIN` 是否与访问域名匹配，生产环境必须 `COOKIE_SECURE=true` 且站点用 HTTPS。

**Q3：管理员账号忘记密码**
→ 可以在服务器直接改数据库：
```bash
cd /www/wwwroot/quiz-fun/server
node -e "const bcrypt=require('bcrypt');bcrypt.hash('新密码',10).then(h=>console.log(h))"
# 拿到 hash 后用 sqlite3 命令更新 User 表的 passwordHash 字段
```

**Q4：订单 24 小时未确认自动过期没生效**
→ 检查 pm2 日志：`pm2 logs quiz-points-api --lines 100`，查找 `orderCleanup` 输出；如未运行，可能是 index.js 未正确 require jobs/orderCleanup。

**Q5：用户反馈充值后迟迟不到账**
→ 登录管理后台 → 订单审核 → 找到 `claimed` 状态的订单 → 手动点击"通过"。本期无自动化支付网关，所有订单需人工核验。

## 📊 监控建议

- 每天早晨花 3 分钟扫一眼：管理后台 → 数据概览 → 看累计/今日的 4 个数字是否合理
- 每周导出一次用户 CSV，本地备份
- 关注"风控告警"tab，如有 `daily_points_spike` 或 `suspicious_invite` 告警即时复查

## 🎯 下一步建议

本期（青铜版）是积分系统的 MVP。跑 2 周数据后参考 [requirements.md · 成功标准](../.codebuddy/plan/points-system/requirements.md) 决定是否升级到白银版（七日签到、首充双倍、月卡会员、真实支付接口）。
