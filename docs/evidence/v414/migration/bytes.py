"""Verify the two old downloads and compare projected v4 bytes without using workbench code."""
from hashlib import sha256
from copy import deepcopy
from pathlib import Path
from sys import argv
import json
work=Path(argv[1])
fixture=Path('tests/ci/fixtures/workbench-1b5d9db')
encode=lambda x,ordered=False: json.dumps(x,sort_keys=ordered,ensure_ascii=False,separators=(',',':')).encode()
sha=lambda b:sha256(b).hexdigest()
hash_value=lambda obj: sha(encode(obj,True))
def expected_content(d):
    section={k:v for k,v in d.items() if k not in ['id','mode','questions','results','ties','nearScoreGap','versions','revision']}
    section['questions']=[dict(id=q['id'],question=q['question'],options=[dict(id=o['id'],text=o['text']) for o in q['options']]) for q in d['questions']]
    digest=hash_value(dict(id=d['id'],mode=d['mode'],axis='content',value=section))
    return d['id']+'-workbench-content-'+digest
def progress(d):
    code=hash_value(dict(progress=1,draft=d,resultOrder=list(d['results'])))
    return dict(progress=1,draft=d,sha256=code)
d=json.loads((fixture/'happiness-source-v1.json').read_bytes())
assert d['versions']['content']==expected_content(d)
assert d['scope']=='draft-only' and d['rights']==d['publication']=='pending'
assert encode(progress(dict(d,revision=2,name='')))==(fixture/'happiness-source-v2-6ec0ae05f0.progress.json').read_bytes()
new=deepcopy(d)
new['source']['versions']['report']='happiness-source-p02-r02-report-v4'
new['revision']=2
new['versions']['content']=expected_content(new)
# Progress preserves the previous local version axes until it becomes a complete snapshot.
unfinished=progress(dict(new,name='',revision=3,versions=d['versions']))
assert new['versions']['report']==d['versions']['report'] and new['versions']['scoring']==d['versions']['scoring']
admissions=json.loads(Path('scripts/content-workbench/admissions.json').read_bytes())
for engine in ['chromium','webkit']:
    for name,data in [('v2.json',new),('v3-'+unfinished['sha256'][:10]+'.progress.json',unfinished)]:
        b=(work/(engine+'-happiness-source-'+name)).read_bytes()
        assert b==encode(data)
        assert not any(row['sha256']==sha(b) for row in admissions)
    report=json.loads((work/('browser-'+('0' if engine=='chromium' else '1')+'.jsonl')).read_bytes())
    tested=[row['sha256'] for row in report['upgrades'] if row['from']==d['source']['versions']['report']]
    assert tested==[sha(encode(new)),sha(encode(dict(new,revision=3)))]
    print(json.dumps(dict(engine=engine,old=d['versions']['content'],current=new['versions']['content'],byteIdentical=True,pending=True,admitted=False,upgraded=tested)))
