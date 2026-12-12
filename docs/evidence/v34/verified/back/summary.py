from pathlib import Path
import json,sys
from collections import Counter
for p in sorted(Path('.').glob((sys.argv[1] if len(sys.argv)>1 else 'first')+'-*.jsonl')):
 d=[json.loads(row) for row in p.read_text().splitlines()]
 rows=[row for row in d if row.get('event')=='pair']
 print(p,'pairs',len(rows),'double',sum(x['double'] for x in rows),'overwrites',sum(x['overwritten'] for x in rows),'second-targets',Counter(x['trace'][-1]['hit'] for x in rows))
 for row in rows:
  if row['overwritten'] or row['double']:
   print(row['quiz'],row['width'],row['from'],(row['x'],row['y']),'→',row['second']['q'],row['expected'],row['second']['selected'],row['trace'][-1]['detail'],row['trace'][-1]['hit'])
 for row in d:
  if row.get('event')=='readback-unsubmitted': print('read',row['quiz'],row['width'],row['changed'])
