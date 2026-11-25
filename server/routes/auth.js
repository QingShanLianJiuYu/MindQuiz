/**
 * 认证路由 /api/auth/*
 * - POST /register  注册（邮箱+密码，支持邀请码，赠送 100 积分）
 * - POST /login     登录
 * - POST /logout    登出
 *
 * Token 存入 httpOnly Cookie。
 * 邀请处理放在 register 内：双方各 +50 积分（同 IP/指纹则标记待审核延迟发放）。
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');

const prisma = require('../db/prisma');
const config = require('../config');
const { sign, cookieOptions } = require('../utils/jwt');
const { isValidEmail, getClientIp, todayStr } = require('../utils/helpers');
const { checkRegisterRisk, isSuspiciousInvite, recordAlert } = require('../services/riskControl');
const { addPoints } = require('../services/pointsService');

const router = express.Router();

// 注册/登录单独限频：每 IP 每分钟 10 次
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 429, message: '操作过于频繁，请稍后重试' },
});

// ========== 注册 ==========
router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const { email, password, inviteCode, fingerprint } = req.body || {};
    const ip = getClientIp(req);

    if (!isValidEmail(email)) {
      return res.status(400).json({ code: 400, message: '邮箱格式不正确' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ code: 400, message: '密码至少 6 位' });
    }

    // 查重
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ code: 400, message: '该邮箱已被注册' });
    }

    // 风控
    const risk = await checkRegisterRisk({ fingerprint, ip });
    if (risk.blocked) {
      await recordAlert({
        type: risk.reason === 'fingerprint_limit' ? 'fingerprint_collision' : 'ip_limit',
        detail: { fingerprint, ip, count: risk.count },
      });
      return res.status(429).json({
        code: 429,
        message: risk.reason === 'fingerprint_limit'
          ? '此设备 24 小时内注册账号过多，请稍后再试'
          : '此网络注册请求过多，请稍后再试',
      });
    }

    // 解析邀请人
    let inviterId = null;
    if (inviteCode) {
      const inviter = await prisma.user.findUnique({
        where: { id: Number(inviteCode) || -1 },
      });
      if (inviter) inviterId = inviter.id;
    }

    // 创建用户
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        points: 0, // 先 0，再通过 addPoints 发放奖励以保证流水完整
        deviceFingerprint: fingerprint || null,
        ip: ip || null,
        invitedById: inviterId,
      },
    });

    // 注册送 100 积分（写入流水）
    await addPoints(user.id, config.points.registerBonus, 'register', { email });

    // 审计日志
    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'register',
        target: email,
        detail: JSON.stringify({ fingerprint: fingerprint || null, ip }),
        ip,
      },
    });

    // 处理邀请关系（在任务 4 中会扩展每日上限、异步发积分等细节，这里先完成基础闭环）
    if (inviterId) {
      await handleInvitation({
        inviterId,
        inviteeId: user.id,
        inviteeIp: ip,
        inviteeFingerprint: fingerprint,
      });
    }

    // 重新读取最新积分
    const fresh = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, email: true, points: true, role: true, createdAt: true },
    });

    // 签发 JWT
    const token = sign({ uid: user.id, role: user.role });
    res.cookie('token', token, cookieOptions());

    return res.json({ code: 0, message: '注册成功', data: { user: fresh, token } });
  } catch (err) {
    next(err);
  }
});

// ========== 登录 ==========
router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ code: 400, message: '邮箱或密码格式错误' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(400).json({ code: 400, message: '邮箱未注册' });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(400).json({ code: 400, message: '密码错误' });
    }

    const token = sign({ uid: user.id, role: user.role });
    res.cookie('token', token, cookieOptions());

    return res.json({
      code: 0,
      message: '登录成功',
      data: {
        user: {
          id: user.id,
          email: user.email,
          points: user.points,
          role: user.role,
          createdAt: user.createdAt,
        },
        token,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ========== 登出 ==========
router.post('/logout', (req, res) => {
  res.clearCookie('token', { path: '/' });
  res.json({ code: 0, message: '已登出' });
});

// ========== 内部：处理邀请关系 ==========
/**
 * 基础的邀请处理：
 * - 写入 invitations 表
 * - 根据邀请人当日上限与可疑判定，决定 approved / pending_review
 * - approved：双方各 +50 积分
 * - pending_review：记录风控告警 + 延迟发放（由管理员审核或定时任务）
 */
async function handleInvitation({ inviterId, inviteeId, inviteeIp, inviteeFingerprint }) {
  // 避免重复建立
  const exists = await prisma.invitation.findUnique({ where: { inviteeId } });
  if (exists) return;

  // 每日上限检查
  const inviter = await prisma.user.findUnique({ where: { id: inviterId } });
  const today = todayStr();
  const todayCount = inviter.lastInviteDate === today ? inviter.dailyInviteCount : 0;
  if (todayCount >= config.points.dailyInviteLimit) {
    // 达到当日上限：仍建立邀请关系但不发积分，被邀请人仍保留邀请人信息
    await prisma.invitation.create({
      data: {
        inviterId,
        inviteeId,
        status: 'pending_review',
      },
    });
    return;
  }

  // 可疑邀请
  const suspicious = await isSuspiciousInvite(inviterId, {
    ip: inviteeIp,
    fingerprint: inviteeFingerprint,
  });

  const status = suspicious ? 'pending_review' : 'approved';
  await prisma.invitation.create({
    data: { inviterId, inviteeId, status },
  });

  if (suspicious) {
    await recordAlert({
      userId: inviterId,
      type: 'same_ip_invite',
      detail: { inviteeId, ip: inviteeIp, fingerprint: inviteeFingerprint },
    });
    return;
  }

  // approved：双方各发 50 积分
  await addPoints(inviterId, config.points.inviteBonus, 'invite', {
    role: 'inviter',
    inviteeId,
  });
  await addPoints(inviteeId, config.points.inviteBonus, 'invite', {
    role: 'invitee',
    inviterId,
  });

  // 更新邀请人当日计数
  await prisma.user.update({
    where: { id: inviterId },
    data: {
      dailyInviteCount: todayCount + 1,
      lastInviteDate: today,
    },
  });
}

module.exports = router;
