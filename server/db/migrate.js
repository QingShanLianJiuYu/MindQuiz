/**
 * 数据库初始化脚本
 * - 执行 Prisma 迁移前置工作（确保 data 目录存在）
 * - 插入超级管理员种子账户（若不存在）
 *
 * 用法：
 *   npm run prisma:migrate   （首次建表 / schema 变更）
 *   npm run seed            （插入管理员种子账户）
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

async function ensureDataDir() {
  const dataDir = path.resolve(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    console.log('[migrate] 创建 data 目录:', dataDir);
  }
}

async function seedAdmin() {
  const config = require('../config');
  const prisma = require('./prisma');

  const existing = await prisma.user.findUnique({ where: { email: config.adminEmail } });
  if (existing) {
    if (existing.role !== 'admin') {
      throw new Error('Administrator email is already assigned to a non-admin account');
    } else {
      console.log('[seed] 管理员已存在，跳过:', config.adminEmail);
    }
    return;
  }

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

async function main() {
  await ensureDataDir();
  await seedAdmin();
  process.exit(0);
}

main().catch((err) => {
  console.error('[migrate] 失败:', err);
  process.exit(1);
});
