import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('.',import.meta.url);
const data=file=>readFileSync(new URL(file,root));
const sha=file=>createHash('sha256').update(data(file)).digest('hex');
const log=dir=>data(dir+'/events.jsonl').toString().trim().split('\n').map(line=>JSON.parse(line));
for(const [dir,engine,checksum] of [
  ['before','chromium','cff588e6dd2d006c458ad4e779eab8da5724ed9148eaa9bddb6056b369238ea7'],
  ['five','chromium','c46872537fbb4ea9b4ccf47db4e907fc2763471507a4304bbbca26b2e91a71d9'],
  ['v32','webkit','06e52fc3cd9e30ef9218f19c0965956b7338f84a409b85b428b7eea734f65588'],
]) {
  const [m,d,late,invite,...remaining]=log(dir);
  const final=remaining.pop();
  const [t,tie,withdraw,retry,left]=log(dir+'/edges');
  const before=dir==='before';
  for(const meta of [m,t]){
    assert.equal(meta.engine,engine);
    assert.equal(meta.digest,checksum);
    assert.equal(meta.expect,before?'before':'after');
  }
  assert.equal(m.sequence,'1231422122');
  assert.equal(t.sequence,'1111111132');
  assert.equal(d.case,'download-pending');
  assert.ok(d.enabled);
  assert.equal(d.early,before?1:0);
  assert.equal(d.mismatch,before);
  assert.equal(d.finished.failures,1);
  assert.equal(d.finished.calls,before?2:1);
  assert.equal(d.rendered.sha256,sha(dir+'/02-preview.png'));
  assert.equal(d.actual.sha256,sha(dir+'/03-downloaded.png'));
  assert.equal(d.rendered.sha256===d.actual.sha256,!before);
  assert.deepEqual(late.retry,d.rendered);
  assert.ok(invite.matches);
  assert.deepEqual(remaining.map(x=>x.case),['withdraw','reopen','close']);
  for(const c of remaining)assert.ok(c.pendingClick&&c.staleDownloads===0);
  assert.deepEqual(final.errors,[]);
  assert.deepEqual(final.storage,[0,0]);
  assert.deepEqual(final.exports.map(x=>x.pending),[before,false,false]);
  assert.deepEqual(final.exports.map(x=>x.filename),['角色','角色','邀请'].map(x=>'心测-'+x+'卡-灵魂动物.png'));
  assert.equal(tie.tie,sha(dir+'/edges/tie-preview.png'));
  assert.equal(tie.downloaded,sha(dir+'/edges/tie-download.png'));
  assert.equal(tie.tie===tie.downloaded,!before);
  assert.equal(tie.calls,before?2:1);
  assert.equal(withdraw.invitation,invite.exported.sha256);
  assert.equal(withdraw.staleDownloads,0);
  assert.equal(retry.retries,2);
  assert.equal(retry.restored,!before);
  assert.equal(retry.original,retry.exported);
  assert.equal(left.staleDownloads,0);
  assert.deepEqual(left.errors,[]);
  console.log(dir,engine,checksum.slice(0,8),d.actual.sha256.slice(0,8),tie.downloaded.slice(0,8));
}
