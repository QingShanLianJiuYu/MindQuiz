import json
import re
from hashlib import sha256
from math import prod
from pathlib import Path
from subprocess import check_output
from sys import argv

scratch = Path(__file__).resolve().parent
repository = Path(argv[1]) if len(argv) > 1 else Path.cwd()
report = json.loads((scratch / 'coverage.json').read_text())
trace = [json.loads(line) for line in (scratch / 'run.jsonl').read_text().splitlines()]
old_rows = json.loads((repository / 'docs/evidence/p03-r07/position-audit/position-audit.json').read_text())['tests']
independent_counts = {bank['id']: prod(len(item['options']) for item in bank['rows']) for bank in old_rows}
assert trace[0]['expectedBankCounts'] == independent_counts
assert report['expectedTotal'] == sum(independent_counts.values())
assert trace[-1]['event'] == 'complete'
assert trace[-1]['compared'] == sum(independent_counts.values())
assert report['coverage']['completedBanks'] == len(independent_counts) == 30
assert report['coverage']['compared'] == 1_943_817
assert report['coverage']['parityMismatches'] == report['coverage']['profileMismatches'] == 0
assert len(report['tests']) == len({bank['testId'] for bank in report['tests']}) == 30
for bank in report['tests']:
    assert bank['compared'] == bank['expected'] == independent_counts[bank['testId']]
    assert re.fullmatch('[a-f0-9]{64}', bank['beforeSha256']) and bank['beforeSha256'] == bank['afterSha256']
    assert bank['parityMismatches'] == bank['profileMismatches'] == 0
    assert bank['samples'] == []
    assert bank['distinctProfileStringsChecked'] > 0
    assert bank['representative']['currentProfile'].startswith('各项得分按本次所选答案的预设权重相加。')
    assert bank['representative']['expectedLeaders']
for path, values in report['sourceHashes'].items():
    for marker in ('before', 'after'):
        raw = check_output(['git', '-C', str(repository), 'show', f"{report[f'{marker}Commit']}:{path}"])
        assert sha256(raw).hexdigest() == values[marker]
print('Independent archived row-count, 30 bank checksums, fixture presence, log coverage and exact source digests verified.')
