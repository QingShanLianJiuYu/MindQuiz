from collections import Counter
from hashlib import sha256
import json

factors = dict(zip(
    ['I','II','III','IV','V'],
    ['extraversion','agreeableness','conscientiousness','emotionalStability','intellectImagination'],
))
source=json.load(open('official-joined-key.json'))['sampleRows']
by_factor={factor:[row for row in source if row['factor']==factor] for factor in factors}
for factor, rows in by_factor.items():
    assert len(rows)==10
    assert len(set(row['en'] for row in rows))==10
    print(factor, [row['ordinal'] for row in rows], ''.join('+' if row['positive'] else '-' for row in rows),
          sha256('\n'.join(row['en'] for row in rows).encode('utf-8')).hexdigest())
raw_by_factor = dict(zip(factors, ['1523142453','5142351324','2153552431','5142251351','4225513234']))
fixed_scores = dict(zip(factors.values(), [22, 28, 29, 25, 33]))
ordinal_vector=[None] * 50
observed = {}
for factor in factors:
    points = []
    for row, value in zip(by_factor[factor], raw_by_factor[factor], strict=True):
        ordinal_vector[row['ordinal'] - 1] = value
        lookup = [1,2,3,4,5] if row['positive'] else [5,4,3,2,1]
        points.append(lookup[int(value)-1])
    observed[factors[factor]]=sum(points)
    print(factor, points, sum(points))
assert observed == fixed_scores
for value in [1,5]:
    print('raw', value, {factors[factor]:sum(([1,2,3,4,5] if row['positive'] else [5,4,3,2,1])[value-1]
                                                 for row in rows) for factor,rows in by_factor.items()})
fixtures={
    'reference': 'Joined official numbered and grouped 10-item keys with exact English row match',
    'rawByDimensionInAscendingOrdinal': {factors[factor]:raw_by_factor[factor] for factor in factors},
    'answers': ''.join(ordinal_vector),
    'expectedRaw': fixed_scores,
}
open('fixed-mixed.json','w').write(json.dumps(fixtures,indent=2)+'\n')
print(fixtures)
