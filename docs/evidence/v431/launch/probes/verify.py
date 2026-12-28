from pathlib import Path
import hashlib, json, os, re, subprocess, sys
assert __debug__
os.umask(0o077)
scope, page, preview, out, profiles = sys.argv[1:]
preview, out, profiles = map(Path, (preview,out,profiles))
workbench=scope=='workbench'
assert scope in ('five','v32','workbench')
route='content-inspector' if workbench else 'candidate'
assert re.fullmatch('http://127[.]0[.]0[.]1:[0-9]+/'+route+'/',page)
product=json.loads(profiles.read_bytes())
row,=[r for r in product['profiles'] if r['name']==('v32' if workbench else scope)]
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
assert subprocess.check_output(['git','rev-parse','HEAD']).decode().strip()==product['commit']
assert not subprocess.check_output(['git','status','--porcelain','-uall'])
if workbench:
    manifest=preview/'internal-manifest.json'
    asset=Path('scripts/content-workbench/editor.js')
    assert digest(asset)==product['workbench_assets']['editor.js']
else:
    receipt=json.loads((preview/'receipt.json').read_bytes())
    assert receipt['source']['commit']==product['commit'] and receipt['source']['checkoutDirty'] is False
    manifest=preview/'artifact'/receipt['manifestFile']
    asset=preview/'artifact/js/candidate-entry.js'
    entry,=[f for f in json.loads(manifest.read_bytes())['files'] if f['path']=='js/candidate-entry.js']
    assert digest(asset)==entry['sha256']
assert digest(manifest)==row['manifest_sha256']
probe=Path(__file__).with_name('launch.mjs')
dest=out/'new'
dest.mkdir()
meta=dict(scope=scope,source=product['commit'],manifest=digest(manifest),probe=digest(probe),asset=digest(asset))
(dest/'input.json').write_text(json.dumps(meta,indent=2)+'\n')
subprocess.run(['node',probe,scope,page,dest,digest(asset)],check=True,timeout=800)
checks=json.loads((dest/'result.json').read_bytes())
assert checks['asset']==meta['asset'] and checks['scope']==scope and checks['errors']==[]
print(json.dumps(meta))
