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
const { addPoints, checkPointsRisk, getLogs } = require('../services/pointsService');
const { runOperation, writeTransaction } = require('../services/writeTransaction');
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
    const userId = req.user.id;
    const outcome = await writeTransaction(async (tx) => {
      const today = todayStr();
      const updated = await tx.user.updateMany({
        where: { id: userId, OR: [{ lastSigninDate: null }, { lastSigninDate: { not: today } }] },
        data: { lastSigninDate: today },
      });
      if (!updated.count) {
        const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { points: true } });
        return {
          status: 400,
          body: { code: 'ALREADY_SIGNED', message: '今日已签到，请明天再来', data: { points: user.points, todaySigned: true } },
        };
      }
      const delta = config.points.signinDaily;
      const result = await addPoints(tx, userId, delta, 'signin', { date: today });
      return {
        status: 200,
        body: { code: 0, message: `签到成功 +${delta} 积分`, data: { delta, points: result.points, date: today } },
      };
    });

    if (outcome.status === 200 && config.points.signinDaily > 0) checkPointsRisk(userId);
    res.status(outcome.status).json(outcome.body);
  } catch (err) {
    next(err);
  }
});

// ========== 消耗积分做测试 ==========
// maxCharge=0 permits a free completion or a quote. A paid confirmation
// supplies its quoted maximum and attemptId. Legacy unkeyed requests still work.
router.post('/consume', async (req, res, next) => {
  try {
    const { testId, maxCharge, attemptId } = req.body || {};
    if (!testId || typeof testId !== 'string') {
      return res.status(400).json({ code: 400, message: 'testId 必填' });
    }
    if (maxCharge !== undefined && (!Number.isSafeInteger(maxCharge) || maxCharge < 0)) {
      return res.status(400).json({ code: 400, message: 'maxCharge 必须为非负整数' });
    }
    if (maxCharge > 0 && (typeof attemptId !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(attemptId))) {
      return res.status(400).json({ code: 400, message: '请提供本次扣费确认的 attemptId' });
    }

    const userId = req.user.id;
    const cost = config.points.perTest;
    const outcome = await runOperation({
      actorId: userId,
      action: 'consume',
      key: maxCharge > 0 ? attemptId : req.get('Idempotency-Key'),
      input: { testId, maxCharge },
    }, async (tx) => {
      const firstCompletion = await tx.$executeRaw`
        INSERT INTO "test_completions" ("user_id", "test_id") VALUES (${userId}, ${testId})
        ON CONFLICT ("user_id", "test_id") DO NOTHING
      `;
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { points: true } });
      if (firstCompletion) {
        return {
          status: 200,
          body: { code: 0, message: '首次体验，免费', data: { firstFree: true, charged: 0, points: user.points } },
        };
      }

      const completion = await tx.testCompletion.findUniqueOrThrow({ where: { userId_testId: { userId, testId } } });
      if (completion.unlockedPermanent) {
        return {
          status: 200,
          body: { code: 0, message: '已永久解锁，免费', data: { unlockedPermanent: true, charged: 0, points: user.points } },
        };
      }
      if (user.points < cost) {
        return {
          status: 402,
          body: { code: 'INSUFFICIENT_POINTS', message: '积分不足，请通过签到、邀请或充值获取积分', data: { required: cost, current: user.points } },
        };
      }
      if (maxCharge !== undefined && cost > maxCharge) {
        return {
          status: 200,
          cache: false,
          body: { code: 0, data: { confirmationRequired: true, required: cost, points: user.points } },
        };
      }

      const result = await addPoints(tx, userId, -cost, 'consume', { testId });
      return {
        status: 200,
        body: { code: 0, message: `已消耗 ${cost} 积分`, data: { charged: cost, points: result.points } },
      };
    });
    res.status(outcome.status).json(outcome.body);
  } catch (err) {
    next(err);
  }
});

// ========== 分享返积分 ==========
router.post('/share-reward', async (req, res, next) => {
  try {
    const { testId, channel } = req.body || {};
    if ((testId != null && (typeof testId !== 'string' || testId.length > 160)) ||
        (channel != null && (typeof channel !== 'string' || channel.length > 50))) {
      return res.status(400).json({ code: 400, message: '分享标识格式不正确' });
    }
    const userId = req.user.id;
    const delta = config.points.shareReward;
    const dailyLimit = config.points.dailyShareLimit;
    const meta = { testId: testId || null, channel: channel || 'unknown' };
    const outcome = await runOperation({ actorId: userId, action: 'share', key: req.get('Idempotency-Key'), input: meta }, async (tx) => {
      const today = todayStr();
      const incremented = await tx.user.updateMany({
        where: { id: userId, lastShareDate: today, dailyShareCount: { lt: dailyLimit } },
        data: { dailyShareCount: { increment: 1 } },
      });
      const started = !incremented.count && dailyLimit > 0 && await tx.user.updateMany({
        where: { id: userId, OR: [{ lastShareDate: null }, { lastShareDate: { not: today } }] },
        data: { lastShareDate: today, dailyShareCount: 1 },
      });
      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId }, select: { points: true, lastShareDate: true, dailyShareCount: true },
      });
      const todayCount = user.lastShareDate === today ? user.dailyShareCount : 0;
      if (!incremented.count && !started?.count) {
        return {
          status: 400,
          body: {
            code: 'SHARE_LIMIT_REACHED', message: `今日分享积分已领完（每日上限 ${dailyLimit} 次）`,
            data: { points: user.points, todayCount },
          },
        };
      }
      const result = await addPoints(tx, userId, delta, 'share', meta);
      return {
        status: 200,
        body: { code: 0, message: `分享成功 +${delta} 积分`, data: { delta, points: result.points, todayCount, dailyLimit } },
      };
    });
    if (outcome.status === 200 && !outcome.replayed && delta > 0) checkPointsRisk(userId);
    res.status(outcome.status).json(outcome.body);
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
