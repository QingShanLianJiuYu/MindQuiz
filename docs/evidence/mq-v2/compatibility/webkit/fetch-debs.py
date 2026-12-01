import concurrent.futures
import hashlib
import json
import lzma
import pathlib
import re
import subprocess
import sys

root = pathlib.Path(__file__).resolve().parent
index_path = 'main/binary-amd64/Packages.xz'
payload = (root / 'debian' / 'Packages.xz').read_bytes()
release = (root / 'debian' / 'Release.authenticated').read_text()
sha256 = release.split('\nSHA256:\n', 1)[1].split('\nSHA512:', 1)[0]
expected, size, _ = next(line.split() for line in sha256.splitlines() if line.strip().split()[-1] == index_path)
assert len(payload) == int(size) and hashlib.sha256(payload).hexdigest() == expected
print(json.dumps({'verifiedDebianPackageIndex':index_path, 'sha256':expected, 'bytes':len(payload)}), flush=True)
packages = {}
for entry in lzma.decompress(payload).decode().split('\n\n'):
    fields = dict(line.split(': ', 1) for line in entry.splitlines() if re.match(r'^[A-Za-z0-9-]+: ', line))
    if fields.get('Architecture') in ('amd64', 'all') and 'Package' in fields:
        packages[fields['Package']] = fields

def fetch(name):
    fields = packages[name]
    path = fields['Filename']
    assert re.fullmatch(r'pool/[A-Za-z0-9+./~_\-]+\.deb', path)
    target = root / 'debs' / pathlib.Path(path).name
    if not target.exists():
        subprocess.run(['curl', '-fSsL', '--max-time', '45', 'https://deb.debian.org/debian/' + path, '-o', target], check=True)
    data = target.read_bytes()
    assert len(data) == int(fields['Size']) and hashlib.sha256(data).hexdigest() == fields['SHA256']
    return target, {'package':name, 'version':fields['Version'], 'architecture':fields['Architecture'],
                    'sha256':fields['SHA256'], 'bytes':len(data), 'relativePath':path}

with concurrent.futures.ThreadPoolExecutor(max_workers=3) as downloads:
    results = list(downloads.map(fetch, sys.argv[1:]))
for target, description in results:
    subprocess.run(['dpkg-deb', '-x', target, root / 'lib-root'], check=True)
    print(json.dumps(description), flush=True)
