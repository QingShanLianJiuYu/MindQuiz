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
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: 'admin' },
      });
      console.log('[seed] 已将现有用户提升为管理员:', config.adminEmail);
    } else {
      console.log('[seed] 管理员已存在，跳过:', config.adminEmail);
    }
    return;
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
  console.log('[seed] 初始密码:', config.adminPassword, '（请尽快登录后台修改）');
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
