"""Run at a full Git checkout. Arguments: guide SHA and paths to verified five builds for 4.18, 4.20 in this order."""
from pathlib import Path
import hashlib, subprocess, sys, json, re

def git(*args):
    return subprocess.check_output(['git', *args])

def sha(data):
    return hashlib.sha256(data).hexdigest()

def blob(ref, path):
    return git('show', ref + ':' + path)

root = sys.argv[1]
assert re.fullmatch('[0-9a-f]{40}',root)
assert git('rev-parse', 'HEAD').decode().strip() == root
assert git('rev-parse','--is-shallow-repository') == b'false\n'
dates = ['8a2cad5689c2f5808a902b6376192c42a611cbf3',root]
sources = ['c4137a1cd23f1954def3f59ba7dc61c0da4157a7','87d62677b95e475bc6fb04e737142ce6224d5ca0']
git('merge-base','--is-ancestor',dates[0],sources[1])
guide = blob(root, 'docs/RC15.md').decode()
entry = 'scripts/candidate-delivery/Rebuild-MindQuiz.ps1'
assert len(sys.argv) == 4
for v, label, source, base in zip(['418','420'], dates, sources, sys.argv[2:]):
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
    assert src == source
    q = json.loads(blob(ref,'docs/TASK_QUEUE.json'))['tasks']
    t, = [r for r in q if r['id']=='MQD-116']
    assert t['status']=='BLOCKED'
    current = t['current_rebuild']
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
    five = next(p for p in profile['profiles'] if p['name'] == 'five')
    rootdir = Path(base)
    assert five['catalog']==['spirit-animal','communication-style','happiness-source','ei-person','meeting-role']
    assert all(not p.is_symlink() for p in rootdir.rglob('*'))
    raw = (rootdir/'artifact-manifest.json').read_bytes()
    obj = json.loads(raw)
    assert sha(raw) == five['manifest_sha256'] and sha(raw) in rc
    assert re.search(r"five\s*=.*" + sha(raw), ps1.decode())
    assert obj['testIds'] == five['catalog'] and len(obj['files']) + 1 == five['file_count']
    paths = {x['path'] for x in obj['files']}
    assert len(paths) + 1 == five['file_count']
    assert {p.relative_to(rootdir).as_posix() for p in rootdir.rglob('*') if p.is_file()} == paths|{'artifact-manifest.json'}
    for f in obj['files']:
        data = (rootdir/f['path']).read_bytes()
        assert sha(data) == f['sha256'] and len(data) == f['bytes']
    print(json.dumps(dict(version=v, guide=ref, script=pin, launcherSha256=sha(ps1), source=src, digest=sha(raw), matchedFilesIncludingManifest=len(paths)+1)))
