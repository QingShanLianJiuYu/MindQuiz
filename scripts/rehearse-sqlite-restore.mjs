import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { constants } from 'node:fs';
import { chmod, copyFile, mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync, backup } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

// This rehearsal contains synthetic fixtures and takes no database arguments.
assert.equal(process.argv.length, 2, 'Usage: node scripts/rehearse-sqlite-restore.mjs');
const here = new URL('../server/', import.meta.url);
const serverDir = fileURLToPath(here);
const requireServer = createRequire(new URL('package.json', here));
const prismaCli = requireServer.resolve('prisma/build/index.js');
const migrationsDir = fileURLToPath(new URL('prisma/migrations/', here));
const migrationNames = (await readdir(migrationsDir, { withFileTypes: true }))
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
assert.ok(migrationNames.length > 0, 'checked-in migration history is present');

const temporary = await mkdtemp(join(tmpdir(), 'mindquiz-sqlite-restore-'));
const sourcePath = join(temporary, 'source.sqlite');
const backupPath = join(temporary, 'backup.sqlite');
const restoredPath = join(temporary, 'restored.sqlite');
const sandbox = {
  NODE_ENV: 'test',
  JWT_SECRET: randomBytes(32).toString('hex'),
  CORS_ORIGIN: 'http://127.0.0.1',
  TRUST_PROXY: '',
  ADMIN_EMAIL: '',
  ADMIN_PASSWORD: '',
};

function seedSnapshot(database) {
  database.exec(`
    BEGIN;
    INSERT INTO users (id, email, password_hash, points)
      VALUES (1, 'rehearsal@example.invalid', 'synthetic-placeholder', 80);
    INSERT INTO points_log (user_id, type, delta, balance)
      VALUES (1, 'register', 100, 100), (1, 'consume', -20, 80);
    INSERT INTO orders (id, user_id, amount, points, status, updated_at)
      VALUES ('synthetic-pending-order', 1, 100, 100, 'pending', CURRENT_TIMESTAMP);
    INSERT INTO test_completions (user_id, test_id, unlocked_permanent)
      VALUES (1, 'spirit-animal', 1);
    INSERT INTO mutation_receipts (actor_id, action, request_key, request_hash)
      VALUES (1, 'rehearsal', 'synthetic-receipt', 'synthetic-fixture-placeholder');
    COMMIT;
  `);
}

function readFacts(database) {
  assert.equal(database.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  assert.deepEqual(database.prepare('PRAGMA foreign_key_check').all(), []);
  const migrations = database.prepare(`
    SELECT migration_name FROM _prisma_migrations
    WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name
  `).all().map(row => row.migration_name);
  assert.deepEqual(migrations, migrationNames);
  const { records, delta } = database.prepare('SELECT COUNT(*) records, SUM(delta) delta FROM points_log').get();
  const getCount = sql => database.prepare(sql).get().records;
  return {
    users: getCount('SELECT COUNT(*) records FROM users'),
    balance: database.prepare('SELECT points FROM users WHERE id = 1').get().points,
    ledgerRows: records,
    ledgerDelta: delta,
    pendingOrders: getCount("SELECT COUNT(*) records FROM orders WHERE status = 'pending'"),
    permanentCompletions: getCount('SELECT COUNT(*) records FROM test_completions WHERE unlocked_permanent = 1'),
    mutationReceipts: getCount('SELECT COUNT(*) records FROM mutation_receipts'),
    migrations,
  };
}

async function verifyRestoredApplication() {
  Object.assign(process.env, sandbox, { DATABASE_URL: 'file:' + restoredPath });
  const prisma = requireServer('./db/prisma.js');
  let server;
  try {
    const app = requireServer('./index.js');
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const { port } = server.address();
    const health = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(5000) });
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('cache-control'), 'no-store');
    assert.equal((await health.json()).ok, true);
    const user = await prisma.user.findUnique({ where: { id: 1 }, select: { points: true } });
    assert.deepEqual(user, { points: 80 });
    assert.equal(await prisma.testCompletion.count({ where: { unlockedPermanent: true } }), 1);
    return { health: health.status, ormReadRestoredBalance: user.points };
  } finally {
    try {
      if (server?.listening) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    } finally {
      await prisma.$disconnect();
    }
  }
}

const expected = {
  users: 1, balance: 80, ledgerRows: 2, ledgerDelta: 80,
  pendingOrders: 1, permanentCompletions: 1, mutationReceipts: 1, migrations: migrationNames,
};
let source;
let restored;
let evidence;
try {
  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
    cwd: serverDir,
    env: { ...process.env, ...sandbox, DATABASE_URL: 'file:' + sourcePath },
    timeout: 60_000,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  source = new DatabaseSync(sourcePath);
  assert.equal(source.prepare('PRAGMA journal_mode=WAL').get().journal_mode, 'wal');
  source.exec('PRAGMA wal_autocheckpoint=0');
  seedSnapshot(source);
  assert.deepEqual(readFacts(source), expected);
  const walBytes = (await stat(sourcePath + '-wal')).size;
  assert.ok(walBytes > 0, 'source has committed WAL bytes while its connection is open');
  await backup(source, backupPath);
  await chmod(backupPath, 0o600);
  const backupBytes = (await stat(backupPath)).size;
  assert.ok(backupBytes > 0);

  // A later committed change stays present on the source and absent in the restore.
  source.exec(`BEGIN;
    UPDATE users SET points = 85 WHERE id = 1;
    INSERT INTO points_log (user_id, type, delta, balance) VALUES (1, 'share', 5, 85);
    COMMIT;`);
  const laterSource = { ...expected, balance: 85, ledgerRows: 3, ledgerDelta: 85 };
  assert.deepEqual(readFacts(source), laterSource);
  await copyFile(backupPath, restoredPath, constants.COPYFILE_EXCL);
  restored = new DatabaseSync(restoredPath, { readOnly: true });
  const restoredFacts = readFacts(restored);
  assert.deepEqual(restoredFacts, expected);
  assert.deepEqual(readFacts(source), laterSource);
  restored.close();
  restored = null;
  const app = await verifyRestoredApplication();
  evidence = {
    result: 'pass', fixture: 'synthetic', node: process.version,
    sqliteIntegrity: 'ok', foreignKeyViolations: 0, walBytes, backupBytes,
    restored: restoredFacts, sourceAfterSnapshot: { balance: laterSource.balance, ledgerRows: laterSource.ledgerRows },
    app,
  };
} finally {
  restored?.close();
  source?.close();
  await rm(temporary, { recursive: true, force: true });
}
console.log(JSON.stringify(evidence));
