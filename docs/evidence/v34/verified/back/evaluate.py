from pathlib import Path
from collections import Counter
import json
def rows(p):
 return [json.loads(row) for row in Path(p).with_suffix('.jsonl').read_text().splitlines()]
def exitcode(p):
 return int(Path(p).with_suffix('.exit').read_text())
def sample(p):
 lines=rows(p)
 pair=[x for x in lines if x.get('event')=='pair']
 reads=[x for x in lines if x.get('event')=='readback-unsubmitted']
 return dict(**lines[0],file=p+'.jsonl',exit=exitcode(p),pairs=len(pair),
   wrong_first=sum(x['first']['q']!=x['from']-1 or x['first']['selected']!=x['expected'] for x in pair),
   skips=sum(x['double'] for x in pair),
   overwrites=sum(x['overwritten'] for x in pair),
   toggles=sum(x['first']['draft']!=x['second']['draft'] for x in pair),
   clicked=Counter(x['trace'][-1]['hit'] for x in pair),
   completed_readbacks=len(reads),changed_readbacks=sum(len(x['changed']) for x in reads),
   max_ms=round(max(x['trace'][-1]['t']-x['trace'][0]['t'] for x in pair),2))
def snapshots(p):
 return dict(file=p+'.jsonl',exit=exitcode(p),runs=[dict(engine=x['engine'],save=x['save'],before=x['before']['stored'],second=x['second']['stored'],resume=x['resume'],readback=x['readback']) for x in rows(p) if len(x['letters'])==10])
def collect(runs,phases):
 return dict(journeys=[sample(prefix+'-'+e) for prefix in runs for e in ('0','1')],draft=[snapshots(prefix+'/'+e) for prefix in phases for e in ('0','1')])
original=collect(['measured','all-a'],['verified'])
fix=collect(['fixed','fixed-a'],['repaired','storage'])
summary=dict(initial=[sample('first-'+e) for e in ('0','1')],original=original,fix=fix)
Path('summary.json').write_text(json.dumps(summary,indent=2,ensure_ascii=False)+'\n')
for key in ['original','fix']:
 for row in summary[key]['journeys']:
  print(*(row[k] for k in ['file','exit','pairs','skips','overwrites','toggles','completed_readbacks','changed_readbacks','max_ms']))
for j in fix['journeys']:
 assert j['exit']==j['wrong_first']==j['changed_readbacks']==j['overwrites']==j['toggles']==j['skips']==0
 assert j['completed_readbacks']==6 and j['pairs']==45 and j['max_ms']<=350
for d in fix['draft']:
 assert d['exit']==0 and len(d['runs'])==2
 for x in d['runs']:
  assert x['save']==x['resume'] and x['before']==x['second']==int(x['save'])*10
