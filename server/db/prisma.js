/**
 * Prisma Client 单例
 * 确保全局只创建一个 PrismaClient 实例
 */
const { PrismaClient } = require('@prisma/client');

const prisma = global.__prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'production' ? ['error'] : ['warn', 'error'],
});

if (process.env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}

module.exports = prisma;
