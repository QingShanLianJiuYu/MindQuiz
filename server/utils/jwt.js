/**
 * JWT 签发与校验
 */
const jwt = require('jsonwebtoken');
const config = require('../config');
const algorithm = 'HS256';

function sign(payload) {
  return jwt.sign(payload, config.jwtSecret, { algorithm, expiresIn: config.jwtExpiresIn });
}

function verify(token) {
  try {
    return jwt.verify(token, config.jwtSecret, { algorithms: [algorithm] });
  } catch (e) {
    return null;
  }
}

/**
 * 获取 cookie 选项（生产环境 secure + sameSite）
 */
function cookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7d
    path: '/',
  };
}

module.exports = { sign, verify, cookieOptions };
