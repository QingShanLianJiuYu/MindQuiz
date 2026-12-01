/**
 * 定时任务：清理超时订单
 * - 将超过 24 小时仍未确认（pending）的订单标记为 cancelled
 *
 * 在 server/index.js 启动时调用 startOrderCleanupJob()。
 */
const prisma = require('../db/prisma');
const { hoursAgo } = require('../utils/helpers');

async function runOnce() {
  try {
    const threshold = hoursAgo(24);
    const result = await prisma.order.updateMany({
      where: { status: 'pending', createdAt: { lt: threshold } },
      data: { status: 'cancelled' },
    });
    if (result.count > 0) {
      console.log(`[orderCleanup] 已取消 ${result.count} 个超时订单`);
    }
  } catch (err) {
    console.error('[orderCleanup] 失败:', err.code || err.name);
  }
}

function startOrderCleanupJob() {
  // 启动后立即跑一次，然后每 1 小时执行
  runOnce();
  const timer = setInterval(runOnce, 60 * 60 * 1000);
  return () => clearInterval(timer);
}

module.exports = { startOrderCleanupJob, runOnce };
