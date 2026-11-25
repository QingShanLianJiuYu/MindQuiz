/**
 * 工具函数集合
 */

/**
 * 获取今日 YYYY-MM-DD（本地时间）
 */
function todayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * 获取今日开始的 Date
 */
function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * 获取 N 小时前的 Date
 */
function hoursAgo(n) {
  return new Date(Date.now() - n * 3600 * 1000);
}

/**
 * 从请求对象提取真实 IP（配合 trust proxy）
 */
function getClientIp(req) {
  return (
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.ip ||
    req.connection?.remoteAddress ||
    ''
  );
}

/**
 * 简单邮箱格式校验
 */
function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

module.exports = { todayStr, startOfToday, hoursAgo, getClientIp, isValidEmail };
