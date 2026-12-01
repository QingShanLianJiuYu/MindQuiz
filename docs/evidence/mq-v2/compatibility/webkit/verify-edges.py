import json
from pathlib import Path

root = Path(__file__).resolve().parent
exact_before = 'c5fdc5a3a1dad511e5e3fdef5180641b196d1435'
exact_after = '602489d15127e38ce00400e3b47afb3d0daef26b'

def read(name):
    return [json.loads(line) for line in (root / name).read_text().splitlines() if line.strip()]

before = read('touch-edges-strict-before.jsonl')
after = read('touch-edges-strict-exact.jsonl')
assert all(row['source'] == exact_before for row in before)
assert all(row['source'] == exact_after and row['sourceMode'] == 'archive' and 'controllerOverlaySha256' not in row for row in after)
assert before[-1]['failures'] == 3 and after[-1]['failures'] == 0
passes = [r for r in after if r.get('result') == 'pass']
assert len(passes) == 8
rejected = [r for r in passes if r['item'] == 'pair-double-consent' and r['viewport']['width'] == 768]
assert len(rejected) == 2
for row in rejected:
    assert row['hitBetween']['option']
    assert row['clickDeltaMs'] <= 350 and row['checkedAfterSecond'] == [] and row['changes'] == []
    assert [click['detail'] for click in row['clicks']] == [1, 1]
    assert any(event['kind'] == 'click' and event['when'] == 'bubble' and event['prevented']
               and event.get('optionId') == row['hitBetween']['option'] for event in row['doubleTapEvents'])
    assert row['deliberateElapsedMs'] < 400 and len(row['deliberateChanges']) == 1
delayed = next(r for r in passes if r['item'] == 'pair-deliberate-same-location-after-delay')
assert delayed['deliberateDelayMs'] >= 400 and len(delayed['changes']) == 1
keyboard = [r for r in passes if r['item'] == 'pair-deliberate-keyboard-radio']
assert len(keyboard) == 2 and all(r['checked'] == [r['focusTarget']] for r in keyboard)
memory = [r for r in passes if r['item'] == 'memory-intentional-digit-repeat']
assert len(memory) == 2 and all(r['afterEach'] == ['1','11','111'] for r in memory)
print(json.dumps({
    'engine':'WebKit', 'version':'26.0', 'revision':'2215', 'linux':True,
    'before':{'sha':exact_before,'failures':before[-1]['failures']},
    'after':{'sha':exact_after,'passes':len(passes),'failures':after[-1]['failures']},
    'rapidOverlap': [{
        'viewport': row['viewport'], 'blockedOption': row['hitBetween']['option'],
        'blockedAfterMs': row['clickDeltaMs'],
        'distinctAcceptedAfterMs': row['deliberateElapsedMs'],
        'selected': row['deliberateChecked'],
    } for row in rejected],
    'samePointAfterDelayMs': delayed['deliberateDelayMs'],
    'keyboard': [r['viewport'] for r in keyboard],
    'memoryRepeats': [{'viewport':r['viewport'],'values':r['afterEach']} for r in memory],
}, indent=2))
