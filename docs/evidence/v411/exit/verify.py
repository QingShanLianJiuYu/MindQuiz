"""Cross-check the captured JSONL and list warnings first hidden by focus scrolling."""
import json,sys
from pathlib import Path
src=Path(sys.argv[1]) if len(sys.argv)>1 else Path('evidence')
for path in sorted(src.glob('*.jsonl')):
 rows=[json.loads(line) for line in path.read_text().splitlines()]
 if not rows:continue
 info=rows[0]
 expected=1 if src.name=='baseline' else (5 if info['internal'] else 3)
 closed=[j for j in rows if j.get('stage')=='verified']
 print(path,info['version'],len(closed),expected,info['manifest'])
 assert not info['dirty']
 for j in rows[1:]:
  if 'file' in j:assert (src/j['file']).exists()
  if 'errors' in j:assert not j['errors']
  if 'f' not in j:continue
  tag=j['op']+'/'+j['stage']
  f=j['focus']
  if max(j['x'])>0 or not f['xFit'] or not f['hit'] or f['shown']+1<f['height']:print(tag,'focus',j['f'],f,'overflow',j['x'])
  if j['stage']=='q2':
   print(tag,j['hint'])
   assert j['group']=='candidate-question-hint'
  for point in ['receiptY','warningY']:
   if point=='receiptY' and j.get('warning'):continue
   m=j.get(point)
   if not m:continue
   if m['shown']+1<m['height']:print(tag,point,m['shown'],m['height'])
 if len(closed)!=expected:print('INCOMPLETE')
