/**
 * 用户相关路由 /api/user/*
 * - GET  /me       当前用户信息
 * - POST /migrate  合并 localStorage 老数据（已解锁测试、历史记录）
 */
const express = require('express');
const prisma = require('../db/prisma');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// ========== 获取当前用户 ==========
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const { id, email, points, role, createdAt, invitedById } = req.user;

    // 附加：邀请统计（用于个人中心展示）
    const [inviteCount, unlockedCount] = await Promise.all([
      prisma.invitation.count({ where: { inviterId: id, status: 'approved' } }),
      prisma.testCompletion.count({ where: { userId: id, unlockedPermanent: true } }),
    ]);

    res.json({
      code: 0,
      data: {
        id,
        email,
        points,
        role,
        createdAt,
        invitedById,
        inviteLink: `/?invite=${id}`,
        stats: {
          inviteCount,
          unlockedPermanentCount: unlockedCount,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// ========== 老数据迁移 ==========
/**
 * 兼容旧调用方。浏览器登录流程不会自动提交归属未确认的本地数据。
 * body: {
 *   unlockedTests: string[]  // v1 paywall 的 quiz_unlocked_tests
 *   completedTests: { testId, completedAt }[]  // 可选：已完成测试列表
 * }
 */
router.post('/migrate', requireAuth, async (req, res, next) => {
  try {
    const { unlockedTests = [], completedTests = [] } = req.body || {};
    const userId = req.user.id;

    const ops = [];

    // 迁移永久解锁
    for (const testId of unlockedTests) {
      if (!testId || typeof testId !== 'string') continue;
      ops.push(
        prisma.testCompletion.upsert({
          where: { userId_testId: { userId, testId } },
          update: { unlockedPermanent: true },
          create: { userId, testId, unlockedPermanent: true },
        })
      );
    }

    // 迁移已完成测试（仅记录首次完成时间，作为"首次免费"依据）
    for (const it of completedTests) {
      if (!it || !it.testId) continue;
      ops.push(
        prisma.testCompletion.upsert({
          where: { userId_testId: { userId, testId: it.testId } },
          update: {},
          create: { userId, testId: it.testId },
        })
      );
    }

    await Promise.all(ops);

    res.json({
      code: 0,
      message: '数据已合并',
      data: {
        unlockedMigrated: unlockedTests.length,
        completedMigrated: completedTests.length,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
