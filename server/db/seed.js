/**
 * 显式创建管理员账户。已存在的账号保留其角色和密码。
 */
const bcrypt = require('bcryptjs');
const { isValidEmail } = require('../utils/helpers');

async function run() {
  let prisma;
  try {
    const config = require('../config');
    const { adminEmail: email, adminPassword: password } = config;

    if (!isValidEmail(email) || email.length > 254) {
      console.error('[seed] 设置有效的 ADMIN_EMAIL');
      process.exitCode = 1;
      return;
    }

    prisma = require('./prisma');
    const lookup = { where: { email }, select: { role: true } };
    let existing = await prisma.user.findUnique(lookup);

    if (!existing) {
      if (!password.trim() || [...password].length < 16 || Buffer.byteLength(password, 'utf8') > 72) {
        console.error('[seed] 设置至少 16 个字符、至多 72 个 UTF-8 字节的 ADMIN_PASSWORD');
        process.exitCode = 1;
        return;
      }

      const passwordHash = await bcrypt.hash(password, 10);
      try {
        await prisma.user.create({ data: { email, passwordHash, role: 'admin' } });
        console.log('[seed] 管理员账户创建成功');
        return;
      } catch (err) {
        // 另一个初始化进程可能已经创建此账号。重新读取角色以保持幂等。
        if (err.code !== 'P2002') throw err;
        existing = await prisma.user.findUnique(lookup);
        if (!existing) throw err;
      }
    }

    if (existing?.role !== 'admin') {
      console.error('[seed] 管理员邮箱已分配给普通账户');
      process.exitCode = 1;
      return;
    }

    console.log('[seed] 管理员已存在');
  } catch {
    console.error('[seed] 管理员初始化失败，请检查运行配置和数据库迁移状态');
    process.exitCode = 1;
  } finally {
    await prisma?.$disconnect().catch(() => {
      console.error('[seed] 数据库连接关闭失败');
      process.exitCode = 1;
    });
  }
}

if (require.main === module) run();

module.exports = run;
