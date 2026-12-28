from pathlib import Path
import sys,json,hashlib,re
if not __debug__:raise SystemExit('Enable Python assertions')
root=Path(sys.argv[1])
text=root.with_suffix('.jsonl').read_text()
assert not root.with_suffix('.err').read_text()
assert not re.search(r'/workspace/|/tmp/|/home/|127\.0\.0\.1:\d+|https?://|localhost:\d+',text)
records=list(map(json.loads,text.splitlines()))
pins=[row for row in records if 'label' in row]
assert [row['label'] for row in pins]==['old','candidate']
starts=[row for row in records if 'matched' in row]
assert [r['version'] for r in starts]==['old','candidate','old','candidate']
assert [r['sameOrigin'] for r in starts]==[False,True,True,True]
assert all(len(r['matched'])==9 and not r['homeDraftReads'] and not r['homeWrites'] and
           r['manifest']==pins[i%2]['manifest'] and r['matched']==starts[i%2]['matched'] for i,r in enumerate(starts))
reads=[r for r in records if 'actionCount' in r]
assert [r['tag'] for r in reads]==['candidate-v2','old-v3','return-v3']
assert all(r['historyBytesPreserved'] and r['draftBytesPreserved'] and not r['writes'] for r in reads)
lookups=[r for r in records if 'lookup' in r]
assert len(lookups)==2 and all(r['explicitReads']==[5,5] and not r['writes'] and r['introRechecked'] for r in lookups)
resumed=[r for r in records if 'resumedAt' in r]
assert len(resumed)==3 and all(r['resumedAt']==3 and r['answered']==2 and r['draftBytesUnchanged'] and r['expiryUnchanged'] for r in resumed)
images=[r for r in records if 'file' in r]
assert len(images)==len(set(row['file'] for row in images))==11
for row in images:
 assert hashlib.sha256((root/row['file']).read_bytes()).hexdigest()==row['sha256']
assert records[-1]['result']=='pass' and records[-1]['legacyReading']==reads[1] and not records[-1]['errors']
print('ok',len(starts)*9,'resources',len(images),'screens',len(lookups),'lookup rounds',len(resumed),'resumptions')
print(json.dumps(reads[1]))
