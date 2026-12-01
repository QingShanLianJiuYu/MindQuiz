const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const test = require('node:test');

const serverDir = resolve(__dirname, '../../server');

test('production configuration, seed entry points and API boundary use isolated settings', { timeout: 90000 }, async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'mindquiz-security-'));
  const allowedOrigin = 'https://mindquiz-ci.example.test';
  const email = 'ci-admin@example.test';
  const password = randomBytes(24).toString('hex');
  const env = {
    ...process.env,
    ADMIN_EMAIL: '',
    ADMIN_PASSWORD: '',
    API_BIND_HOST: '',
    CORS_ORIGIN: allowedOrigin,
    DATABASE_URL: 'file:' + join(temp, 'security.db'),
    JWT_SECRET: randomBytes(32).toString('hex'),
    JWT_EXPIRES_IN: '7d',
    NODE_ENV: 'production',
    TRUST_PROXY: '',
  };
  let prisma;
  let server;
  t.after(async () => {
    try {
      if (server) await new Promise((resolve) => server.close(resolve));
      await prisma?.$disconnect();
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });

  execFileSync(process.execPath, [join(serverDir, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy', '--schema', join(serverDir, 'prisma/schema.prisma')], {
    cwd: temp, env, timeout: 45000, stdio: 'pipe',
  });
  Object.assign(process.env, env);
  const config = require(join(serverDir, 'config.js'));
  const app = require(join(serverDir, 'index.js'));
  prisma = require(join(serverDir, 'db/prisma.js'));

  assert.equal(config.host, '127.0.0.1');
  assert.equal(app.get('trust proxy'), false);
  assert.deepEqual(config.corsOrigins, [allowedOrigin]);
  const seed = (script, overrides) => {
    const result = spawnSync(process.execPath, [join(serverDir, 'db', script)], {
      cwd: temp, env: { ...env, ...overrides }, encoding: 'utf8', timeout: 10000,
    });
    assert.ifError(result.error);
    assert.equal((result.stdout + result.stderr).includes(email), false);
    assert.equal((result.stdout + result.stderr).includes(password), false);
    return result.status;
  };

  assert.equal(seed('seed.js', { ADMIN_PASSWORD: password }), 1);
  assert.equal(seed('seed.js', { ADMIN_EMAIL: email, ADMIN_PASSWORD: '界'.repeat(25) }), 1);
  assert.equal(await prisma.user.count(), 0);
  assert.equal(seed('seed.js', { ADMIN_EMAIL: email, ADMIN_PASSWORD: password }), 0);
  const admin = await prisma.user.findUniqueOrThrow({ where: { email } });
  assert.equal(admin.role, 'admin');
  assert.equal(seed('migrate.js', { ADMIN_EMAIL: email }), 0);
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { email } })).passwordHash, admin.passwordHash);
  assert.equal(await prisma.user.count(), 1);

  server = app.listen(0, config.host);
  await once(server, 'listening');
  const address = 'http://127.0.0.1:' + server.address().port;
  const request = (path, options = {}) => fetch(address + '/api' + path, {
    ...options, signal: AbortSignal.timeout(10000),
  });
  const preflight = (origin) => request('/auth/login', {
    method: 'OPTIONS',
    headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' },
  });
  const approved = await preflight(allowedOrigin);
  assert.equal(approved.status, 204);
  assert.equal(approved.headers.get('access-control-allow-origin'), allowedOrigin);
  const denied = await preflight('https://unapproved.example.test');
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get('access-control-allow-origin'), null);
  assert.deepEqual(await denied.json(), { code: 403, message: '请求来源不允许' });

  const payload = JSON.stringify({ email, password });
  const oversized = await request('/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: allowedOrigin },
    body: JSON.stringify({ value: 'x'.repeat(256 * 1024) }),
  });
  assert.equal(oversized.status, 413);
  assert.equal(oversized.headers.get('access-control-allow-origin'), allowedOrigin);
  assert.deepEqual(await oversized.json(), { code: 413, message: '请求内容过大' });
  const unsupported = await request('/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=iso-8859-1' }, body: payload,
  });
  assert.equal(unsupported.status, 415);
  assert.deepEqual(await unsupported.json(), { code: 415, message: '请求编码不受支持' });

  const login = await request('/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: allowedOrigin }, body: payload,
  });
  assert.equal(login.status, 200);
  assert.equal(login.headers.get('cache-control'), 'no-store');
  assert.match(login.headers.get('set-cookie') || '', /; Secure/i);
  const { data } = await login.json();
  const stats = await request('/admin/stats', { headers: { Authorization: 'Bearer ' + data.token } });
  assert.equal(stats.status, 200);
  assert.equal((await stats.json()).data.totalUsers, 1);
});
