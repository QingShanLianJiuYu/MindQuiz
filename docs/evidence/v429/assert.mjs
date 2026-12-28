import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function events(dir, engine, digest, before) {
  const lines = readFileSync(new URL(dir + '/events.jsonl', import.meta.url), 'utf8').trim().split('\n').map(JSON.parse);
  assert.deepEqual(lines.at(-1).errors, []);
  assert.deepEqual(lines.at(-1).failures, []);
  assert.equal(lines[0].manifest, digest);
  assert.equal(lines[0].engine, engine);
  assert.equal(lines[0].expect, before ? 'before' : 'after');
  return (scenario, stage) => {
    const rows = lines.filter(r => r.scenario === scenario && r.stage === stage);
    assert.equal(rows.length, 1, [dir, scenario, stage].join('/'));
    return rows[0];
  };
}

for (const [dir, engine, digest] of [
  ['before', 'chromium', 'c46872537fbb4ea9b4ccf47db4e907fc2763471507a4304bbbca26b2e91a71d9'],
  ['five', 'chromium', '29055d4aeeed7e4c66b77f81c337e81c4f2f2e14f56c126da8d440e99ffca5ee'],
  ['v32', 'webkit', '2e42260a914d408bfa52b4c2c58ede0a63cda5a6832587d58c51bd8afa59697b'],
]) {
  const before = dir === 'before';
  const early = events(dir, engine, digest, before);
  for (const name of ['success', 'busy', 'refresh']) {
    const a = early(name, 'initial');
    const b = early(name, 'pending');
    const end = early(name, 'resumed');
    assert.equal(a.storage.choice, 'A-01-A');
    assert.equal(b.selected, 'A-01-B');
    assert.ok(b.busy && b.checked && b.visible && b.requested && !b.forwarded && b.ifAvailable);
    assert.deepEqual(b.storage, a.storage);
    assert.equal(b.stale, before);
    assert.equal(b.status, before ? a.status : '正在保存本机进度…');
    assert.equal(end.selected, name === 'success' ? 'A-01-B' : 'A-01-A');
    assert.equal(end.selected, end.storage.choice);
    if (name !== 'success') assert.deepEqual(end.storage, a.storage);
    if (name !== 'refresh') {
      const done = early(name, 'settled');
      assert.deepEqual(done.storage, end.storage);
      assert.equal(done.checked, name === 'success');
      assert.match(done.status, name === 'success' ? /已保存/ : /未保存这次选择/);
    }
  }
  verifySettlement(dir, engine, digest, before);
  console.log(dir, engine, digest.slice(0, 8), '3 pending, 3 settled');
}
verifySettlement('wide', 'webkit', '2e42260a914d408bfa52b4c2c58ede0a63cda5a6832587d58c51bd8afa59697b', false);
console.log('wide webkit 2e42260a 3 settled');

function verifySettlement(dir, engine, digest, before) {
  const late = events('late/' + dir, engine, digest, before);
  for (const name of ['replace', 'clear', 'delivered-first']) {
    const control = name === 'delivered-first';
    const lock = late(name, 'native-complete');
    assert.ok(lock.native.success && !lock.native.held && !lock.native.queued);
    const event = late(name, 'event');
    assert.ok(event.trusted && event.priorMatchesCommitted && event.currentMatchesWriter);
    assert.equal(event.delivered, control);
    assert.equal(event.busy, !control);
    const done = late(name, 'settled');
    assert.equal(done.eventCount, 1);
    assert.deepEqual(done.storage, event.writerStorage);
    assert.equal(done.stale, before && !control);
    assert.equal(done.result.checked, done.stale);
    assert.equal(done.result.selected, 'A-01-B');
    assert.match(done.result.status, done.stale ? /已保存/ : /已停止保存/);
    const end = late(name, 'reload');
    assert.ok(done.writerBytesPreserved && end.writerBytesPreserved);
    assert.equal(end.resumable, name !== 'clear');
    assert.equal(end.selected, end.resumable ? 'A-01-C' : null);
  }
}
