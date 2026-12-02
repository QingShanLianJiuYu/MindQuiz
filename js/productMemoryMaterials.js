import { memoryTest } from './productMemoryContent.js';

// Original ordered-recall material. Each set is distinct from the base set and
// has a stable version. Matching lengths and repeats do not equate difficulty.
const definitions = [
  ['SM-NEW-01', '新材料第 1 组', ['274', '918', '5362', '94175', '72258']],
  ['SM-NEW-02', '新材料第 2 组', ['853', '261', '3479', '68425', '19553']],
  ['SM-NEW-03', '新材料第 3 组', ['491', '638', '2517', '83642', '77496']],
];

export const memoryPracticeMaterials = Object.freeze(definitions.map(([id, label, sequences]) => Object.freeze({
  id,
  label,
  test: Object.freeze({
    ...memoryTest,
    rounds: Object.freeze(sequences.map((sequence, index) => Object.freeze({
      id: `${id}-0${index + 1}`,
      sequence: Object.freeze([...sequence]),
    }))),
    versions: Object.freeze({
      content: `sequence-memory-rc12-${id.toLowerCase()}-content-v1`,
      scoring: memoryTest.versions.scoring,
      report: 'sequence-memory-rc12-new-material-report-v1',
    }),
  }),
})));
