from hashlib import sha256
import json
from pathlib import Path
import struct

root = Path(__file__).resolve().parent
c5 = 'c5fdc5a3a1dad511e5e3fdef5180641b196d1435'
fc8 = 'fc8a0c77bcac479fbb460986348a371664ec676a'
profiles = {'desktop': (1440, 900), 'touch': (390, 844)}
keys = ('legacy', 'catalog', 'big-five', 'career', 'logic', 'memory', 'pair', 'decision')
image_manifest = {record['file']:record for record in
    map(json.loads, (root / 'screenshot-manifest.jsonl').read_text().splitlines())}

def records(name):
    return [json.loads(line) for line in (root / name).read_text().splitlines() if line.strip()]

def combined(proof_files):
    results = {}
    for filename in proof_files:
        for evidence in records(filename):
            if evidence.get('result') != 'pass':
                continue
            item = (evidence['profile'], evidence['key'])
            assert item not in results, item
            assert evidence['source'] == c5 and evidence['webkit'] == '26.0'
            events = evidence['features']
            expected_pointer = 'touch' if item[0] == 'touch' else 'mouse'
            assert events['pointers'].get(expected_pointer, 0) > 0
            if item[0] == 'touch':
                assert events['touches'] > 0
            assert evidence['fit']['width'] == evidence['fit']['scrollWidth'] == profiles[item[0]][0]
            item_image = root / 'screenshots' / '-'.join(item)
            item_image = item_image.with_suffix('.png')
            image_path = str(item_image.relative_to(root))
            image_record = image_manifest[image_path]
            if item_image.exists():
                png = item_image.read_bytes()
                assert png[:8] == b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',png[16:24]) == profiles[item[0]], item
                assert sha256(png).hexdigest() == image_record['sha256']
            assert (image_record['size']['width'],image_record['size']['height']) == profiles[item[0]]
            results[item] = {**evidence, 'evidenceFile': filename, 'screenshot':image_path, 'pngSha256':image_record['sha256']}
    assert set(results) == {(profile, key) for profile in profiles for key in keys}
    return [results[(profile, key)] for profile in profiles for key in keys]

functional = combined(['exact-smoke-clean.jsonl'])
focus = [row for row in records('focus-webkit.jsonl') if row.get('result') == 'pass']
assert len(focus) == 6 and all(row['source'] == fc8 and row['engine'] == 'WebKit' for row in focus)
assert {(row['test'], row['profile']) for row in focus} == {(test, profile)
    for test in ('big-five', 'career-interests') for profile in ('desktop', 'css-zoom', 'css-zoom-forced-colors')}
assert sum(row['css']['zoom'] == '2' for row in focus) == 4
assert sum(row['css']['forcedColorsActive'] for row in focus) == 2
assert all(row['links'] == {'big-five': 4, 'career-interests': 2}[row['test']] and row['escapedToDirectory'] for row in focus)

proof = {
    'engine':'WebKit', 'browserVersion':'26.0', 'browserRevision':'2215',
    'playwrightVersion':'1.56.1', 'platform':'Debian 13.7 x86_64', 'safariOrRealDevice':False,
    'functional': {'sha':c5, 'passed':len(functional), 'cases':functional},
    'researchSourceFocus': {'sha':fc8, 'passed':len(focus), 'cases':focus},
    'qualification': 'Representative local browser cases. CSS zoom and forced-colors use browser emulation.'
}
print(json.dumps(proof, ensure_ascii=False, indent=2))
