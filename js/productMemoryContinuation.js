import { memoryTest } from './productMemoryContent.js';
import { memoryPracticeMaterials } from './productMemoryMaterials.js';

export const memoryContinuationPolicy = Object.freeze({
  seedMax: 0xFFFFFFFF,
  groupLimit: 12,
  digits: Object.freeze(memoryTest.tokens.map(({ id }) => id)),
  roundLengths: Object.freeze([3, 3, 4, 5, 5]),
  repeatedRound: 5,
  versions: Object.freeze({
    content: 'sequence-memory-rc20-generated-content-v1',
    scoring: memoryTest.versions.scoring,
    report: 'sequence-memory-rc20-generated-report-v1',
  }),
});

const { seedMax, groupLimit, digits, roundLengths, repeatedRound, versions } = memoryContinuationPolicy;
const relatedTests = [memoryTest, ...memoryPracticeMaterials.map(({ test }) => test)];
const fixedTargets = relatedTests.flatMap(test => test.rounds.map(({ sequence }) => sequence.join('')));

function seededWords(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return (value ^ (value >>> 14)) >>> 0;
  };
}

function permutationCount(length) {
  let count = 1;
  for (let index = 0; index < length; index++) count *= digits.length - index;
  return count;
}

function targetAt(rank, distinct, duplicate) {
  const available = [...digits];
  const sequence = [];
  const repeatIndex = duplicate ? rank % distinct : -1;
  if (duplicate) rank = Math.floor(rank / distinct);
  for (let index = 0; index < distinct; index++) {
    const option = rank % available.length;
    rank = Math.floor(rank / available.length);
    const [digit] = available.splice(option, 1);
    sequence.push(digit);
    if (index === repeatIndex) sequence.push(digit);
  }
  return sequence;
}

function isStraight(sequence) {
  const direction = Number(sequence[1]) - Number(sequence[0]);
  return Math.abs(direction) === 1 && sequence.every((digit, index) =>
    Number(digit) === Number(sequence[0]) + direction * index);
}

function nextTarget(length, duplicate, word, seen) {
  const distinct = length - Number(duplicate);
  const poolSize = permutationCount(distinct) * (duplicate ? distinct : 1);
  const start = word % poolSize;
  for (let offset = 0; offset < poolSize; offset++) {
    const target = targetAt((start + offset) % poolSize, distinct, duplicate);
    const key = target.join('');
    if (seen.has(key) || isStraight(target)) continue;
    seen.add(key);
    return Object.freeze(target);
  }
  throw new Error('No unused sequence in the continuation pool.');
}

/** One local session. Generated rounds are immutable and never replace a replayed round. */
export function createMemoryContinuation(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > seedMax) return null;
  const seen = new Set(fixedTargets);
  const word = seededWords(seed);
  let issued = 0;
  return Object.freeze({
    get remaining() { return groupLimit - issued; },
    next() {
      if (issued === groupLimit) return null;
      const ordinal = ++issued;
      const id = 'SM-GENERATED-' + String(ordinal).padStart(2, '0');
      const generatedRounds = roundLengths.map((length, index) => Object.freeze({
        id: id + '-0' + (index + 1),
        sequence: nextTarget(length, index + 1 === repeatedRound, word(), seen),
      }));
      return Object.freeze({
        id, label: `生成第 ${ordinal} 组`,
        test: Object.freeze({
          ...memoryTest, rounds: Object.freeze(generatedRounds), versions,
        }),
      });
    },
  });
}
