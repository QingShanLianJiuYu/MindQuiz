/**
 * 积分服务 —— 所有积分变动的唯一入口
 * 使用 Prisma 事务保证 users.points 与 points_log 原子一致
 */
const prisma = require('../db/prisma');
const { checkDailyPointsSpike } = require('./riskControl');

/**
 * 调整积分（原子）
 * @param {number} userId
 * @param {number} delta  正负数
 * @param {string} type   register / invite / signin / share / consume / recharge / admin_adjust
 * @param {object} meta   附加信息
 * @returns {Promise<{ points: number, logId: number }>}
 */
async function addPoints(userId, delta, type, meta = null) {
  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('用户不存在');

    const newBalance = user.points + delta;
    if (newBalance < 0) {
      const err = new Error('积分不足');
      err.code = 'INSUFFICIENT_POINTS';
      err.currentPoints = user.points;
      throw err;
    }

    await tx.user.update({
      where: { id: userId },
      data: { points: newBalance },
    });

    const log = await tx.pointsLog.create({
      data: {
        userId,
        type,
        delta,
        balance: newBalance,
        meta: meta ? JSON.stringify(meta) : null,
      },
    });

    return { points: newBalance, logId: log.id };
  });

  // 事务之外异步检查日增长告警（不阻塞主流程）
  if (delta > 0) {
    checkDailyPointsSpike(userId).catch(() => {});
  }

  return result;
}

/**
 * 获取积分流水（分页）
 */
async function getLogs(userId, { page = 1, pageSize = 30 } = {}) {
  const [total, logs] = await Promise.all([
    prisma.pointsLog.count({ where: { userId } }),
    prisma.pointsLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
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

module.exports = { addPoints, getLogs };
