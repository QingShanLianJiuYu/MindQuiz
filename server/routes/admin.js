/**
 * 管理后台路由 /api/admin/*
 * - GET  /stats                 数据概览
 * - GET  /orders                订单列表（支持 status 筛选）
 * - POST /orders/:id/approve    通过订单（入账积分）
 * - POST /orders/:id/reject     拒绝订单
 * - GET  /users                 用户列表
 * - POST /users/:id/adjust-points 手动加减积分
 * - GET  /alerts                风控告警列表
 * - GET  /audit                 审计日志列表
 * - GET  /stats/export          导出 CSV
 */
const express = require('express');
const prisma = require('../db/prisma');
const { requireAdmin } = require('../middleware/auth');
const { addPoints, checkPointsRisk, MAX_POINTS } = require('../services/pointsService');
const { runOperation, writeTransaction } = require('../services/writeTransaction');
const { startOfToday } = require('../utils/helpers');

const router = express.Router();
router.use(requireAdmin);

// ========== 数据概览 ==========
router.get('/stats', async (req, res, next) => {
  try {
    const today = startOfToday();
    const [
      totalUsers,
      todayUsers,
      totalTests,
      todayTests,
      totalConsumedAgg,
      todayConsumedAgg,
      totalRechargedAgg,
      todayRechargedAgg,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: today } } }),
      prisma.pointsLog.count({ where: { type: 'consume' } }),
      prisma.pointsLog.count({ where: { type: 'consume', createdAt: { gte: today } } }),
      prisma.pointsLog.aggregate({ _sum: { delta: true }, where: { type: 'consume' } }),
      prisma.pointsLog.aggregate({
        _sum: { delta: true },
        where: { type: 'consume', createdAt: { gte: today } },
      }),
      prisma.order.aggregate({ _sum: { amount: true }, where: { status: 'approved' } }),
      prisma.order.aggregate({
        _sum: { amount: true },
        where: { status: 'approved', createdAt: { gte: today } },
      }),
    ]);

    res.json({
      code: 0,
      data: {
        totalUsers,
        todayUsers,
        totalTests,
        todayTests,
        totalConsumedPoints: Math.abs(totalConsumedAgg._sum.delta || 0),
        todayConsumedPoints: Math.abs(todayConsumedAgg._sum.delta || 0),
        totalRechargedAmount: totalRechargedAgg._sum.amount || 0,
        todayRechargedAmount: todayRechargedAgg._sum.amount || 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ========== 订单列表 ==========
router.get('/orders', async (req, res, next) => {
  try {
    const status = req.query.status || undefined;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize, 10) || 30));
    const where = status ? { status } : {};
    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: { id: true, email: true } } },
      }),
    ]);
    res.json({ code: 0, data: { total, page, pageSize, items: orders } });
  } catch (err) {
    next(err);
  }
});

async function transitionOrder(tx, id, status) {
  const updated = await tx.order.updateMany({
    where: { id, status: { in: ['pending', 'claimed'] } },
    data: { status },
  });
  const order = await tx.order.findUnique({
    where: { id }, select: { userId: true, amount: true, points: true, status: true },
  });
  if (!order) return { status: 404, body: { code: 404, message: '订单不存在' } };
  if (!updated.count) return { status: 400, body: { code: 400, message: `订单状态 ${order.status} 不能再审核` } };
  return { order };
}

// ========== 订单通过 ==========
router.post('/orders/:id/approve', async (req, res, next) => {
  try {
    const { id } = req.params;
    const outcome = await writeTransaction(async (tx) => {
      const transition = await transitionOrder(tx, id, 'approved');
      if (!transition.order) return transition;
      const { userId, points, amount } = transition.order;
      await addPoints(tx, userId, points, 'recharge', { orderId: id, amount });
      await tx.auditLog.create({
        data: {
          actorId: req.user.id,
          action: 'recharge_approved',
          target: id,
          detail: JSON.stringify({ userId, points }),
        },
      });
      return { status: 200, body: { code: 0, message: '已通过并入账', data: { orderId: id, points } }, userId };
    });
    if (outcome.userId && outcome.body.data.points > 0) checkPointsRisk(outcome.userId);
    res.status(outcome.status).json(outcome.body);
  } catch (err) {
    next(err);
  }
});

// ========== 订单拒绝 ==========
router.post('/orders/:id/reject', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason = '' } = req.body || {};
    if (typeof reason !== 'string' || reason.length > 500) {
      return res.status(400).json({ code: 400, message: '审核备注必须为 500 字以内的文本' });
    }
    const outcome = await writeTransaction(async (tx) => {
      const transition = await transitionOrder(tx, id, 'rejected');
      if (!transition.order) return transition;
      await tx.auditLog.create({
        data: { actorId: req.user.id, action: 'order_rejected', target: id, detail: JSON.stringify({ reason }) },
      });
      return { status: 200, body: { code: 0, message: '已拒绝' } };
    });
    res.status(outcome.status).json(outcome.body);
  } catch (err) {
    next(err);
  }
});

// ========== 用户列表 ==========
router.get('/users', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize, 10) || 30));
    const keyword = (req.query.keyword || '').trim();
    const where = keyword ? { email: { contains: keyword } } : {};
    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          email: true,
          points: true,
          role: true,
          invitedById: true,
          createdAt: true,
          lastSigninDate: true,
        },
      }),
    ]);
    res.json({ code: 0, data: { total, page, pageSize, items: users } });
  } catch (err) {
    next(err);
  }
});

// ========== 手动加减积分 ==========
router.post('/users/:id/adjust-points', async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    const { delta, reason = '' } = req.body || {};
    if (!Number.isInteger(userId) || userId < 1 || userId > MAX_POINTS) {
      return res.status(400).json({ code: 400, message: '用户编号必须为有效整数' });
    }
    if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > MAX_POINTS) {
      return res.status(400).json({ code: 400, message: 'delta 必须为有效的非零整数' });
    }
    if (typeof reason !== 'string' || reason.length > 500) {
      return res.status(400).json({ code: 400, message: '调整备注必须为 500 字以内的文本' });
    }
    const actorId = req.user.id;
    const outcome = await runOperation({
      actorId, action: 'adjust_points', key: req.get('Idempotency-Key'), input: { userId, delta, reason },
    }, async (tx) => {
      const result = await addPoints(tx, userId, delta, 'admin_adjust', { operator: actorId });
      await tx.auditLog.create({
        data: {
          actorId, action: 'admin_adjust_points', target: String(userId), detail: JSON.stringify({ delta, reason }),
        },
      });
      return { status: 200, body: { code: 0, message: '已调整', data: { userId, points: result.points } } };
    });
    if (outcome.status === 200 && !outcome.replayed && delta > 0) checkPointsRisk(userId);
    res.status(outcome.status).json(outcome.body);
  } catch (err) {
    if (err.code === 'INSUFFICIENT_POINTS') {
      return res.status(400).json({ code: 400, message: '扣除金额超过用户余额' });
    }
    if (err.code === 'POINTS_LIMIT') {
      return res.status(400).json({ code: 400, message: '调整后积分超出范围' });
    }
    if (err.code === 'USER_NOT_FOUND') {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }
    next(err);
  }
});

// ========== 风控告警 ==========
router.get('/alerts', async (req, res, next) => {
  try {
    const alerts = await prisma.riskAlert.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ code: 0, data: { items: alerts } });
  } catch (err) {
    next(err);
  }
});

// ========== 审计日志 ==========
router.get('/audit', async (req, res, next) => {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ code: 0, data: { items: logs } });
  } catch (err) {
    next(err);
  }
});

// ========== 导出 CSV ==========
function csvCell(value) {
  let text = String(value);
  // Keep text that spreadsheets might interpret as a formula as literal text.
  if (typeof value === 'string' && (/^[\t\r\n]/.test(text) || /^\s*[=+@\-＝＋＠－]/u.test(text))) {
    text = "'" + text;
  }
  return `"${text.replaceAll('"', '""')}"`;
}

router.get('/stats/export', async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, points: true, role: true, invitedById: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    const rows = [
      ['id', 'email', 'points', 'role', 'invited_by', 'created_at'],
      ...users.map((u) => [
        u.id,
        u.email,
        u.points,
        u.role,
        u.invitedById || '',
        u.createdAt.toISOString(),
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="users-${Date.now()}.csv"`);
    res.send('\ufeff' + csv); // BOM，Excel 打开不乱码
  } catch (err) {
    next(err);
  }
});

function csvCell(value) {
  let str = String(value);
  if (typeof value === 'string' && /^[\x00-\x20]*[=+@\-\t\r\n]/.test(str)) str = "'" + str;
  return `"${str.replace(/"/g, '""')}"`;
}

module.exports = router;
