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
      throw new Error('Administrator email is already assigned to a non-admin account');
    } else {
      console.log('[seed] 管理员已存在:', config.adminEmail);
    }
  } else {
    if (!process.env.ADMIN_EMAIL || config.adminPassword.length < 16 || Buffer.byteLength(config.adminPassword, 'utf8') > 72) {
      throw new Error('Set ADMIN_EMAIL and an explicit administrator password (16–72 UTF-8 bytes) before seeding');
    }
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
