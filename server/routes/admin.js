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
const { addPoints } = require('../services/pointsService');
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

// ========== 订单通过 ==========
router.post('/orders/:id/approve', async (req, res, next) => {
  try {
    const { id } = req.params;
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) return res.status(404).json({ code: 404, message: '订单不存在' });
    if (!['pending', 'claimed'].includes(order.status)) {
      return res.status(400).json({ code: 400, message: `订单状态 ${order.status} 不能通过` });
    }
    // 更新订单状态 + 发积分（事务由 addPoints 保障）
    await prisma.order.update({
      where: { id },
      data: { status: 'approved' },
    });
    await addPoints(order.userId, order.points, 'recharge', { orderId: id, amount: order.amount });

    await prisma.auditLog.create({
      data: {
        actorId: req.user.id,
        action: 'recharge_approved',
        target: id,
        detail: JSON.stringify({ userId: order.userId, points: order.points }),
      },
    });

    res.json({ code: 0, message: '已通过并入账', data: { orderId: id, points: order.points } });
  } catch (err) {
    next(err);
  }
});

// ========== 订单拒绝 ==========
router.post('/orders/:id/reject', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) return res.status(404).json({ code: 404, message: '订单不存在' });
    await prisma.order.update({
      where: { id },
      data: { status: 'rejected' },
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.user.id,
        action: 'order_rejected',
        target: id,
        detail: JSON.stringify({ reason: reason || '' }),
      },
    });
    res.json({ code: 0, message: '已拒绝' });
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
    const { delta, reason } = req.body || {};
    if (!Number.isInteger(delta) || delta === 0) {
      return res.status(400).json({ code: 400, message: 'delta 必须为非零整数' });
    }
    const result = await addPoints(userId, delta, 'admin_adjust', {
      reason: reason || null,
      operator: req.user.id,
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.user.id,
        action: 'admin_adjust_points',
        target: String(userId),
        detail: JSON.stringify({ delta, reason: reason || '' }),
      },
    });
    res.json({ code: 0, message: '已调整', data: { userId, points: result.points } });
  } catch (err) {
    if (err.code === 'INSUFFICIENT_POINTS') {
      return res.status(400).json({ code: 400, message: '扣除金额超过用户余额' });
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

module.exports = router;
