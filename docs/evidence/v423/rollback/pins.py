"""Run at a full Git checkout. Arguments: guide, script, product SHA and paths to verified five builds for 4.20, 4.23 in this order."""
from pathlib import Path
import hashlib, subprocess, sys, json, re

def git(*args):
    return subprocess.check_output(['git', *args])

def sha(data):
    return hashlib.sha256(data).hexdigest()

def blob(ref, path):
    return git('show', ref + ':' + path)

if not __debug__:raise SystemExit('Run with assertions enabled')
assert len(sys.argv)==6
root,pin423,src423 = sys.argv[1:4]
for ref in (root,pin423,src423):
    assert re.fullmatch('[0-9a-f]{40}',ref)
assert git('rev-parse', 'HEAD').decode().strip() == root
assert git('rev-parse','--is-shallow-repository') == b'false\n'
dates = ['c898c36ef9230367ee1cefc0523dcfdb1e9a2895',root]
sources = ['87d62677b95e475bc6fb04e737142ce6224d5ca0',src423]
pins = ['a935c98ce0d6a7f7c54fcd2769eb258c6fcf3528',pin423]
intermediate='94beb912e93019ef1240dc2133ab684ceb45d01c'
receipt='4a626e0e86bba382cf8c31b1a5de4270e25acbda'
assert len(set([*dates,*sources,*pins,intermediate,receipt]))==8
git('merge-base','--is-ancestor',dates[0],intermediate)
git('merge-base','--is-ancestor',intermediate,receipt)
git('merge-base','--is-ancestor',receipt,src423)
assert git('diff','--name-only',receipt,src423,'--','js','css','assets','scripts').decode().splitlines()==['js/productStorage.js']
assert blob(intermediate,'js/main.js')!=blob(receipt,'js/main.js')==blob(src423,'js/main.js')
assert blob(intermediate,'js/productStorage.js')==blob(receipt,'js/productStorage.js')!=blob(src423,'js/productStorage.js')
storage=blob(src423,'js/productStorage.js').decode()
for guard in ["if (!matches()) return 'changed';", "return matches() ? true : 'changed';",
              "if (cursor.conflict) return 'changed';","if (result === 'changed') cursor.conflict = true;", "if (!lock) return 'busy';"]:
    assert guard in storage
guide = blob(root, 'docs/RC15.md').decode()
entry = 'scripts/candidate-delivery/Rebuild-MindQuiz.ps1'
for v, label, source, script, base in zip(['420','423'], dates, sources, pins, sys.argv[4:]):
    ref = git('rev-parse', '--verify', label+'^{commit}').decode().strip()
    if ref != root:
        assert f'blob/{ref}/docs/RC15.md' in guide
    rc = blob(ref, 'docs/RC15.md').decode()
    cmd = rc.split('```powershell\n')[1].split('```')[0]
    folder = f'docs/evidence/v{v}/'
    owner = json.loads(blob(ref,folder + 'owner-guide.json'))
    record = json.loads(blob(root,folder + 'owner-guide.json'))
    assert all(record[k] == owner[k] for k in ['script','source','sha256'])
    src, pin = owner['source'], owner['script']
    assert src == source and pin == script
    assert owner['owner_received'] is False and record['owner_received'] is False
    assert f'核对 V4.{v[1:]}' in rc.split('## 历史版本')[0]
    if v=='420':
        assert owner['sha256']=='6ae7676f9acd35dc644c71c4796ef705573bad786144bf782ca401f8f3d0ba92'
    else:
        assert '挑个时候歇一歇' in rc and 'Esc' in rc and '已清除本机草稿' in rc
    q = json.loads(blob(ref,'docs/TASK_QUEUE.json'))['tasks']
    t, = [r for r in q if r['id']=='MQD-116']
    assert t['status']=='BLOCKED' and t['tested_code']==src
    if v=='423':
        delivery,=[r for r in q if r['id']=='MQD-236']
        assert delivery['stage']=='V4.23'
        assert sorted(delivery['depends_on'])==['MQD-234','MQD-235','MQD-237','MQD-238']
    current = t['current_rebuild']
    assert current['owner_received'] is False
    assert (current['script'], current['source'], current['checks']) == (pin,src,folder+'owner-guide.json')
    assert f'https://raw.githubusercontent.com/QingShanLianJiuYu/MindQuiz/{pin}/{entry}' in cmd
    assert "$scope = 'five'" in cmd and f"$expected = '{owner['sha256']}'" in cmd
    ps1 = blob(pin,entry)
    assert ps1 == blob(ref,entry) and sha(ps1) == owner['sha256']
    assert f"$commit = '{src}'" in ps1.decode()
    git('merge-base','--is-ancestor',src,pin)
    git('merge-base','--is-ancestor',pin,ref)
    profile = json.loads(blob(ref,folder+'profiles.json'))
    assert profile['commit'] == src
    assert profile==json.loads(blob(pin,folder+'profiles.json'))
    if v=='423':assert profile['compared_with']==sources[0]
    five = next(p for p in profile['profiles'] if p['name'] == 'five')
    rootdir = Path(base)
    assert not rootdir.is_symlink() and rootdir.is_dir()
    assert five['catalog']==['spirit-animal','communication-style','happiness-source','ei-person','meeting-role']
    assert all(not p.is_symlink() for p in rootdir.rglob('*'))
    raw = (rootdir/'artifact-manifest.json').read_bytes()
    obj = json.loads(raw)
    assert sha(raw) == five['manifest_sha256'] and sha(raw) in rc
    assert re.search(r"five\s*=.*" + sha(raw), ps1.decode())
    assert obj['source']['mainSha256']==sha(blob(src,'js/main.js'))
    assert obj['testIds'] == five['catalog'] and len(obj['files']) + 1 == five['file_count']
    paths = {x['path'] for x in obj['files']}
    assert len(paths) + 1 == five['file_count']
    assert {p.relative_to(rootdir).as_posix() for p in rootdir.rglob('*') if p.is_file()} == paths|{'artifact-manifest.json'}
    for f in obj['files']:
        data = (rootdir/f['path']).read_bytes()
        assert sha(data) == f['sha256'] and len(data) == f['bytes']
    assert f"report: 'ei-person-p03-r01-report-v{1 if v=='420' else 2}'" in (rootdir/'js/productSocialContent.js').read_text()
    print(json.dumps(dict(version=v, guide=ref, script=pin, launcherSha256=sha(ps1), source=src, digest=sha(raw), matchedFilesIncludingManifest=len(paths)+1)))
