/**
 * 充值订单路由 /api/orders/*
 * - GET  /tiers    获取充值档位
 * - POST /create   创建订单（返回订单号+收款码）
 * - POST /confirm  用户上报已付款（带凭证）
 * - GET  /:id      查询订单详情
 * - GET  /mine     当前用户订单列表
 *
 * 本期仍使用个人收款码 + 人工核验模式。
 */
const express = require('express');
const rateLimit = require('express-rate-limit');
const { randomInt } = require('node:crypto');

const prisma = require('../db/prisma');
const config = require('../config');
const { requireAuth } = require('../middleware/auth');
const { runOperation } = require('../services/writeTransaction');

const router = express.Router();
const payMethods = ['wechat', 'alipay'];
const orderSummary = { id: true, amount: true, points: true, status: true, payMethod: true, createdAt: true };

// 生成订单号：ORD + yyyyMMddHHmmss + 6位随机
function genOrderId() {
  const d = new Date();
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const ts = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const rand = randomInt(36 ** 6).toString(36).toUpperCase().padStart(6, '0');
  return `ORD${ts}${rand}`;
}

router.use(requireAuth);

const orderLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 429, message: '操作过于频繁' },
});
router.use(orderLimiter);

// ========== 获取档位 ==========
router.get('/tiers', (req, res) => {
  res.json({
    code: 0,
    data: {
      tiers: config.rechargeTiers,
      payMethods,
      qrCodeUrl: '/assets/pay.jpg', // 前端共用收款码
    },
  });
});

// ========== 创建订单 ==========
router.post('/create', async (req, res, next) => {
  try {
    const { tierId, payMethod } = req.body || {};
    const tier = config.rechargeTiers.find((t) => t.id === tierId);
    if (!tier) {
      return res.status(400).json({ code: 400, message: '无效的充值档位' });
    }
    if (!payMethods.includes(payMethod)) {
      return res.status(400).json({ code: 400, message: '支付方式不正确' });
    }

    const userId = req.user.id;
    const outcome = await runOperation({
      actorId: userId, action: 'create_order', key: req.get('Idempotency-Key'), input: { tierId, payMethod },
    }, async (tx) => {
      const order = await tx.order.create({
        data: { id: genOrderId(), userId, amount: tier.amount, points: tier.points, payMethod },
        select: orderSummary,
      });
      return {
        status: 200,
        body: { code: 0, message: '订单已创建，请扫码支付', data: { order, qrCodeUrl: '/assets/pay.jpg', tier } },
      };
    });
    if (outcome.replayed) {
      const data = outcome.body.data;
      const order = await prisma.order.findUnique({ where: { id: data.order.id, userId }, select: orderSummary });
      if (!order) return res.status(404).json({ code: 404, message: '订单不存在' });
      if (order.status !== 'pending') {
        return res.json({ code: 0, message: '订单状态已更新', data: { order, qrCodeUrl: null, tier } });
      }
    }
    res.status(outcome.status).json(outcome.body);
  } catch (err) {
    next(err);
  }
});

// ========== 用户上报已付款 ==========
router.post('/confirm', async (req, res, next) => {
  try {
    const { orderId, payEvidence, payMethod } = req.body || {};
    if (typeof orderId !== 'string' || !orderId) {
      return res.status(400).json({ code: 400, message: 'orderId 必填' });
    }
    if (typeof payEvidence !== 'string' || payEvidence.trim().length < 3) {
      return res.status(400).json({ code: 400, message: '请填写付款凭证（订单号末 4 位或备注）' });
    }
    if (payMethod !== undefined && !payMethods.includes(payMethod)) {
      return res.status(400).json({ code: 400, message: '支付方式不正确' });
    }

    const evidence = payEvidence.trim().slice(0, 200);
    let updated;
    try {
      updated = await prisma.order.update({
        where: { id: orderId, userId: req.user.id, status: 'pending' },
        data: { status: 'claimed', payMethod, payEvidence: evidence },
      });
    } catch (err) {
      if (err.code !== 'P2025') throw err;
      const current = await prisma.order.findFirst({ where: { id: orderId, userId: req.user.id } });
      if (!current) return res.status(404).json({ code: 404, message: '订单不存在' });
      if (!['claimed', 'approved', 'rejected'].includes(current.status) || current.payEvidence !== evidence ||
          (payMethod !== undefined && current.payMethod !== payMethod)) {
        return res.status(400).json({ code: 400, message: `订单当前状态为 ${current.status}，不能重复上报` });
      }
      updated = current;
    }

    const messages = {
      claimed: '已收到您的付款上报，将在 24 小时内人工核验入账',
      approved: '订单已通过审核，积分已入账',
      rejected: '订单审核未通过',
    };
    res.json({
      code: 0,
      message: messages[updated.status],
      data: {
        order: {
          id: updated.id,
          status: updated.status,
          payMethod: updated.payMethod,
          amount: updated.amount,
          points: updated.points,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// ========== 查询订单 ==========
router.get('/mine', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize, 10) || 20));
    const [total, orders] = await Promise.all([
      prisma.order.count({ where: { userId: req.user.id } }),
      prisma.order.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    res.json({
      code: 0,
      data: { total, page, pageSize, items: orders },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!order || order.userId !== req.user.id) {
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }
    res.json({ code: 0, data: order });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
