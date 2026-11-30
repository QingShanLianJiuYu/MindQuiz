const assert = require('node:assert/strict');
const test = require('node:test');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { resolve, join } = require('node:path');
const { execFileSync } = require('node:child_process');

const serverDir = resolve(__dirname, '../../server');
test('isolated API: health, auth, authorization, points, mock orders', { timeout: 90000 }, async t => {
  // Never use an existing .env, database or production account. Config is set
  // before importing the app; all writes go to this disposable SQLite file.
  const temp = mkdtempSync(join(tmpdir(), 'mindquiz-ci-'));
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: 'file:' + join(temp, 'test.db'),
    JWT_SECRET: randomBytes(32).toString('hex'),
    ADMIN_EMAIL: 'ci-admin@example.test',
    ADMIN_PASSWORD: randomBytes(24).toString('hex'),
    POINTS_REGISTER_BONUS: '100', POINTS_PER_TEST: '20',
    POINTS_SIGNIN_DAILY: '10',
    DAILY_REGISTER_LIMIT_PER_IP: '10',
    DAILY_REGISTER_LIMIT_PER_FINGERPRINT: '3'
  });
  let server, prisma;
  t.after(async () => {
    try {
      if (server) await new Promise((res, rej) => server.close(err => err ? rej(err) : res()));
    } finally {
      try { if (prisma) await prisma.$disconnect(); }
      finally { rmSync(temp, { recursive: true, force: true }); }
    }
  });
  execFileSync(process.execPath, [join(serverDir, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: serverDir, env: process.env, timeout: 60000, stdio: 'pipe'
  });
  const app = require(join(serverDir, 'index.js'));
  prisma = require(join(serverDir, 'db/prisma.js'));
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  async function req(path, { method = 'GET', token, body, status = 200, code = 0 } = {}) {
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(origin + '/api' + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10000)
    });
    const json = await res.json();
    assert.equal(res.status, status, method + ' ' + path + ' status');
    if (code !== null) assert.equal(json.code, code, method + ' ' + path + ' application code');
    return { json, headers: res.headers };
  }
  const password = randomBytes(16).toString('hex');
  const post = (path, body, token, status = 200, code = 0) => req(path, { method: 'POST', body, token, status, code });
  assert.equal((await req('/health', { code: null })).json.ok, true);
  await req('/user/me', { status: 401, code: 401 });
  await req('/admin/stats', { status: 401, code: 401 });
  await post('/auth/register', { email: 'bad', password }, undefined, 400, 400);
  const aEmail = 'ci-a@example.com', bEmail = 'ci-b@example.com';
  const a = await post('/auth/register', { email: aEmail, password, fingerprint: 'ci-a' });
  const b = await post('/auth/register', { email: bEmail, password, fingerprint: 'ci-b' });
  assert.equal(a.json.data.user.points, 100);
  assert.equal(b.json.data.user.points, 100);
  assert.notEqual(a.json.data.user.id, b.json.data.user.id);
  assert.ok(/HttpOnly/i.test(a.headers.get('set-cookie') || ''));
  await post('/auth/login', { email: aEmail, password: 'wrong-password' }, undefined, 400, 400);
  const login = await post('/auth/login', { email: aEmail, password });
  const tokenA = login.json.data.token, tokenB = b.json.data.token;
  assert.equal(typeof tokenA, 'string');
  assert.equal((await req('/user/me', { token: tokenA })).json.data.email, aEmail);
  assert.equal((await req('/user/me', { token: tokenB })).json.data.email, bEmail);
  await req('/admin/stats', { token: tokenA, status: 403, code: 403 });
  await post('/points/consume', {}, tokenA, 400, 400);
  const first = (await post('/points/consume', { testId: 'spirit-animal' }, tokenA)).json.data;
  assert.equal(first.firstFree, true);
  assert.equal(first.charged, 0);
  assert.equal(first.points, 100);
  const second = (await post('/points/consume', { testId: 'spirit-animal' }, tokenA)).json.data;
  assert.equal(second.charged, 20);
  assert.equal(second.points, 80);
  assert.equal((await post('/points/signin', {}, tokenA)).json.data.points, 90);
  await post('/points/signin', {}, tokenA, 400, 'ALREADY_SIGNED');
  assert.equal((await req('/user/me', { token: tokenB })).json.data.points, 100);
  // Only synthetic local order records; do not submit payment or approve an order.
  const order = (await post('/orders/create', { tierId: 't1', payMethod: 'wechat' }, tokenA)).json.data.order;
  assert.equal(order.status, 'pending');
  assert.equal((await req('/orders/' + encodeURIComponent(order.id), { token: tokenA })).json.data.id, order.id);
  await req('/orders/' + encodeURIComponent(order.id), { token: tokenB, status: 404, code: 404 });
  assert.equal((await req('/orders/mine', { token: tokenB })).json.data.total, 0);
  assert.equal((await req('/user/me', { token: tokenA })).json.data.points, 90);
  const logout = await post('/auth/logout', {}, tokenA);
  assert.match(logout.headers.get('set-cookie') || '', /token=/);
});
