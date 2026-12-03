/** Four original, untimed proof comparisons. Coordinates are row-major and identical on both prints. */
export const observationPositions = [
  { suffix: 'A', label: '左上' },
  { suffix: 'B', label: '右上' },
  { suffix: 'C', label: '左下' },
  { suffix: 'D', label: '右下' },
];

const round = (id, target, before, after) => ({
  id,
  category: 'comparison',
  question: '哪一个位置的印记变了？',
  visual: { kind: 'observation-pair', before, after },
  options: observationPositions.map(({ suffix, label }) => ({ id: `${id}-${suffix}`, text: `${suffix} · ${label}` })),
  correctOptionId: `${id}-${target}`,
});

const mark = (ink, shape, fill = 'solid') => ({ ink, shape, fill });

export const observationTest = {
  id: 'observation-challenge',
  name: '印样里，哪一格变了？',
  summary: '把两张印样并排核对，每回合找出唯一变动的位置。',
  purpose: '同一张小印样印了两次。放在一起看，复印样有一格和原印样不同。',
  limitations: '结果只记录这四张复印样里找对了几处，无法判断智力或注意力水平。',
  mode: 'correctness',
  versions: {
    content: 'observation-challenge-rc20-r02-content-v1',
    scoring: 'observation-challenge-rc20-r02-scoring-v1',
    report: 'observation-challenge-rc20-r02-report-v1',
  },
  categories: [{ id: 'comparison', name: '印样核对' }],
  questions: [
    round('OBS-01', 'B', [
      mark('blue', 'circle'), mark('rust', 'square', 'outline'), mark('ochre', 'diamond', 'outline'), mark('blue', 'arrow-up'),
    ], [
      mark('blue', 'circle'), mark('rust', 'square'), mark('ochre', 'diamond', 'outline'), mark('blue', 'arrow-up'),
    ]),
    round('OBS-02', 'C', [
      mark('ochre', 'diamond'), mark('blue', 'circle', 'outline'), mark('rust', 'arrow-up'), mark('ochre', 'square'),
    ], [
      mark('ochre', 'diamond'), mark('blue', 'circle', 'outline'), mark('rust', 'arrow-right'), mark('ochre', 'square'),
    ]),
    round('OBS-03', 'A', [
      mark('blue', 'circle'), mark('ochre', 'diamond', 'outline'), mark('rust', 'square'), mark('rust', 'arrow-right'),
    ], [
      mark('blue', 'square'), mark('ochre', 'diamond', 'outline'), mark('rust', 'square'), mark('rust', 'arrow-right'),
    ]),
    round('OBS-04', 'D', [
      mark('rust', 'square', 'outline'), mark('blue', 'arrow-up'), mark('rust', 'circle'), mark('ochre', 'diamond'),
    ], [
      mark('rust', 'square', 'outline'), mark('blue', 'arrow-up'), mark('rust', 'circle'), mark('blue', 'diamond'),
    ]),
  ],
};
