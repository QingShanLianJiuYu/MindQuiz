import assert from 'node:assert/strict';
import test from 'node:test';
import { createMemoryContinuation, memoryContinuationPolicy } from '../../js/productMemoryContinuation.js';
import { createMemoryAttempt, getMemoryReport, reduceMemoryAttempt } from '../../js/productMemory.js';

const fixtures = [
  [0, ['938', '812', '8276', '78596', '11795'], ['927', '379', '9784', '48219', '84225']],
  [1, ['859', '134', '9436', '96321', '49133'], ['917', '213', '5168', '56742', '51182']],
  [0xDEADBEEF, ['583', '632', '2749', '56248', '16224'], ['163', '256', '8216', '84315', '16778']],
  [0xFFFFFFFF, ['687', '435', '9176', '42617', '24799'], ['379', '438', '6549', '68194', '92215']],
];
const authored = '649 397 5817 75213 86624 274 918 5362 94175 72258 853 261 3479 68425 19553 491 638 2517 83642 77496'.split(' ');
const targets = pack => pack.test.rounds.map(({ sequence }) => sequence.join(''));

test('unsigned seeds reproduce pinned packs and reject invalid input', () => {
  assert.deepEqual(memoryContinuationPolicy, {
    seedMax: 4294967295, groupLimit: 12, digits: [...'123456789'], roundLengths: [3, 3, 4, 5, 5], repeatedRound: 5,
    versions: {
      content: 'sequence-memory-rc20-generated-content-v1',
      scoring: 'sequence-memory-p03-r04-scoring-v1',
      report: 'sequence-memory-rc20-generated-report-v1',
    },
  });
  for (const [seed, first, second] of fixtures) {
    const session = createMemoryContinuation(seed);
    const firstPack = session.next();
    assert.deepEqual(targets(firstPack), first);
    assert.deepEqual(targets(session.next()), second);
    assert.deepEqual(targets(createMemoryContinuation(seed).next()), first);
    assert.deepEqual(targets(firstPack), first);
    assert.ok(Object.isFrozen(firstPack.test.rounds[0].sequence));
  }
  for (const value of [-1, 0x100000000, NaN, Infinity, 1.5, null, undefined, '1', {}]) {
    assert.equal(createMemoryContinuation(value), null);
  }
});

test('4096 sessions use all twelve groups without borrowing or repeating a target', () => {
  const ascending = '123456789';
  const descending = [...ascending].reverse().join('');
  const signatures = new Set();
  for (let seed = 0; seed < 4096; seed++) {
    const session = createMemoryContinuation(seed);
    const seen = new Set(authored);
    for (let group = 1; group <= 12; group++) {
      assert.equal(session.remaining, 13 - group);
      const pack = session.next();
      const id = 'SM-GENERATED-' + String(group).padStart(2, '0');
      assert.equal(pack.id, id);
      assert.deepEqual(pack.test.rounds.map(round => round.id), [1, 2, 3, 4, 5].map(i => id + '-0' + i));
      const sequences = targets(pack);
      if (group === 1) signatures.add(sequences.join('/'));
      assert.deepEqual(sequences.map(sequence => sequence.length), [3, 3, 4, 5, 5]);
      for (const [index, sequence] of sequences.entries()) {
        assert.match(sequence, /^[1-9]+$/);
        assert.equal(seen.has(sequence), false);
        assert.equal(ascending.includes(sequence) || descending.includes(sequence), false);
        assert.equal(new Set(sequence).size, index === 4 ? 4 : sequence.length);
        if (index === 4) assert.match(sequence, /([1-9])\1/);
        seen.add(sequence);
      }
    }
    assert.equal(session.remaining, 0);
    assert.equal(session.next(), null);
    assert.equal(session.next(), null);
  }
  assert.equal(signatures.size, 4096);
});

function complete(pack, answerKey) {
  let state = createMemoryAttempt(pack.test, 'independent-oracle');
  const dispatch = (type, tokenId) => {
    state = reduceMemoryAttempt(state, { type, tokenId, attemptId: state.attemptId, revision: state.revision });
  };
  for (const answer of answerKey) {
    dispatch('cover');
    for (const digit of answer) dispatch('choose', digit);
    dispatch('submit');
    dispatch('next');
  }
  return getMemoryReport(state);
}

test('generated material scores unmodified position and exact-round contracts', () => {
  const session = createMemoryContinuation(0);
  const first = session.next();
  const initial = fixtures[0][1];
  const report = complete(first, [...initial.slice(0, 4), '17195']);
  assert.equal(report.totalPositions, 20);
  assert.equal(report.totalRounds, 5);
  assert.equal(report.correctPositions, 18);
  assert.equal(report.exactRounds, 4);
  assert.deepEqual(report.rounds.at(-1).positions.map(p => [p.expectedTokenId, p.selectedTokenId, p.isCorrect]), [
    ['1', '1', true], ['1', '7', false], ['7', '1', false], ['9', '9', true], ['5', '5', true],
  ]);
  assert.deepEqual(report.version, {
    content: 'sequence-memory-rc20-generated-content-v1',
    scoring: 'sequence-memory-p03-r04-scoring-v1',
    report: 'sequence-memory-rc20-generated-report-v1',
  });
  session.next();
  const replay = complete(first, initial);
  assert.equal(replay.correctPositions, 20);
  assert.equal(replay.exactRounds, 5);
});
