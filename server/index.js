/**
 * 趣味测试站积分系统 · 后端服务入口
 *
 * 启动：
 *   npm install
 *   npm run prisma:migrate   （首次建表）
 *   npm run seed             （插入管理员）
 *   npm start                （启动服务，默认 3001 端口）
 */
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');

const config = require('./config');

const app = express();

// ========== 基础中间件 ==========
app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// CORS：允许配置中的前端域名 + 携带 Cookie
const originDenied = new Error('Origin not allowed');
app.use(
  cors({
    origin: (origin, cb) => {
      // 同源或无 Origin（如 curl）直接放行
      if (!origin) return cb(null, true);
      if (config.corsOrigins.includes(origin)) return cb(null, true);
      return cb(originDenied);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '256kb' }));
app.use(cookieParser());

// 全局限频：每 IP 每分钟 120 次（API 总体保护）
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 429, message: '请求过于频繁，请稍后再试' },
});
app.use('/api/', globalLimiter);

// ========== 健康检查 ==========
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString(), service: 'points-system' });
});

// ========== 路由挂载 ==========
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const pointsRoutes = require('./routes/points');
const ordersRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/points', pointsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/admin', adminRoutes);

// ========== 静态资源（可选：管理后台页面） ==========
// 管理后台 admin.html 将在任务 9 中创建
const rootDir = path.resolve(__dirname, '..');
app.use('/admin', express.static(path.join(rootDir, 'admin'), { index: 'admin.html' }));

// ========== 统一错误处理 ==========
app.use((err, req, res, next) => {
  if (res.headersSent) return next(new Error('Response interrupted'));
  if (err === originDenied) {
    return res.status(403).json({ code: 403, message: '请求来源不允许' });
  }
  if (err.type === 'entity.parse.failed' || err.type === 'request.size.invalid' || err.type === 'request.aborted') {
    return res.status(400).json({ code: 400, message: '请求格式不正确' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ code: 413, message: '请求内容过大' });
  }
  if (err.type === 'charset.unsupported' || err.type === 'encoding.unsupported') {
    return res.status(415).json({ code: 415, message: '请求编码不受支持' });
  }
  console.error('[api] 请求处理失败');
  res.status(500).json({ code: 500, message: '服务器内部错误' });
});

// 404
app.use((req, res) => {
  res.status(404).json({ code: 404, message: 'Not Found' });
});

// ========== 启动 ==========
if (require.main === module) {
  app.listen(config.port, config.host, () => {
    console.log(`[server] 积分系统服务已启动: http://localhost:${config.port}`);
    console.log(`[server] 健康检查: http://localhost:${config.port}/api/health`);

    // 启动订单清理定时任务（每小时一次，取消超过 24h 未支付的订单）
    const { startOrderCleanupJob } = require('./jobs/orderCleanup');
    startOrderCleanupJob();
  });
}

module.exports = app;
