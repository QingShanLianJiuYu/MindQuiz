import json,hashlib
from pathlib import Path
summary={'config':{},'checks':{},'scripts':{},'activation':{}}
for f in ['check.mjs','follow.mjs','follow-fresh.mjs','run.sh']:
 summary['scripts'][f]=hashlib.sha256(Path(f).read_bytes()).hexdigest()
for base in sorted(Path('.').glob('*-all')):
 rows=[json.loads(r) for r in (base/'cases.jsonl').read_text().splitlines()]
 nav=[r for r in rows if r['stage']=='nav']
 links=[s for r in nav for s in r['links']]
 meta=json.loads((base/'meta.json').read_text())
 assert all([r['text'] for r in row['links']]==['MindQuiz 心测','探索测试','本机历史','方法与隐私'] for row in nav)
 assert len(rows)==550 and not any(d['failed'] for d in rows)
 assert all(d['doc']==d['inner']==d['width']==d['visual'] for d in rows)
 assert all(n['hit'] and n['visible'] and n['full'] and n['target'] for n in links)
 summary['config']={k:meta[k] for k in ['a','shop','config','configSHA256']}
 summary['widths']=sorted(d['width'] for d in nav)
 summary['checks'][base.name]=dict(version=meta['version'],font=meta.get('fonts'),navigations=len(nav),linkFocus=len(links),intro=sum(d['stage'].endswith('intro') for d in rows),questions=sum('-Q' in d['stage'] for d in rows),reports=sum(d['stage'].endswith('report') for d in rows),samples=len(rows),failures=sum(bool(r['failed']) for r in rows),nav375=next(d for d in nav if d['width']==375))
for f in Path('.').glob('follow-*.json'):
 rows=json.loads(f.read_text())
 summary['activation'][f.stem]=dict(tests=len(rows),failures=[r for r in rows if r.get('error')])
summary['exits']={str(p):int(p.read_text()) for p in Path('.').glob('*.exit')}
Path('summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
print(summary['activation'], summary['exits'])
