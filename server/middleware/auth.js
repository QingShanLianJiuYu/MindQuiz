/**
 * 鉴权中间件
 * - requireAuth: 必须登录
 * - optionalAuth: 可选登录（未登录也放行，但 req.user 为 null）
 * - requireAdmin: 必须是管理员
 *
 * Token 来源：优先 httpOnly Cookie (name=token)，兼容 Authorization: Bearer xxx
 */
const { verify } = require('../utils/jwt');
const prisma = require('../db/prisma');

function extractToken(req) {
  if (req.cookies && req.cookies.token) return req.cookies.token;
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7);
  return null;
}

async function loadUser(token) {
  if (!token) return null;
  const payload = verify(token);
  if (!payload || !payload.uid) return null;
  const user = await prisma.user.findUnique({
    where: { id: payload.uid },
    select: {
      id: true,
      email: true,
      points: true,
      role: true,
      invitedById: true,
      createdAt: true,
    },
  });
  return user;
}

function expectedAccountChanged(req, user) {
  const expectedAccount = req.get('X-MindQuiz-Account');
  return expectedAccount !== undefined && expectedAccount !== String(user.id);
}

function rejectChangedAccount(res) {
  return res.status(409).json({ code: 'ACCOUNT_CHANGED', message: '登录账号已切换，请重试' });
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    const user = await loadUser(token);
    if (!user) {
      return res.status(401).json({ code: 401, message: '未登录或登录已过期' });
    }
    if (expectedAccountChanged(req, user)) return rejectChangedAccount(res);
    req.user = user;
    next();
  } catch (e) {
    next(e);
  }
}

async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    const user = await loadUser(token);
    req.user = user || null;
    next();
  } catch (e) {
    next(e);
  }
}

async function requireAdmin(req, res, next) {
  try {
    const token = extractToken(req);
    const user = await loadUser(token);
    if (!user) {
      return res.status(401).json({ code: 401, message: '未登录' });
    }
    if (user.role !== 'admin') {
      return res.status(403).json({ code: 403, message: '权限不足' });
    }
    if (expectedAccountChanged(req, user)) return rejectChangedAccount(res);
    req.user = user;
    next();
  } catch (e) {
    next(e);
  }
}

module.exports = { requireAuth, optionalAuth, requireAdmin };
