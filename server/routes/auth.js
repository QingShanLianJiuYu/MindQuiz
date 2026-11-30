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
const { addPoints, checkPointsRisk, MAX_POINTS } = require('../services/pointsService');
const { writeTransaction } = require('../services/writeTransaction');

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
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ code: 400, message: '密码至少 6 位' });
    }

    if (fingerprint != null && (typeof fingerprint !== 'string' || fingerprint.length > 200)) {
      return res.status(400).json({ code: 400, message: '设备标识格式不正确' });
    }

    // 查重
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ code: 400, message: '该邮箱已被注册' });
    }

    // Cheap pre-check before hashing, followed by a check under the write lock.
    const risk = await checkRegisterRisk({ fingerprint, ip });
    if (risk.blocked) return rejectRegistration(res, risk);

    const inviteId = Number(inviteCode);
    const passwordHash = await bcrypt.hash(password, 10);
    const { user, invite } = await writeTransaction(async (tx) => {
      const created = await tx.user.create({
        data: { email, passwordHash, deviceFingerprint: fingerprint || null, ip: ip || null },
      });
      const currentRisk = await checkRegisterRisk({ fingerprint, ip }, tx, created.id);
      if (currentRisk.blocked) {
        const err = new Error('Registration risk threshold reached');
        err.registrationRisk = currentRisk;
        throw err;
      }
      await addPoints(tx, created.id, config.points.registerBonus, 'register');
      await tx.auditLog.create({ data: { actorId: created.id, action: 'register', target: String(created.id) } });

      let invite;
      if (Number.isInteger(inviteId) && inviteId > 0 && inviteId <= MAX_POINTS) {
        const inviter = await tx.user.findUnique({ where: { id: inviteId } });
        if (inviter && inviter.id !== created.id) {
          invite = await handleInvitation(tx, { inviter, inviteeId: created.id, ip, fingerprint });
        }
      }
      const user = await tx.user.findUniqueOrThrow({
        where: { id: created.id },
        select: { id: true, email: true, points: true, role: true, createdAt: true },
      });
      return { user, invite };
    });

    if (invite?.suspicious) {
      await recordAlert({ userId: inviteId, type: 'same_ip_invite', detail: { inviteeId: user.id } });
    }
    if (invite?.rewarded && config.points.inviteBonus > 0) checkPointsRisk(inviteId);
    if (config.points.registerBonus > 0 || (invite?.rewarded && config.points.inviteBonus > 0)) checkPointsRisk(user.id);

    const token = sign({ uid: user.id, role: user.role });
    res.cookie('token', token, cookieOptions());
    return res.json({ code: 0, message: '注册成功', data: { user, token } });
  } catch (err) {
    if (err.registrationRisk) return rejectRegistration(res, err.registrationRisk);
    if (err.code === 'P2002' && err.meta?.target?.includes('email')) {
      return res.status(400).json({ code: 400, message: '该邮箱已被注册' });
    }
    next(err);
  }
});

async function rejectRegistration(res, risk) {
  const sameDevice = risk.reason === 'fingerprint_limit';
  await recordAlert({ type: sameDevice ? 'fingerprint_collision' : 'ip_limit', detail: { count: risk.count } });
  return res.status(429).json({
    code: 429,
    message: sameDevice ? '此设备 24 小时内注册账号过多，请稍后再试' : '此网络注册请求过多，请稍后再试',
  });
}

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
  const options = cookieOptions();
  delete options.maxAge;
  res.clearCookie('token', options);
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
async function handleInvitation(tx, { inviter, inviteeId, ip, fingerprint }) {
  const inviterId = inviter.id;
  const today = todayStr();
  const todayCount = inviter.lastInviteDate === today ? inviter.dailyInviteCount : 0;
  const reachedLimit = todayCount >= config.points.dailyInviteLimit;
  const suspicious = !reachedLimit && isSuspiciousInvite(inviter, { ip, fingerprint });
  const rewarded = !reachedLimit && !suspicious;

  await tx.user.update({ where: { id: inviteeId }, data: { invitedById: inviterId } });
  await tx.invitation.create({
    data: { inviterId, inviteeId, status: rewarded ? 'approved' : 'pending_review' },
  });

  if (rewarded) {
    await addPoints(tx, inviterId, config.points.inviteBonus, 'invite', { role: 'inviter', inviteeId });
    await addPoints(tx, inviteeId, config.points.inviteBonus, 'invite', { role: 'invitee', inviterId });
    await tx.user.update({
      where: { id: inviterId },
      data: { dailyInviteCount: todayCount + 1, lastInviteDate: today },
    });
  }
  return { suspicious, rewarded };
}

module.exports = router;
