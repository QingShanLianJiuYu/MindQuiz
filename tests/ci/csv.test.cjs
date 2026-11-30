const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const test = require('node:test');

const serverDir = resolve(__dirname, '../../server');

test('admin CSV exports punctuation and leading plus as literal text', { timeout: 60000 }, async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'mindquiz-csv-'));
  let prisma;
  let server;
  t.after(async () => {
    try {
      if (server) await new Promise(resolve => server.close(resolve));
      await prisma?.$disconnect();
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });

  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: 'file:' + join(temp, 'export.db'),
    JWT_SECRET: randomBytes(32).toString('hex'),
  });
  execFileSync(process.execPath, [join(serverDir, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: serverDir, env: process.env, timeout: 45000, stdio: 'pipe',
  });
  prisma = require(join(serverDir, 'db/prisma.js'));
  const app = require(join(serverDir, 'index.js'));
  const { sign } = require(join(serverDir, 'utils/jwt.js'));
  const passwordHash = randomBytes(32).toString('hex');
  const admin = await prisma.user.create({ data: { email: 'export-admin@example.test', passwordHash, role: 'admin' } });
  await prisma.user.createMany({ data: [
    { email: '+orders@example.test', passwordHash, points: 12 },
    { email: 'buyer"quoted@example.test', passwordHash, points: 34 },
  ] });

  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/admin/stats/export`, {
    headers: { Authorization: 'Bearer ' + sign({ uid: admin.id, role: admin.role }) },
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/csv\b/);
  const csv = await response.text();
  assert.ok(csv.includes(`,"'+orders@example.test","12",`));
  assert.ok(csv.includes(',"buyer""quoted@example.test","34",'));
});
