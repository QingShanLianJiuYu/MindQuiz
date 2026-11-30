const assert = require('node:assert/strict');
const test = require('node:test');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { resolve, join } = require('node:path');
const { execFileSync } = require('node:child_process');

const serverDir = resolve(__dirname, '../../server');

test('isolated ledger and order transactions', { timeout: 90000 }, async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'mindquiz-ledger-'));
  const adminEmail = 'ledger-admin@example.test';
  const adminPassword = randomBytes(24).toString('hex');
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: 'file:' + join(temp, 'test.db'),
    JWT_SECRET: randomBytes(32).toString('hex'),
    ADMIN_EMAIL: adminEmail,
    ADMIN_PASSWORD: adminPassword,
    POINTS_REGISTER_BONUS: '100',
    POINTS_INVITE_BONUS: '50',
    POINTS_SIGNIN_DAILY: '10',
    POINTS_SHARE_REWARD: '5',
    POINTS_PER_TEST: '20',
    POINTS_DAILY_SPIKE_THRESHOLD: '1000000',
    DAILY_SHARE_LIMIT: '3',
    DAILY_INVITE_LIMIT: '2',
    DAILY_REGISTER_LIMIT_PER_IP: '10',
    DAILY_REGISTER_LIMIT_PER_FINGERPRINT: '2',
  });

  let server;
  let prisma;
  t.after(async () => {
    try {
      if (server) await new Promise((resolveClose, reject) => server.close(err => err ? reject(err) : resolveClose()));
    } finally {
      try { if (prisma) await prisma.$disconnect(); }
      finally { rmSync(temp, { recursive: true, force: true }); }
    }
  });
  execFileSync(process.execPath, [join(serverDir, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: serverDir, env: process.env, timeout: 60000, stdio: 'pipe',
  });
  execFileSync(process.execPath, [join(serverDir, 'db/seed.js')], {
    cwd: temp, env: process.env, timeout: 15000, stdio: 'pipe',
  });

  const app = require(join(serverDir, 'index.js'));
  prisma = require(join(serverDir, 'db/prisma.js'));
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const api = 'http://127.0.0.1:' + server.address().port + '/api';

  async function request(path, { body, token, key } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    if (key) headers['Idempotency-Key'] = key;
    const res = await fetch(api + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    return { status: res.status, json: await res.json() };
  }

  function expect(result, status = 200, code = status === 200 ? 0 : status) {
    assert.equal(result.status, status);
    assert.equal(result.json.code, code);
    return result.json.data;
  }

  const post = (path, body, token, key) => request(path, { body, token, key });
  const password = randomBytes(24).toString('hex');
  const register = (name, inviteCode, fingerprint = name) => post('/auth/register', {
    email: name + '@example.test', fingerprint, password, inviteCode,
  });
  const admin = expect(await post('/auth/login', { email: adminEmail, password: adminPassword }));
  const a = expect(await register('ledger-a'));
  const b = expect(await register('ledger-b'));
  const points = async ({ token }) => expect(await request('/user/me', { token })).points;
  const logsOf = (userId, type) => prisma.pointsLog.findMany({
    where: { userId, ...(type ? { type } : {}) },
    orderBy: { id: 'asc' },
  });
  const auditFor = target => prisma.auditLog.findMany({ where: { target }, orderBy: { id: 'asc' } });
  const auditBy = (action, target) => prisma.auditLog.count({ where: { action, target, actorId: admin.user.id } });
  const adjust = (user, body, key, token = admin.token) => post('/admin/users/' + user.id + '/adjust-points', body, token, key);
  const orderBody = { tierId: 't1', payMethod: 'wechat' };
  const create = (body = orderBody, key) => post('/orders/create', body, a.token, key);
  const detail = async id => expect(await request('/orders/' + id, { token: a.token }));
  const review = (id, action, token = admin.token) => post('/admin/orders/' + id + '/' + action, {}, token);

  await t.test('parallel signin awards a single daily credit', async () => {
    const attempts = await Promise.all(Array.from({ length: 4 }, () => post('/points/signin', {}, a.token)));
    assert.equal(attempts.filter(result => result.status === 200).length, 1);
    for (const result of attempts) {
      const data = result.status === 200 ? expect(result) : expect(result, 400, 'ALREADY_SIGNED');
      assert.equal(data.points, 110);
    }
    const [log, ...others] = await logsOf(a.user.id, 'signin');
    assert.equal(others.length, 0);
    assert.equal(log.delta, 10);
    assert.equal(log.balance, 110);
  });

  await t.test('parallel sharing recognizes replay before applying the daily cap', async () => {
    const share = (key, testId = 'spirit-animal') =>
      post('/points/share-reward', { testId, channel: 'image-download' }, a.token, key);
    const [first, replay] = await Promise.all([share('share-once'), share('share-once')]);
    assert.deepEqual(expect(first), expect(replay));
    const rest = await Promise.all([share('share-second'), share('share-third'), share('share-over-cap')]);
    assert.equal(rest.filter(result => result.status === 200).length, 2);
    for (const result of rest) {
      if (result.status === 200) assert.equal(expect(result).delta, 5);
      else assert.equal(expect(result, 400, 'SHARE_LIMIT_REACHED').todayCount, 3);
    }
    expect(await share('share-once', 'mbti-simple'), 409, 'OPERATION_KEY_CONFLICT');
    assert.equal((await logsOf(a.user.id, 'share')).length, 3);
    const status = expect(await request('/points/status', { token: a.token }));
    assert.equal(status.shareTodayCount, 3);
    assert.equal(status.points, 125);
  });

  await t.test('free and paid report retries preserve the receipt and charge once', async () => {
    const path = '/points/consume';
    const preview = { testId: 'mbti-simple', maxCharge: 0 };
    const free = await Promise.all([post(path, preview, a.token, 'quote-first'), post(path, preview, a.token, 'quote-first')]);
    for (const result of free) assert.deepEqual(expect(result), { firstFree: true, charged: 0, points: 125 });

    const quote = expect(await post(path, preview, a.token, 'quote-repeat'));
    assert.deepEqual(quote, { confirmationRequired: true, required: 20, points: 125 });
    assert.equal(await points(a), 125);
    const confirm = { ...preview, maxCharge: quote.required, attemptId: 'confirmed-retest' };
    const settled = await Promise.all([post(path, confirm, a.token), post(path, confirm, a.token)]);
    for (const result of settled) assert.deepEqual(expect(result), { charged: 20, points: 105 });
    expect(await post(path, { ...confirm, testId: 'spirit-animal' }, a.token), 409, 'OPERATION_KEY_CONFLICT');
    assert.equal((await logsOf(a.user.id, 'consume')).length, 1);
    assert.equal(await points(a), 105);

    const other = expect(await post(path, preview, b.token, 'quote-first'));
    assert.deepEqual(other, { firstFree: true, charged: 0, points: 100 });
  });

  await t.test('duplicate debit and independent debit contenders cannot overdraw', async () => {
    expect(await adjust(b.user, { delta: -80, reason: 'test fixture' }, 'reduce-to-final-debit'));
    const consume = attemptId => post('/points/consume', { testId: 'mbti-simple', maxCharge: 20, attemptId }, b.token);
    const results = await Promise.all([consume('final-debit-one'), consume('final-debit-two')]);
    assert.equal(results.filter(result => result.status === 200).length, 1);
    const winner = results.findIndex(result => result.status === 200);
    assert.deepEqual(expect(results[winner]), { charged: 20, points: 0 });
    assert.deepEqual(expect(results[1 - winner], 402, 'INSUFFICIENT_POINTS'), { required: 20, current: 0 });
    assert.deepEqual(expect(await consume(winner === 0 ? 'final-debit-one' : 'final-debit-two')), { charged: 20, points: 0 });
    assert.equal(await points(b), 0);
    assert.equal((await logsOf(b.user.id, 'consume')).length, 1);
  });

  await t.test('order creation replay, ownership, pay method switch and terminal approval', async () => {
    const [first, replay] = await Promise.all([create(orderBody, 'order-attempt'), create(orderBody, 'order-attempt')]);
    const { order } = expect(first);
    assert.deepEqual(expect(replay).order, order);
    assert.equal(order.status, 'pending');
    assert.equal(order.amount, 100);
    assert.equal(await prisma.order.count({ where: { userId: a.user.id } }), 1);
    expect(await create({ ...orderBody, tierId: 't2' }, 'order-attempt'), 409, 'OPERATION_KEY_CONFLICT');

    const claim = { orderId: order.id, payEvidence: 'test-only receipt' };
    expect(await post('/orders/confirm', { ...claim, payMethod: 'unknown' }, a.token), 400);
    expect(await post('/orders/confirm', claim, b.token), 404);
    const switchToAlipay = () => post('/orders/confirm', { ...claim, payMethod: 'alipay' }, a.token);
    const claims = await Promise.all([switchToAlipay(), switchToAlipay()]);
    for (const result of claims) assert.equal(expect(result).order.status, 'claimed');
    expect(await post('/orders/confirm', { ...claim, payMethod: 'wechat' }, a.token), 400);
    assert.equal((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).payMethod, 'alipay');
    expect(await review(order.id, 'approve', a.token), 403);
    assert.equal((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status, 'claimed');

    const before = await points(a);
    const approvals = await Promise.all([review(order.id, 'approve'), review(order.id, 'approve')]);
    assert.deepEqual(approvals.map(result => result.status).sort(), [200, 400]);
    assert.equal(expect(await switchToAlipay()).order.status, 'approved');
    const replayAfterApproval = expect(await create(orderBody, 'order-attempt'));
    assert.equal(replayAfterApproval.order.id, order.id);
    assert.equal(replayAfterApproval.order.status, 'approved');
    assert.equal(replayAfterApproval.order.payMethod, 'alipay');
    assert.equal(replayAfterApproval.qrCodeUrl, null);
    expect(await review(order.id, 'reject'), 400);
    assert.equal(await points(a), before + 100);
    const recharges = await logsOf(a.user.id, 'recharge');
    assert.equal(recharges.length, 1);
    assert.equal(JSON.parse(recharges[0].meta).orderId, order.id);
    assert.equal(await auditBy('recharge_approved', order.id), 1);
    assert.equal((await auditFor(order.id)).length, 1);
  });

  await t.test('approval and rejection contenders agree with the final audit and credit', async () => {
    const { order } = expect(await create({ ...orderBody, tierId: 't2' }));
    assert.equal(order.amount, 500);
    expect(await post('/orders/confirm', { orderId: order.id, payEvidence: 'legacy receipt' }, a.token));
    assert.equal((await detail(order.id)).payMethod, 'wechat');
    const before = await points(a);
    const [approve, reject] = await Promise.all([review(order.id, 'approve'), review(order.id, 'reject')]);
    assert.deepEqual([approve.status, reject.status].sort(), [200, 400]);
    const approved = approve.status === 200;
    const final = await detail(order.id);
    assert.equal(final.status, approved ? 'approved' : 'rejected');
    assert.equal(await points(a), before + (approved ? 500 : 0));
    assert.equal(await auditBy(approved ? 'recharge_approved' : 'order_rejected', order.id), 1);
    assert.equal((await auditFor(order.id)).length, 1);
    const relatedLogs = (await logsOf(a.user.id, 'recharge')).filter(log => JSON.parse(log.meta).orderId === order.id);
    assert.equal(relatedLogs.length, approved ? 1 : 0);
    expect(await review(order.id, approved ? 'reject' : 'approve'), 400);
  });

  await t.test('audit write failure rolls back the order, balance, ledger and keyed adjustment', async () => {
    const { order } = expect(await create());
    expect(await post('/orders/confirm', { orderId: order.id, payEvidence: 'recovery fixture' }, a.token));
    const before = await points(a);
    const beforeLogs = await logsOf(a.user.id);
    const adjustment = { delta: 7, reason: 'test recovery' };
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER test_block_audit BEFORE INSERT ON "audit_log"
      WHEN NEW."action" IN ('recharge_approved', 'admin_adjust_points')
      BEGIN SELECT RAISE(ABORT, 'synthetic audit failure'); END
    `);
    try {
      expect(await review(order.id, 'approve'), 500);
      expect(await adjust(a.user, adjustment, 'recover-adjust'), 500);
      assert.equal((await detail(order.id)).status, 'claimed');
      assert.equal(await points(a), before);
      assert.deepEqual(await logsOf(a.user.id), beforeLogs);
      assert.equal((await auditFor(order.id)).length, 0);
      assert.equal(await auditBy('admin_adjust_points', String(a.user.id)), 0);
    } finally {
      await prisma.$executeRawUnsafe('DROP TRIGGER test_block_audit');
    }

    expect(await review(order.id, 'approve'));
    const adjustments = await Promise.all([
      adjust(a.user, adjustment, 'recover-adjust'),
      adjust(a.user, adjustment, 'recover-adjust'),
    ]);
    for (const result of adjustments) assert.equal(expect(result).points, before + 100 + 7);
    assert.equal(await points(a), before + 100 + 7);
    assert.equal(await auditBy('recharge_approved', order.id), 1);
    assert.equal(await auditBy('admin_adjust_points', String(a.user.id)), 1);
    assert.equal((await logsOf(a.user.id, 'admin_adjust')).length, 1);
    expect(await adjust(a.user, { delta: 1 }, 'non-admin-adjust', a.token), 403);
  });

  await t.test('cleanup cancels only aged pending orders and cancellation is terminal', async () => {
    const { order: pending } = expect(await create());
    const { order: claimed } = expect(await create());
    expect(await post('/orders/confirm', { orderId: claimed.id, payEvidence: 'cleanup fixture' }, a.token));
    await prisma.order.updateMany({
      where: { id: { in: [pending.id, claimed.id] } },
      data: { createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) },
    });
    await require(join(serverDir, 'jobs/orderCleanup.js')).runOnce();
    assert.equal((await prisma.order.findUniqueOrThrow({ where: { id: pending.id } })).status, 'cancelled');
    expect(await review(pending.id, 'approve'), 400);
    expect(await review(pending.id, 'reject'), 400);
    assert.equal((await prisma.order.findUniqueOrThrow({ where: { id: claimed.id } })).status, 'claimed');
  });

  await t.test('concurrent registrations respect the invitation credit cap and uniqueness', async () => {
    const inviter = await prisma.user.create({
      data: { email: 'ledger-inviter@example.test', passwordHash: randomBytes(32).toString('hex') },
    });
    const code = String(inviter.id);
    const registrations = await Promise.all([
      register('invite-one', code),
      register('invite-two', code),
      register('invite-three', code),
      register('invite-one', code),
    ]);
    assert.deepEqual(registrations.map(result => result.status).sort(), [200, 200, 200, 400]);
    const invited = registrations.filter(result => result.status === 200).map(result => expect(result).user);
    assert.deepEqual(invited.map(user => user.points).sort(), [100, 150, 150]);
    const invitations = await prisma.invitation.findMany({ where: { inviterId: inviter.id } });
    assert.deepEqual(invitations.map(invite => invite.status).sort(), ['approved', 'approved', 'pending_review']);
    assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: inviter.id } })).points, 100);
    assert.equal((await logsOf(inviter.id, 'invite')).length, 2);
    for (const user of invited) {
      assert.equal((await logsOf(user.id, 'register')).length, 1);
      assert.equal((await logsOf(user.id, 'invite')).length, user.points === 150 ? 1 : 0);
    }
  });

  await t.test('concurrent registrations keep the configured device limit', async () => {
    const fingerprint = 'test-shared-device';
    const registrations = await Promise.all([
      register('device-one', undefined, fingerprint),
      register('device-two', undefined, fingerprint),
      register('device-three', undefined, fingerprint),
    ]);
    assert.deepEqual(registrations.map(result => result.status).sort(), [200, 200, 429]);
    const rejected = registrations.find(result => result.status === 429);
    expect(rejected, 429);
    assert.match(rejected.json.message, /此设备/);
    const users = await prisma.user.findMany({ where: { deviceFingerprint: fingerprint } });
    assert.equal(users.length, 2);
    for (const user of users) assert.equal((await logsOf(user.id, 'register')).length, 1);
  });

  await t.test('running ledger balances reconcile with the account balance', async () => {
    for (const account of [a, b]) {
      const records = await logsOf(account.user.id);
      let balance = 0;
      for (const record of records) {
        balance += record.delta;
        assert.equal(record.balance, balance);
        assert.ok(balance >= 0);
      }
      assert.equal(await points(account), balance);
    }
  });
});
