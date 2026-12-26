import pathlib,json
for p in sorted(pathlib.Path('proof').glob('*.jsonl')):
 rows=list(map(json.loads,p.read_text().splitlines()))
 active=[r for r in rows if r.get('focus')=='candidate-draft' and r.get('text')]
 print(p,len(active),[r.get('mode') for r in rows if r.get('verified')])
 print([(r['mode'],r['stage'],r['input']['y'],r['receipt']['y']) for r in active])
 assert len(active)==10
 assert all(r['receipt']['visible'] and r['input']['visible'] and r['x']==0 for r in active)
 assert sum(r.get('verified',False) for r in rows)==2
