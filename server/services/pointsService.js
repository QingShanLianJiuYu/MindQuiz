/**
 * 积分服务 —— 所有积分变动的唯一入口
 * 使用 Prisma 事务保证 users.points 与 points_log 原子一致
 */
const prisma = require('../db/prisma');
const { checkDailyPointsSpike } = require('./riskControl');

const MAX_POINTS = 2_147_483_647;

// Called inside the transaction that owns the rest of the business operation.
async function addPoints(tx, userId, delta, type, meta = null) {
  if (!Number.isInteger(delta) || Math.abs(delta) > MAX_POINTS) {
    throw new Error('Invalid points delta');
  }

  const updated = await tx.user.updateMany({
    where: { id: userId, points: { gte: Math.max(0, -delta), lte: MAX_POINTS - Math.max(0, delta) } },
    data: { points: { increment: delta } },
  });
  const user = await tx.user.findUnique({ where: { id: userId }, select: { points: true } });
  if (!user) {
    const err = new Error('用户不存在');
    err.code = 'USER_NOT_FOUND';
    throw err;
  }
  if (!updated.count) {
    const err = new Error(delta < 0 ? '积分不足' : '积分余额超出范围');
    err.code = delta < 0 ? 'INSUFFICIENT_POINTS' : 'POINTS_LIMIT';
    err.currentPoints = user.points;
    throw err;
  }

  const log = await tx.pointsLog.create({
    data: { userId, type, delta, balance: user.points, meta: meta ? JSON.stringify(meta) : null },
  });
  return { points: user.points, logId: log.id };
}

function checkPointsRisk(userId) {
  checkDailyPointsSpike(userId).catch(() => {});
}

/**
 * 获取积分流水（分页）
 */
async function getLogs(userId, { page = 1, pageSize = 30 } = {}) {
  const [total, logs] = await Promise.all([
    prisma.pointsLog.count({ where: { userId } }),
    prisma.pointsLog.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    total,
    page,
    pageSize,
    items: logs.map((l) => ({
      id: l.id,
      type: l.type,
      delta: l.delta,
      balance: l.balance,
      meta: l.meta ? safeParse(l.meta) : null,
      createdAt: l.createdAt,
    })),
  };
}

function safeParse(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

module.exports = { addPoints, checkPointsRisk, getLogs, MAX_POINTS };
