/**
 * 风控相关轻量服务
 * - 注册前检查设备指纹/IP 限频
 * - 邀请关系同设备/同IP 审核标记
 * - 记录风控告警
 */
const prisma = require('../db/prisma');
const config = require('../config');
const { hoursAgo } = require('../utils/helpers');

/**
 * 检查设备指纹/IP 在 24 小时内的注册次数
 * 返回 { blocked, reason } —— blocked=true 表示拒绝注册
 */
async function checkRegisterRisk({ fingerprint, ip }, db = prisma, excludeUserId) {
  const since = hoursAgo(24);
  const recent = { createdAt: { gte: since }, id: excludeUserId === undefined ? undefined : { not: excludeUserId } };

  if (fingerprint) {
    const fpCount = await db.user.count({
      where: { ...recent, deviceFingerprint: fingerprint },
    });
    if (fpCount >= config.risk.registerLimitPerFingerprint) {
      return { blocked: true, reason: 'fingerprint_limit', count: fpCount };
    }
  }

  if (ip) {
    const ipCount = await db.user.count({
      where: { ...recent, ip },
    });
    if (ipCount >= config.risk.registerLimitPerIp) {
      return { blocked: true, reason: 'ip_limit', count: ipCount };
    }
  }

  return { blocked: false };
}

/**
 * 判断邀请关系是否可疑（同 IP 或同设备指纹）
 */
function isSuspiciousInvite(inviter, inviteeData) {
  if (inviter.ip && inviter.ip === inviteeData.ip) return true;
  if (inviter.deviceFingerprint && inviter.deviceFingerprint === inviteeData.fingerprint) return true;
  return false;
}

/**
 * 写入风控告警
 */
async function recordAlert({ userId, type, detail }) {
  try {
    await prisma.riskAlert.create({
      data: {
        userId: userId || null,
        type,
        detail: detail ? JSON.stringify(detail) : null,
      },
    });
  } catch (e) {
    console.error('[risk] 告警写入失败:', e.code || e.name);
  }
}

/**
 * 检查用户当日积分日增长是否超过阈值
 */
async function checkDailyPointsSpike(userId) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const logs = await prisma.pointsLog.findMany({
    where: { userId, createdAt: { gte: since }, delta: { gt: 0 } },
  });
  const total = logs.reduce((sum, l) => sum + l.delta, 0);
  if (total >= config.risk.dailySpikeThreshold) {
    await recordAlert({
      userId,
      type: 'daily_points_spike',
      detail: { total, threshold: config.risk.dailySpikeThreshold },
    });
  }
}

module.exports = { checkRegisterRisk, isSuspiciousInvite, recordAlert, checkDailyPointsSpike };
