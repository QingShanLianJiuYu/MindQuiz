/**
 * 管理员种子脚本入口（与 migrate.js 共用 seedAdmin 逻辑）
 * 可单独运行以补创或升级管理员账户
 */
const path = require('path');
const bcrypt = require('bcryptjs');
const config = require('../config');
const prisma = require('./prisma');

async function run() {
  const existing = await prisma.user.findUnique({ where: { email: config.adminEmail } });
  if (existing) {
    if (existing.role !== 'admin') {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: 'admin' },
      });
      console.log('[seed] 已将现有用户提升为管理员:', config.adminEmail);
    } else {
      console.log('[seed] 管理员已存在:', config.adminEmail);
    }
  } else {
    const passwordHash = await bcrypt.hash(config.adminPassword, 10);
    await prisma.user.create({
      data: {
        email: config.adminEmail,
        passwordHash,
        role: 'admin',
        points: 0,
      },
    });
    console.log('[seed] 管理员账户创建成功:', config.adminEmail);
  }
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed] 失败:', err);
  process.exit(1);
});
