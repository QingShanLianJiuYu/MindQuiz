"""Run only against a private sibling directory produced by prepare.sh."""
from pathlib import Path
import subprocess, hashlib, json, sys
from concurrent.futures import ThreadPoolExecutor
base, out = (Path(arg).resolve() for arg in sys.argv[1:])
ev = Path(__file__).resolve().parent.parent
digest = '5ccb95cae2a52e0a81b4692ea0b3c9c6a52f741caddb9cc34e842f92bb0e9c01'
changed = ['js/candidate-entry.js','js/productContent.js','js/productStorage.js','js/productView.js']
def lookup(folder):
    return {str(p.relative_to(folder)):hashlib.sha256(p.read_bytes()).hexdigest()
            for p in folder.rglob('*') if p.is_file()}
report = {'base': '196bec8dbf627c4664da1450e36253f69a8d5d57', 'original':'beeb059dc7858e6e59323870e0602913703f7e42','trial':{},'commands':{}}
for before,after in [('a','trial'),('v32','C'),('d','D')]:
    previous=lookup(base/before)
    current=lookup(out/after)
    assert set(previous)==set(current)
    manifest='artifact-manifest.json' if before=='a' else 'internal-manifest.json'
    delta=sorted(k for k in current if previous[k]!=current[k] and k!=manifest)
    assert delta==(['js/productContent.js'] if before=='d' else changed)
    report['trial'][after]={'files':len(current),'sha256':current[manifest],'changed':delta}
assert report['trial']['trial']['sha256']==digest

# Adapt only the exact expected manifest, file scope, and asynchronous timing.
history=(ev/'report-compat/history.mjs').read_text().replace('099dfd9dca6dadd2840efefc6b7177be3317c4c296331c375d21cffb493e0388',digest)
history=history.replace("['js/productContent.js', 'js/productView.js']",repr(changed))
(out/'history.mjs').write_text(history)
tabs=(ev/'report-concurrency/two-tabs.mjs').read_text()
internal=tabs.replace("resolve(trialDir, 'trial')","resolve(trialDir, 'C')").replace('startCandidateArtifact','startInternalCandidate').replace('serve-candidate-artifact.mjs','serve-internal-candidate.mjs').replace('artifact-manifest.json','internal-manifest.json').replace('startInternalCandidate({ root })',"startInternalCandidate(root, { profile: 'v32' })")
# Internal loopback exposes only an origin. Its directory is /candidate/.
internal=internal.replace('server.url', "(server.origin + '/candidate/')")
(out/'internal.mjs').write_text(internal)
def run(label,cmd):
    result=subprocess.run(cmd,cwd=out/'source',shell=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=120)
    data=result.stdout
    (out/(label+'.log')).write_bytes(data)
    row={'command':cmd,'exit':result.returncode,'sha256':hashlib.sha256(data).hexdigest()}
    if result.returncode:row['error']=data.decode()[-1800:]
    elif label=='unit':row['tests']=data.decode().splitlines()[-8:]
    report['commands'][label]=row
    print(label,result.returncode,flush=True)
def browser(engine):
    prefix='MQ_INTERNAL_WEBKIT=1 ' if engine=='webkit' else ''
    cmds={
       'old-and-new':f'node ../history.mjs "{base}/source" "{base}/a" .. {engine}',
       'two-tabs-A':f'node "{ev}/report-concurrency/two-tabs.mjs" .. {engine}',
       'two-tabs-C':f'node ../internal.mjs .. {engine}',
       'rapid-C':prefix+'node tests/ci/product-history-focus-browser.mjs ../C',
       'editor':prefix+'node tests/ci/workbench-cases-browser.mjs ../C',
       'play-D':prefix+'node tests/ci/workbench-cases-browser.mjs --candidate ../D'}
    for label,cmd in cmds.items():run(engine+'-'+label,cmd)
run('unit','node --test tests/ci/workbench-*.test.mjs tests/ci/content-inspector.test.mjs tests/ci/candidate-build.test.mjs tests/ci/content-registry.test.mjs')
with ThreadPoolExecutor(max_workers=2) as pool:
    list(pool.map(browser,('chromium','webkit')))
(out/'combined.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
sys.exit(int(any(r['exit']!=0 for r in report['commands'].values())))
