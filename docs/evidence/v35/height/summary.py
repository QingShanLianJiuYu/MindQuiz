import json
from pathlib import Path
rows=[json.loads(line) for path in Path('.').glob('*.jsonl') for line in path.read_text().splitlines() if '"fromCatalog":' in line]
def ok(box):return all(box['hit']) and box['full']
print('pairs',len(rows))
for key in sorted(set((d['engine'],d['profile'],d['width'],d['action']) for d in rows)):
 vals=[d for d in rows if (d['engine'],d['profile'],d['width'],d['action'])==key]
 print(*key,'n=',len(vals),'catalog-visible=',sum(ok(d['fromCatalog']) for d in vals),'report-visible=',sum(ok(d['fromReport']) for d in vals),'report-worst-bottom=',max(d['fromReport']['y'][1] for d in vals))
 for row in vals:
  if not ok(row['fromReport']):print(' ',row['id'],row['fromCatalog']['y'],row['fromReport']['y'],'tab',row['fromReport']['afterTab'])
