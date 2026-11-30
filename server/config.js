/**
 * 配置加载与默认值
 * 统一集中管理环境变量，避免散落在各个文件。
 */
require('dotenv').config();
const { randomBytes } = require('node:crypto');

const toInt = (v, def) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : def;
};

const production = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET || '';
if (production) {
  if (
    jwtSecret.length < 32 ||
    /\s|change.?me|replace|example|placeholder|default|your.?secret/i.test(jwtSecret)
  ) {
    throw new Error('Production JWT_SECRET must be a strong, explicitly configured secret');
  }
}

const trustProxy = (process.env.TRUST_PROXY || '').trim();
if (trustProxy && trustProxy !== 'loopback') {
  throw new Error('TRUST_PROXY must be empty or loopback');
}

const config = {
  // 基础
  host: process.env.API_BIND_HOST || (production ? '127.0.0.1' : undefined),
  port: toInt(process.env.PORT, 3001),
  trustProxy: trustProxy || false,
  jwtSecret: jwtSecret || randomBytes(32).toString('hex'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: (process.env.CORS_ORIGIN ?? (production ? '' : 'http://localhost:5500,http://127.0.0.1:5500'))
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  // 管理员种子
  adminEmail: (process.env.ADMIN_EMAIL || '').trim(),
  adminPassword: process.env.ADMIN_PASSWORD || '',

  // 积分参数
  points: {
    registerBonus: toInt(process.env.POINTS_REGISTER_BONUS, 100),
    inviteBonus: toInt(process.env.POINTS_INVITE_BONUS, 50),
    signinDaily: toInt(process.env.POINTS_SIGNIN_DAILY, 10),
    shareReward: toInt(process.env.POINTS_SHARE_REWARD, 5),
    perTest: toInt(process.env.POINTS_PER_TEST, 20),
    dailyShareLimit: toInt(process.env.DAILY_SHARE_LIMIT, 3),
    dailyInviteLimit: toInt(process.env.DAILY_INVITE_LIMIT, 5),
  },

  // 风控
  risk: {
    registerLimitPerFingerprint: toInt(process.env.DAILY_REGISTER_LIMIT_PER_FINGERPRINT, 3),
    registerLimitPerIp: toInt(process.env.DAILY_REGISTER_LIMIT_PER_IP, 10),
    dailySpikeThreshold: toInt(process.env.POINTS_DAILY_SPIKE_THRESHOLD, 500),
  },

  // 充值档位（金额单位：分，积分单位：分）
  rechargeTiers: [
    { id: 't1', amount: 100, points: 100, label: '¥1' },
    { id: 't2', amount: 500, points: 500, label: '¥5' },
    { id: 't3', amount: 1000, points: 1000, label: '¥10' },
    { id: 't4', amount: 3000, points: 3000, label: '¥30' },
  ],
};

module.exports = config;
