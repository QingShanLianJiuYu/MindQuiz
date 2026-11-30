const { createHash } = require('node:crypto');
const prisma = require('../db/prisma');

// Queue interactive writes within this Node process so SQLite contenders
// cannot exhaust the time available for a transaction that already holds a lock.
// State changes still use database constraints for correctness across processes.
let pendingWrite = Promise.resolve();

function writeTransaction(work) {
  const next = pendingWrite.then(() => prisma.$transaction(work));
  pendingWrite = next.catch(() => {});
  return next;
}

async function runOperation({ actorId, action, key, input }, work) {
  if (key === undefined) return writeTransaction(work);
  if (typeof key !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(key)) {
    return { status: 400, body: { code: 400, message: '操作标识格式不正确' } };
  }

  const requestHash = createHash('sha256').update(JSON.stringify(input)).digest('hex');
  const where = { actorId_action_requestKey: { actorId, action, requestKey: key } };
  return writeTransaction(async (tx) => {
    const inserted = await tx.$executeRaw`
      INSERT INTO "mutation_receipts" ("actor_id", "action", "request_key", "request_hash")
      VALUES (${actorId}, ${action}, ${key}, ${requestHash})
      ON CONFLICT ("actor_id", "action", "request_key") DO NOTHING
    `;
    if (inserted === 0) {
      const receipt = await tx.mutationReceipt.findUniqueOrThrow({ where });
      if (receipt.requestHash !== requestHash) {
        return { status: 409, body: { code: 'OPERATION_KEY_CONFLICT', message: '操作标识已用于不同请求' } };
      }
      return { ...JSON.parse(receipt.response), replayed: true };
    }

    const outcome = await work(tx);
    if (outcome.status < 400 && outcome.cache !== false) {
      const { status, body } = outcome;
      await tx.mutationReceipt.update({ where, data: { response: JSON.stringify({ status, body }) } });
    } else {
      await tx.mutationReceipt.delete({ where });
    }
    return outcome;
  });
}

module.exports = { writeTransaction, runOperation };
