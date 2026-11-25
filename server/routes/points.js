/**
 * 积分路由 /api/points/*
 * - POST /signin         每日签到 +10
 * - POST /consume        消耗积分做测试（20/次，首次免费，已解锁豁免）
 * - POST /share-reward   分享返积分 +5（日限 3 次）
 * - GET  /log            积分流水
 * - GET  /status         返回签到/分享状态等前端状态
 */
const express = require('express');
const rateLimit = require('express-rate-limit');

const prisma = require('../db/prisma');
const config = require('../config');
const { requireAuth } = require('../middleware/auth');
const { addPoints, getLogs } = require('../services/pointsService');
const { todayStr } = require('../utils/helpers');

const router = express.Router();

// 积分相关接口统一限频：每 IP 每分钟 30 次
const pointsLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 429, message: '操作过于频繁，请稍后再试' },
});

router.use(requireAuth);
router.use(pointsLimiter);

// ========== 每日签到 ==========
router.post('/signin', async (req, res, next) => {
  try {
    const today = todayStr();
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (user.lastSigninDate === today) {
      return res.status(400).json({
        code: 'ALREADY_SIGNED',
        message: '今日已签到，请明天再来',
        data: { points: user.points, todaySigned: true },
      });
    }

    const result = await addPoints(user.id, config.points.signinDaily, 'signin', {
      date: today,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastSigninDate: today },
    });

    res.json({
      code: 0,
      message: `签到成功 +${config.points.signinDaily} 积分`,
      data: {
        delta: config.points.signinDaily,
        points: result.points,
        date: today,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ========== 消耗积分做测试 ==========
/**
 * body: { testId: string }
 * 逻辑：
 * 1. 如果 test_completions 不存在该用户+该测试 → 首次免费，记录完成时间
 * 2. 如果已完成且 unlockedPermanent=true → v1 老解锁用户，豁免
 * 3. 否则 → 扣 20 积分
 */
router.post('/consume', async (req, res, next) => {
  try {
    const { testId } = req.body || {};
    if (!testId || typeof testId !== 'string') {
      return res.status(400).json({ code: 400, message: 'testId 必填' });
    }

    const userId = req.user.id;
    const existing = await prisma.testCompletion.findUnique({
      where: { userId_testId: { userId, testId } },
    });

    // 情况 1：首次完成，免费 + 记录
    if (!existing) {
      await prisma.testCompletion.create({
        data: { userId, testId },
      });
      const fresh = await prisma.user.findUnique({
        where: { id: userId },
        select: { points: true },
      });
      return res.json({
        code: 0,
        message: '首次体验，免费',
        data: {
          firstFree: true,
          charged: 0,
          points: fresh.points,
        },
      });
    }

    // 情况 2：已永久解锁
    if (existing.unlockedPermanent) {
      const fresh = await prisma.user.findUnique({
        where: { id: userId },
        select: { points: true },
      });
      return res.json({
        code: 0,
        message: '已永久解锁，免费',
        data: {
          unlockedPermanent: true,
          charged: 0,
          points: fresh.points,
        },
      });
    }

    // 情况 3：扣积分
    try {
      const result = await addPoints(userId, -config.points.perTest, 'consume', { testId });
      return res.json({
        code: 0,
        message: `已消耗 ${config.points.perTest} 积分`,
        data: {
          charged: config.points.perTest,
          points: result.points,
        },
      });
    } catch (e) {
      if (e.code === 'INSUFFICIENT_POINTS') {
        return res.status(402).json({
          code: 'INSUFFICIENT_POINTS',
          message: '积分不足，请通过签到、邀请或充值获取积分',
          data: {
            required: config.points.perTest,
            current: e.currentPoints,
          },
        });
      }
      throw e;
    }
  } catch (err) {
    next(err);
  }
});

// ========== 分享返积分 ==========
router.post('/share-reward', async (req, res, next) => {
  try {
    const { testId, channel } = req.body || {};
    const today = todayStr();
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    const todayCount = user.lastShareDate === today ? user.dailyShareCount : 0;
    if (todayCount >= config.points.dailyShareLimit) {
      return res.status(400).json({
        code: 'SHARE_LIMIT_REACHED',
        message: `今日分享积分已领完（每日上限 ${config.points.dailyShareLimit} 次）`,
        data: { points: user.points, todayCount },
      });
    }

    const result = await addPoints(user.id, config.points.shareReward, 'share', {
      testId: testId || null,
      channel: channel || 'unknown',
    });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        dailyShareCount: todayCount + 1,
        lastShareDate: today,
      },
    });

    res.json({
      code: 0,
      message: `分享成功 +${config.points.shareReward} 积分`,
      data: {
        delta: config.points.shareReward,
        points: result.points,
        todayCount: todayCount + 1,
        dailyLimit: config.points.dailyShareLimit,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ========== 积分流水 ==========
router.get('/log', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize, 10) || 30));
    const data = await getLogs(req.user.id, { page, pageSize });
    res.json({ code: 0, data });
  } catch (err) {
    next(err);
  }
});

// ========== 前端状态总览 ==========
/**
 * 返回：签到状态、今日分享次数、积分、每日限制数值等，便于前端一次性渲染个人中心
 */
router.get('/status', async (req, res, next) => {
  try {
    const today = todayStr();
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        points: true,
        lastSigninDate: true,
        lastShareDate: true,
        dailyShareCount: true,
        dailyInviteCount: true,
        lastInviteDate: true,
      },
    });

    res.json({
      code: 0,
      data: {
        points: user.points,
        signedToday: user.lastSigninDate === today,
        shareTodayCount: user.lastShareDate === today ? user.dailyShareCount : 0,
        shareDailyLimit: config.points.dailyShareLimit,
        inviteTodayCount: user.lastInviteDate === today ? user.dailyInviteCount : 0,
        inviteDailyLimit: config.points.dailyInviteLimit,
        rules: {
          signin: config.points.signinDaily,
          share: config.points.shareReward,
          invite: config.points.inviteBonus,
          perTest: config.points.perTest,
          register: config.points.registerBonus,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
