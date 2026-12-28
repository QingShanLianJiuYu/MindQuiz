"""Verify retained rollback receipts, local screenshots and pinned manifests."""
import hashlib, json, re, struct, sys
from pathlib import Path
if not __debug__:raise SystemExit('Run with Python assertions enabled')

compact=len(sys.argv)==1
commit='0fcd48d78d82debf7073eaaa824b8e966c83016c'
manifest='cff588e6dd2d006c458ad4e779eab8da5724ed9148eaa9bddb6056b369238ea7'
def canonical(value):return json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
if compact:
 root=Path(__file__).resolve().parent
 text=(root/'results.json').read_text()
 bundle=json.loads(text)
 records=bundle['records']
else:
 base,old,new,givenCommit,givenManifest=sys.argv[1:]
 assert givenCommit==commit and givenManifest==manifest
 root=Path(base)
 text=root.with_suffix('.jsonl').read_text()
 assert not root.with_suffix('.err').read_bytes()
 records=list(map(json.loads,text.splitlines()))
assert not re.search(r'/(?:workspace|tmp|home)/|127\.0\.0\.1:\d+|https?://|localhost:\d+',text)
assert records[0]['sharedAcorn']=='8.15.0'
assert records[0]['lockSha256']=='90098fb7c2ed373834372de3ebf1e8702dbf5ffe9c5d2cff8be57df92a6d7258'
pins=[row for row in records if 'label' in row]
assert [row['label'] for row in pins]==['old','candidate']
assert [p['manifest'] for p in pins]==['b5d688983804210c08c5fa76770be653abfd7c9370e2ce4b2a489568c33e27d8',manifest]
assert [p['commit'] for p in pins]==['6bdeba853ee191466446bebefb50a1ee7cf387ff',commit]
assert all(p['clean'] for p in pins)
sha=lambda b:hashlib.sha256(b).hexdigest()
if compact:
 for p in pins:
  assert len(p['files'])==45 and p['filesIncludingManifest']==46
 for r in records:
  if 'httpDigest' not in r:continue
  p=pins[(r['cut']-1)%2]
  raw=p['files']
  cols=r.pop('assets')
  assert set(cols)==set(['js/candidate-entry.js','js/productHistory.js','js/productStorage.js','js/productView.js',
      'js/quizModal.js','js/productTeamContent.js','js/productContent.js','js/productReportPresentation.js','css/product-candidate.css'])
  for k,v in [('http',raw),('matched',{key:raw[key] for key in cols})]:
   assert r.pop(k+'Count')==len(v) and r.pop(k+'Digest')==sha(canonical(v))
   r[k]=v
 assert sha(canonical(records))==bundle['canonicalLogSha256']
for src,r in ([] if compact else zip([Path(old),Path(new)],pins)):
 m=(src/'artifact-manifest.json').read_bytes()
 assert sha(m)==r['manifest']
 obj=json.loads(m)
 assert obj['source']['mainSha256']==r['sourceMain']
 assert {f['path']:f['sha256'] for f in obj['files']}==r['files']
 for f in obj['files']:
  b=(src/f['path']).read_bytes()
  assert len(b)==f['bytes'] and sha(b)==f['sha256']
 assert len(r['files'])+1==r['filesIncludingManifest']
starts=[r for r in records if 'matched' in r]
assert [r['version'] for r in starts]==['old','candidate']*4
assert [r['phase'] for r in starts]==['team']*4+['voice']*4
assert [r['cut'] for r in starts]==list(range(1,9))
assert [r['sameOrigin'] for r in starts]==[False]+[True]*7
assert len({r['browser'] for r in starts})==1
for i,r in enumerate(starts):
 p=pins[i%2]
 assert r['manifest']==p['manifest'] and r['http']==p['files']
 assert r['noStore'] and r['httpStatus']==200 and not r['homeDraftReads'] and not r['homeWrites']
 assert r['matched']==starts[i%2]['matched']
 assert len(r['matched'])==9 and all(p['files'][name]==h for name,h in r['matched'].items())
select=lambda k,phase=None:[r for r in records if k in r and (not phase or r['phase']==phase)]
for phase,oldRev,newRev,sheet,score,winner in [('team',2,3,'31215',3,'verification'),('voice',4,5,'134333',10,'amiable')]:
 reports=select('report',phase)
 assert [r['report'] for r in reports]==[oldRev,newRev]
 assert [r['declinedThenAccepted'] for r in reports]==[False,True]
 assert all(r['sheet']==sheet and r['score']==score and r['winner']==winner and r['otherRowsPreserved'] and not r['personalNoteInSummary'] and r['historyCount']==(1 if phase=='team' else 2) for r in reports)
 if phase=='voice':
  assert [r['heading'] for r in reports]==['先听清彼此需求','找个机会私下说']
  assert reports[0]['lead']=='先确认对方需要什么'
  assert reports[1]['lead'].startswith('第 2、5、6 题，你选择私下')
 reads=select('reportRead',phase)
 assert [r['tag'] for r in reads]==['candidate-v'+str(oldRev),'old-v'+str(newRev),'return-v'+str(newRev)]
 assert [r['actionCount'] for r in reads]==[1,0,1]
 assert [r['genericVisible'] for r in reads]==[True,False,True]
 assert [r['summaryHash'] for r in reads]==[reports[i]['summaryHash'] for i in [0,1,1]]
 saved=select('partial',phase)
 assert [r['partial'] for r in saved]==['prior','upgraded']
 expected=[saved[i]['hash'] for i in [0,1,1]]
 assert [r['draftHash'] for r in reads]==expected
 assert [r['hash'] for r in select('resumedAt',phase)]==expected
 assert [r['round'] for r in select('round',phase)]==['pass']
reads=select('reportRead')
assert len(reads)==7 and all(r['rowListed'] and r['readerOpened'] and r['titleMatches'] and r['testNameMatches'] and r['versionShown'] and
 r['historyBytesPreserved'] and r['draftBytesPreserved'] and not r['writes'] and not r['personalTextVisible'] for r in reads)
saved=select('partial')
assert len(saved)==6 and all(r['ttlHours']==24 and r['expiryProvedAtSave'] and r['exitUnchanged'] for r in saved)
[hashCase]=select('hashOnly')
assert hashCase['documentReused'] and hashCase['earlierDraftWrites']==1
assert hashCase['combinedEvents']==hashCase['priorEvents']+hashCase['newHistoryReads']
assert not hashCase['newWrites'] and not hashCase['newDraftReads']
lookups=select('lookup')
assert all(r['newDocument'] and r['homeHistoryReads']>0 and r['homeDraftReads']==0 for r in lookups)
assert [r['count'] for r in lookups]==[1,1,1,1,2,1]
assert all(r['explicitReads']==[5,5] and not r['writes'] and r['introRechecked'] and r['collapsed'] and r['expiryUnchanged'] for r in lookups)
resumed=select('resumedAt')
assert len(resumed)==8 and all(r['resumedAt']==3 and r['answered']==2 and r['draftBytesUnchanged'] and r['expiryUnchanged'] and r['summaryBytesUnchanged'] and r['consent'] for r in resumed)
assert [r['hash'] for r in resumed[-2:]]==[saved[-1]['hash'],saved[-2]['hash']]
cleared=select('discarded')
assert [r['otherDraftKept'] for r in cleared]==[0,0,1,0]
assert [r['historyRows'] for r in cleared]==[1,2,2,1]
assert all(r['draftWrites']==1 and r['historyBytesUnchanged'] for r in cleared)
[removal]=select('removedSummary')
team=select('report','team')[1]['summaryHash']
assert removal['removedSummary']=='communication-style' and removal['retainedSummary']=='meeting-role'
assert removal['retainedSummaryHash']==reads[-1]['summaryHash']==team
assert removal['retainedDraftHash']==saved[-2]['hash']
assert removal['exactOriginalSummary'] and removal['cancelNoWrites'] and removal['historyWrites']==1
assert reads[-1]['genericVisible'] and reads[-1]['actionCount']==1
images=select('file')
assert len(images)==len({r['file'] for r in images})==32
assert [len(select('file',key)) for key in ['team','voice','isolation']]==[11,13,8]
pictures={p.name for p in root.glob('*.png')}
if compact:
 assert pictures==set(bundle['retained'])=={'team-old-v3-history.png','team-return-v3-history.png','voice-old-v5-history.png','voice-return-v5-history.png','isolation-team-retained.png'}
 assert pictures.issubset({r['file'] for r in images})
else:assert pictures=={r['file'] for r in images}
for row in images:
 assert re.fullmatch(r'[a-f0-9]{64}',row['sha256'])
 if row['file'] not in pictures:continue
 b=(root/row['file']).read_bytes()
 assert sha(b)==row['sha256'] and struct.unpack('>II',b[16:24])==(390,844)
final=records[-1]
assert final['result']=='pass' and final['swaps']==8 and final['sameOrigin'] and final['singlePage'] and final['cleanSources'] and not final['errors']
assert final['remainingDrafts']==0 and final['retainedSummaryHash']==team
totals=dict(result='verified',screens=len(images),sameOriginStarts=len(starts),httpFiles=sum(len(r['http']) for r in starts),
 browserResponses=sum(len(r['matched']) for r in starts),lookupRounds=len(lookups),resumptions=len(resumed),genericHistoryViews=sum(r['actionCount'] for r in reads),
 legacyReadWithoutAction=sum(r['actionCount']==0 for r in reads),ttlHours=24,keptTeamSummary=True)
if compact:assert bundle["assertions"]==totals
print(json.dumps(dict(**totals,checkedPngs=len(pictures),compact=compact)))
