import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const trials = ['tie', 'practice', 'single', 'other-page'];
for (const [dir, manifest] of [
  ['before', '29055d4aeeed7e4c66b77f81c337e81c4f2f2e14f56c126da8d440e99ffca5ee'],
  ['after', '8bd6e330b8b6270d5c83ff71d4f68402f6140bc965ada79308ac9d6da9253e8b'],
]) {
  const events = readFileSync(new URL(dir + '/record.jsonl', import.meta.url), 'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(events[0].manifest, manifest);
  assert.equal(events[0].mode, dir === 'before' ? 'baseline' : 'verify');
  const held = events.filter(e => e.event === 'held');
  const saved = events.filter(e => e.event === 'saved');
  assert.deepEqual(held.map(r => r.name), trials);
  assert.deepEqual(saved.map(r => r.expected), ['fox', 'wolf']);
  assert.equal(saved[1].confirmation[0], 'confirm');
  assert.notEqual(saved[0].sha256, saved[1].sha256);
  for (const r of held) {
    const writer = r.name === 'other-page';
    const prevented = r.name === 'tie' || dir === 'after';
    const types = ['keydown', 'click'];
    if (writer) types.push('storage');
    types.push('keydown');
    if (!prevented) types.push('click');
    types.push('keyup');
    assert.deepEqual(r.events.map(e => e.type), types);
    assert.ok(r.events.every(e => e.trusted && e.focus));
    const keys = r.events.filter(e => e.type === 'keydown');
    assert.deepEqual(keys.map(k => [k.key, k.repeat, k.prevented]), [['Enter', false, false], ['Enter', true, prevented]]);
    assert.equal(r.sha256, saved[Number(writer)].sha256);
    assert.ok(r.unchanged && r.released.focused);
    assert.deepEqual(r.replay, r.released);
    assert.equal(r.first.expanded, writer);
    assert.equal(r.released.expanded, !prevented);
    assert.equal(r.verdict, prevented ? 'protected' : 'reopened');
    if (writer) {
      assert.match(r.first.text, /狐狸/);
      assert.equal(r.revoked.text, '本机历史已刷新，请重新核对。');
      assert.equal(r.revoked.expanded, false);
    }
    const expected = writer ? /「狼」/ : r.name === 'practice' ? /除了等回复/ : /「狐狸」/;
    if (prevented) assert.equal(r.released.text, r.revoked?.text ?? '');
    else assert.match(r.released.text, expected);
    const deliberate = events.filter(x => x.event === 'deliberate' && x.name === r.name);
    assert.equal(deliberate.length, 1);
    const { opened, closed, unchanged } = deliberate[0];
    assert.ok(opened.expanded && opened.focused && !closed.expanded && closed.focused && unchanged);
    assert.equal(closed.text, '');
    assert.match(opened.text, expected);
  }
  assert.deepEqual(events.at(-1).errors, []);
  console.log(dir, manifest.slice(0, 8), held.map(x => x.verdict).join(' '));
}
