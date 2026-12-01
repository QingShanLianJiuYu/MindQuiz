# 积分系统部署文档

以下步骤以 Node.js 22、同机 Nginx 和 PM2 为例。Nginx 模板中的历史域名和目录需要按获批的发布配置替换。

## 后端配置与数据库迁移

后端、SQLite 数据库、配置及仓库放在 Nginx 站点根目录之外。后端进程使用专用账户，并对数据库目录具有读写权限。已有部署升级前先备份数据库，并在隔离实例演练恢复。

首次部署时先创建 `DATABASE_URL` 指向的文件父目录（示例为 `/srv/mindquiz/data`）。将该目录归属后端专用账户并限制访问权限，确保进程能在同一目录写入 SQLite 数据库和日志文件。

```bash
cd /srv/mindquiz/server
npm ci --include=dev
cp .env.example .env         # 仅首次部署，保留已有运行配置
```

首次部署可从以下运行配置开始。限制配置文件权限，并在启动前设置独立的随机 `JWT_SECRET`。可用 `openssl rand -hex 32` 生成随机密钥并保存到服务的秘密配置。

```ini
NODE_ENV=production
API_BIND_HOST=127.0.0.1
PORT=3001
TRUST_PROXY=loopback
DATABASE_URL="file:/srv/mindquiz/data/quiz.db"
JWT_SECRET=""
CORS_ORIGIN="https://fun.yaoxing.store"
```

`CORS_ORIGIN` 使用实际前端 HTTPS 来源，同源站点也需要列入。生产环境的会话 Cookie 自动启用 Secure，并按主机隔离。积分配置项和默认值见 [后端环境变量模板](../server/.env.example)。

```bash
npm run prisma:generate
npx --no-install prisma migrate deploy
pm2 start index.js --name quiz-points-api
curl --fail http://127.0.0.1:3001/api/health
```

健康检查成功时返回包含 `"ok":true` 的 JSON。需要创建管理员时，通过受控环境变量传入获批的 `ADMIN_EMAIL` 和独立随机的 `ADMIN_PASSWORD`，执行 `npm run seed`。完成后从服务配置移除种子变量。管理员初始化会保留已存在管理员的密码。密码恢复按组织批准的流程处理，并先在隔离副本验证。

## Nginx 与公开文件

按 [Nginx 模板](fun.yaoxing.store.conf) 配置 `/api/` 反向代理。Nginx 覆写客户端 IP 头，将包括 OPTIONS 在内的所有 API 请求转发给应用，由后端核对 CORS 来源。仅当 Nginx 直接接收入站请求、应用监听环回地址时使用 `TRUST_PROXY=loopback`。代理拓扑变更前，在隔离环境验证客户端 IP 和限频。

Nginx 站点根目录只包含获批的静态资源。将首页、所需 JavaScript、CSS、图标和批准的图片复制到模板所用的 `/var/www/fun-quiz/public`。管理页面、充值页面及相关资产按首发范围发布。使用获批域名配置 HTTPS 和 HTTP 跳转，再用 `nginx -t` 校验配置。

本地使用显式白名单准备一个新的检查目录。默认范围是现有首页及其静态依赖。命令输出实际文件清单，供 MQ-001 核对。运行它只生成本地目录，正式站点范围及文件权限按发布审批决定。

```sh
staging_parent=$(mktemp -d)
node scripts/stage-public-site.mjs "$staging_parent/site"
python3 -m http.server 5509 --bind 127.0.0.1 --directory "$staging_parent/site"
```

已有管理员和充值页面需按批准范围分别选 `--admin`、`--recharge`。后者也包含原充值图片。默认包可用于游客答题回归，完整账号、充值及支付路径另按实际范围在隔离系统验证。

## 验收与更新

先在隔离实例中使用临时数据库、虚拟账号及模拟订单验证健康检查、登录与退出、管理权限、公开文件范围，以及 [积分端到端用例](../tests/points-e2e.md) 中纳入发布范围的核心路径。

后续发布在已审查的应用版本上安装锁定依赖、生成 Prisma 客户端并执行 `prisma migrate deploy`，再重启服务并检查健康状态。数据库备份、访问和恢复须遵循已确认的保留范围和审计要求。

隔离备份恢复演练可从装好锁定后端依赖并生成 Prisma 客户端的仓库根目录执行。使用 Node 22.16 或更新的 Node 22，脚本创建和自动清理临时 SQLite、迁移和合成记录。 [步骤和已执行结果](../docs/evidence/mq-v2/restore/README.md)

```sh
node scripts/rehearse-sqlite-restore.mjs
```
