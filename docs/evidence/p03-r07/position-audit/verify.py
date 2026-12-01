import json
import sys
from collections import Counter, defaultdict
from fractions import Fraction
from hashlib import sha256
from pathlib import Path
from subprocess import check_output

root = Path(__file__).resolve().parent
repository = sys.argv[1] if len(sys.argv) > 1 else '.'
evidence = Path(sys.argv[2]) if len(sys.argv) > 2 else root / 'position-audit.json'
record = json.loads(evidence.read_text())
for source in record['sources']:
    content = check_output(['git', '-C', repository, 'show', f"{record['commit']}:{source['path']}"])
    assert sha256(content).hexdigest() == source['sha256']


def repeat_counts(patterns, evidence):
    counter = Counter(patterns)
    repeats = defaultdict(list)
    for index, pattern in enumerate(patterns, 1):
        repeats[pattern].append(index)
    assert evidence['distinct'] == len(counter)
    assert evidence['largestGroup'] == max(counter.values())
    assert sorted(evidence['repeatedGroups']) == sorted(indices for indices in repeats.values() if len(indices) > 1)


summary = Counter()
shape_groups = defaultdict(list)
full_repeated_groups = defaultdict(list)
breakdown = Counter()
fixed_indicators = []
strict_indicators = []
tie_locations = []
fixed_ties = []
for quiz in record['tests']:
    keys = quiz['resultKeys']
    rows = quiz['rows']
    row_count = len(rows)
    summary['tests'] += 1
    summary['questionRows'] += row_count
    options_by_slot = defaultdict(list)
    local_ties, local_zeros, letter_exceptions = [], [], []
    numeric_patterns, direction_patterns = [], []
    for row_index, row in enumerate(rows, 1):
        assert row['number'] == row_index
        breakdown[len(row['options'])] += 1
        arr, targets = [], []
        for slot, item in enumerate(row['options'], 1):
            values = item['weights']
            by_rank = sorted(values, reverse=True)
            maximum = by_rank[0]
            assert item['slot'] == slot
            assert item['highestWeight'] == maximum
            top = tuple(key for (key, weight) in zip(keys, values) if maximum and weight == maximum)
            assert item['highestKeys'] == list(top)
            if item['letter'] != chr(64 + slot):
                letter_exceptions.append(dict(row=row_index, slot=slot, letter=item['letter']))
            position = dict(row=row_index, slot=slot, letter=item['letter'])
            if len(top) > 1:
                local_ties.append(dict(**position, highestWeight=maximum, highestKeys=list(top)))
                tie_locations.append((quiz['id'], row_index, item['letter']))
            if not top:
                local_zeros.append(position)
            summary['optionCount'] += 1
            summary['uniquePositiveHighestOptions'] += len(top) == 1
            options_by_slot[slot].append((values, top, item['letter']))
            arr.append(tuple(values))
            targets.append(top)
        numeric_patterns.append(tuple(arr))
        direction_patterns.append(tuple(targets))
    assert letter_exceptions == quiz['letterExceptions']
    assert local_ties == quiz['tiedOptions']
    assert local_zeros == quiz['zeroOptions']
    assert quiz['optionCount'] == sum(len(row['options']) for row in rows)
    assert quiz['rowCount'] == row_count
    summary['letterExceptions'] += len(letter_exceptions)
    summary['tiedPositiveHighestOptions'] += len(local_ties)
    summary['questionRowsWithAnyTiedOption'] += len({item['row'] for item in local_ties})
    summary['testsWithAnyTiedOption'] += bool(local_ties)
    summary['zeroHighestOptions'] += len(local_zeros)
    repeat_counts(numeric_patterns, quiz['exact'])
    repeat_counts(direction_patterns, quiz['directions'])
    exact_hist = Counter(numeric_patterns)
    distinct_exact, distinct_direction = len(exact_hist), len(set(direction_patterns))
    summary['testsExactSameMatrixEveryQuestion'] += distinct_exact == 1
    summary['testsExactRepeatAny'] += distinct_exact < row_count
    summary['testsSameDirectionEveryQuestion'] += distinct_direction == 1
    summary['testsDirectionRepeatAny'] += distinct_direction < row_count
    summary['exactRepeatRedundantRows'] += row_count - distinct_exact
    summary['exactRepeatParticipatingRows'] += sum(count for count in exact_hist.values() if count > 1)
    summary['directionRepeatRedundantRows'] += row_count - distinct_direction
    shape_groups[tuple(numeric_patterns)].append(quiz['id'])
    if distinct_exact == 1:
        full_repeated_groups[numeric_patterns[0]].append(quiz['id'])

    strict_count = near_count = 0
    for placement in quiz['slots']:
        options = options_by_slot[placement['slot']]
        data, top_sets, letters = zip(*options)
        strict_frequency = Counter(top[0] for top in top_sets if len(top) == 1)
        all_frequency = Counter(key for top in top_sets for key in top)
        max_hits = max(strict_frequency.values(), default=0)
        mode = [key for key in keys if max_hits and strict_frequency[key] == max_hits]
        complete = len(options) == row_count
        strict = complete and max_hits == row_count
        near = complete and Fraction(4, 5) <= Fraction(max_hits, row_count) < 1
        assert placement['availableInEveryQuestion'] == complete
        assert placement['letters'] == list(dict.fromkeys(letters))
        assert placement['availableRows'] == len(options)
        assert placement['uniqueHits'] == {key: strict_frequency[key] for key in keys}
        assert placement['anyHits'] == {key: all_frequency[key] for key in keys}
        assert placement['highestFrequency'] == max_hits
        assert placement['uniqueModalKeys'] == mode
        assert placement['strictFixed'] == strict
        assert placement['nearFixed'] == near
        strict_count += strict
        near_count += near
        path = placement['fixedPath']
        if not complete:
            assert path is None
            continue
        scores = list(map(sum, zip(*data)))
        by_rank = sorted(scores, reverse=True)
        winners = [key for key, value in zip(keys, scores) if value == by_rank[0]]
        assert path['rawTotals'] == scores
        assert path['winnerKeys'] == winners
        assert path['firstReportedKey'] == winners[0]
        assert path['topScore'] == by_rank[0]
        assert path['runnerGap'] == by_rank[0] - by_rank[1]
        assert path['weightSum'] == sum(scores)
        if len(winners) > 1:
            fixed_ties.append((quiz['id'], letters[0], winners))
        fixed_indicators.append(path['legacyMatchPercent'])
        if strict:
            strict_indicators.append(path['legacyMatchPercent'])
        summary['completeFixedPaths'] += 1
        summary['uniqueWinFixedPaths'] += len(winners) == 1
        summary['tiedWinFixedPaths'] += len(winners) > 1
    summary['slotsStrictFixedDirection'] += strict_count
    summary['slotsNearFixedDirectionExclusive'] += near_count
    summary['testsAnyStrictFixedDirection'] += strict_count > 0
    summary['testsEverySlotStrictFixedDirection'] += strict_count == len(quiz['slots'])
    summary['testsAnyNearFixedExclusive'] += near_count > 0

for key, value in summary.items():
    assert record['totals'][key] == value, (key, value)
assert record['totals']['rowsByOptionCount'] == {str(key): value for key, value in breakdown.items()}
assert record['totals']['fixedPathLegacyIndicatorRange'] == [min(fixed_indicators), max(fixed_indicators)]
assert record['totals']['strictFixedDirectionLegacyIndicatorRange'] == [min(strict_indicators), max(strict_indicators)]
assert record['totals']['fixedPathsLegacyIndicatorAtLeast80'] == sum(value >= 80 for value in fixed_indicators)
assert record['crossTestExactGroups'] == [ids for ids in shape_groups.values() if len(ids) > 1]
assert record['crossFullRepeatTemplates'] == [ids for ids in full_repeated_groups.values() if len(ids) > 1]
assert tie_locations == [('spirit-animal', 10, letter) for letter in 'ABCD'] + [('color-personality', 5, 'B')]
assert fixed_ties == [
    ('spirit-animal', 'C', ['dolphin', 'leopard']),
    ('enneagram-simple', 'C', ['type2', 'type6']),
    ('ghibli-character', 'D', ['totoro', 'san']),
    ('communication-style', 'D', ['direct', 'analytical']),
]
print('Independent arithmetic from the raw rows, fixture tie identities, aggregate fields and 3 Git snapshot hashes passed.')
