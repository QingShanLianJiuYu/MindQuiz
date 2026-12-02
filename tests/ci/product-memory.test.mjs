import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createMemoryAttempt, getMemoryReport, reduceMemoryAttempt } from '../../js/productMemory.js';
import { memoryTest } from '../../js/productMemoryContent.js';
import { memoryPracticeMaterials } from '../../js/productMemoryMaterials.js';

const materialKeyFile = new URL('../../docs/evidence/rc12/memory-materials/answer-key.json', import.meta.url);
const { sets: materialKeys } = JSON.parse(await readFile(materialKeyFile, 'utf8'));
const definitions = [{ id: 'SM-ORIGINAL', test: memoryTest }, ...memoryPracticeMaterials];

const fixture = {
  id: 'recall-fixture',
  mode: 'memory',
  repeatPolicy: 'allow',
  versions: { content: 'recall-c1', scoring: 'recall-s2', report: 'recall-r3' },
  tokens: [{ id: '3' }, { id: '8' }, { id: '2' }],
  rounds: [
    { id: 'repeated-target', sequence: ['3', '3', '8'] },
    { id: 'second-round', sequence: ['8', '3'] },
  ],
};

function command(state, type, tokenId) {
  return { type, attemptId: state.attemptId, revision: state.revision, tokenId };
}

function act(state, type, tokenId) {
  return reduceMemoryAttempt(state, command(state, type, tokenId));
}

function confirm(state, sequence) {
  assert.equal(state.phase, 'study');
  state = act(state, 'cover');
  assert.equal(act(state, 'submit'), state);
  for (const tokenId of sequence) {
    const next = act(state, 'choose', tokenId);
    assert.notEqual(next, state, `accept ${tokenId}`);
    state = next;
  }
  state = act(state, 'submit');
  assert.equal(state.phase, 'feedback');
  return state;
}

test('creation exposes only public state with a monotonic revision and no unconfirmed report', () => {
  const state = createMemoryAttempt(fixture, 1);
  assert.deepEqual(state, { attemptId: 1, revision: 0, phase: 'study', roundIndex: 0, input: [], roundResults: [] });
  assert.equal(getMemoryReport(state), null);
  assert.equal(Object.isFrozen(state), true);
  assert.equal(Object.isFrozen(state.input), true);
  assert.equal(Object.isFrozen(state.roundResults), true);
  assert.equal(reduceMemoryAttempt(null, {}), null);
  assert.equal(reduceMemoryAttempt(state, null), state);
  const copiedFields = { ...state };
  assert.equal(reduceMemoryAttempt(copiedFields, command(state, 'cover')), copiedFields);
});

test('backgrounding study covers it until a current explicit resume; recall cannot reveal it', () => {
  const study = createMemoryAttempt(fixture, 'visible-attempt');
  const covered = act(study, 'hide');
  assert.deepEqual(covered, { ...study, phase: 'covered', revision: 1 });
  for (const type of ['hide', 'cover', 'choose', 'backspace', 'clear', 'submit', 'next']) {
    assert.equal(act(covered, type, '3'), covered);
  }
  assert.equal(reduceMemoryAttempt(covered, command(study, 'resume')), covered);
  const resumed = act(covered, 'resume');
  assert.deepEqual(resumed, { ...study, revision: 2 });
  const recall = act(resumed, 'cover');
  assert.equal(recall.phase, 'recall');
  for (const type of ['hide', 'resume', 'cover', 'next', 'unknown']) {
    assert.equal(act(recall, type), recall);
  }
  assert.equal(getMemoryReport(recall), null);
});

test('two current presses can enter the same digit; replayed or foreign presses cannot', () => {
  const started = createMemoryAttempt(fixture, 7);
  const cover = command(started, 'cover');
  const before = reduceMemoryAttempt(started, cover);
  assert.equal(reduceMemoryAttempt(before, cover), before);
  const firstPress = command(before, 'choose', '3');
  const first = reduceMemoryAttempt(before, firstPress);
  assert.deepEqual(first.input, ['3']);
  assert.equal(first.revision, 2);
  assert.equal(reduceMemoryAttempt(first, firstPress), first);
  const repeatedDigit = act(first, 'choose', '3');
  assert.deepEqual(repeatedDigit.input, ['3', '3']);
  assert.deepEqual(first.input, ['3']);
  assert.equal(repeatedDigit.revision, 3);
  const otherAttempt = act(createMemoryAttempt(fixture, 8), 'cover');
  assert.equal(reduceMemoryAttempt(otherAttempt, firstPress), otherAttempt);
  assert.equal(reduceMemoryAttempt(first, { ...command(first, 'choose', '3'), revision: 3 }), first);
  assert.equal(reduceMemoryAttempt(first, { type: 'choose', tokenId: '3', revision: 2 }), first);
});

test('invalid tokens, incomplete submission and input overflow leave recall unchanged', () => {
  const empty = act(createMemoryAttempt(fixture, 1), 'cover');
  assert.equal(act(empty, 'backspace'), empty);
  assert.equal(act(empty, 'clear'), empty);
  for (const tokenId of [undefined, null, 3, '', '0', '3 ', 'unknown', ['3']]) {
    assert.equal(act(empty, 'choose', tokenId), empty);
  }
  const one = act(empty, 'choose', '3');
  const two = act(one, 'choose', '3');
  assert.equal(act(one, 'submit'), one);
  assert.equal(act(two, 'submit'), two);
  assert.deepEqual(two.roundResults, []);
  const full = act(two, 'choose', '8');
  assert.equal(act(full, 'choose', '2'), full);
  assert.deepEqual(full.input, ['3', '3', '8']);
  assert.equal(getMemoryReport(full), null);
});

test('backspace and clear only edit before submit; each complete round is recorded once', () => {
  let state = act(createMemoryAttempt(fixture, 1), 'cover');
  state = act(act(act(state, 'choose', '3'), 'choose', '3'), 'choose', '2');
  const back = act(state, 'backspace');
  assert.deepEqual(back.input, ['3', '3']);
  const cleared = act(back, 'clear');
  assert.deepEqual(cleared.input, []);
  assert.deepEqual(state.input, ['3', '3', '2']);
  const fixed = act(back, 'choose', '8');
  const submit = command(fixed, 'submit');
  const finished = reduceMemoryAttempt(fixed, submit);
  assert.equal(finished.phase, 'feedback');
  assert.deepEqual(finished.input, []);
  assert.deepEqual(finished.roundResults, [{
    roundId: 'repeated-target', correctPositions: 3, totalPositions: 3, exactMatch: true,
    positions: [
      { expectedTokenId: '3', selectedTokenId: '3', isCorrect: true },
      { expectedTokenId: '3', selectedTokenId: '3', isCorrect: true },
      { expectedTokenId: '8', selectedTokenId: '8', isCorrect: true },
    ],
  }]);
  assert.equal(reduceMemoryAttempt(finished, submit), finished);
  for (const type of ['submit', 'hide', 'cover', 'choose', 'backspace', 'clear']) {
    assert.equal(act(finished, type, '3'), finished);
  }
  const next = act(finished, 'next');
  assert.equal(next.phase, 'study');
  assert.equal(next.roundIndex, 1);
  assert.deepEqual(next.input, []);
  assert.deepEqual(next.roundResults, finished.roundResults);
  assert.equal(act(next, 'next'), next);
});

test('scoring compares ordered positions even when the digit counts are equal', () => {
  const reordered = confirm(createMemoryAttempt(fixture, 1), '383');
  assert.deepEqual(reordered.roundResults[0], {
    roundId: 'repeated-target', correctPositions: 1, totalPositions: 3, exactMatch: false,
    positions: [
      { expectedTokenId: '3', selectedTokenId: '3', isCorrect: true },
      { expectedTokenId: '3', selectedTokenId: '8', isCorrect: false },
      { expectedTokenId: '8', selectedTokenId: '3', isCorrect: false },
    ],
  });
  assert.equal(getMemoryReport(reordered), null);
});

test('a guarded exit drops the attempt from every phase; a new attempt begins empty', () => {
  const study = createMemoryAttempt(fixture, 1);
  const covered = act(study, 'hide');
  const recall = act(study, 'cover');
  const firstFeedback = confirm(study, '338');
  const finalFeedback = confirm(act(firstFeedback, 'next'), '83');
  const summary = act(finalFeedback, 'next');
  for (const state of [study, covered, recall, firstFeedback, finalFeedback, summary]) {
    assert.equal(reduceMemoryAttempt(state, { ...command(state, 'exit'), attemptId: 2 }), state);
    assert.equal(act(state, 'exit'), null);
  }
  assert.equal(getMemoryReport(null), null);
  assert.deepEqual(createMemoryAttempt(fixture, 2), { ...study, attemptId: 2 });
});

test('malformed versions, token IDs, round IDs and target sequences cannot create an attempt', () => {
  const rounds = fixture.rounds;
  const sparse = [...rounds[0].sequence];
  delete sparse[0];
  const invalid = [
    null, undefined, {}, { ...fixture, mode: 'correctness' }, { ...fixture, id: ' ' },
    { ...fixture, repeatPolicy: undefined }, { ...fixture, repeatPolicy: 'none' }, { ...fixture, versions: null },
    { ...fixture, versions: { ...fixture.versions, report: 1 } },
    { ...fixture, tokens: [] }, { ...fixture, tokens: [null] }, { ...fixture, tokens: [{ id: 3 }] },
    { ...fixture, tokens: [...fixture.tokens, fixture.tokens[0]] }, { ...fixture, rounds: [] },
    { ...fixture, rounds: [null] }, { ...fixture, rounds: [rounds[0], rounds[0]] },
    { ...fixture, rounds: [{ ...rounds[0], id: '' }] }, { ...fixture, rounds: [{ ...rounds[0], sequence: [] }] },
    { ...fixture, rounds: [{ ...rounds[0], sequence: [3, 3, 8] }] },
    { ...fixture, rounds: [{ ...rounds[0], sequence: ['0'] }] },
    { ...fixture, rounds: [{ ...rounds[0], sequence: sparse }] },
  ];
  for (const candidate of invalid) assert.equal(createMemoryAttempt(candidate, 1), null);
  for (const attemptId of [null, undefined, '', ' ', 0, -1, 0.5, Number.MAX_SAFE_INTEGER + 1, {}]) {
    assert.equal(createMemoryAttempt(fixture, attemptId), null);
  }
});

test('an active attempt uses a stable snapshot of its original definition', () => {
  const editable = structuredClone(fixture);
  const study = createMemoryAttempt(editable, 'versioned');
  editable.id = 'other';
  editable.versions.report = 'other-report';
  editable.tokens[0].id = '9';
  editable.rounds[0].id = 'replacement';
  editable.rounds[0].sequence[0] = '9';
  const first = confirm(study, '338');
  assert.equal(first.roundResults[0].roundId, 'repeated-target');
  assert.equal(first.roundResults[0].exactMatch, true);
  const summary = act(confirm(act(first, 'next'), '83'), 'next');
  const report = getMemoryReport(summary);
  assert.equal(report.testId, 'recall-fixture');
  assert.deepEqual(report.version, fixture.versions);
  assert.equal(Object.isFrozen(report.rounds[0].positions[0]), true);
  report.version.report = 'changed copy';
  assert.equal(getMemoryReport(summary).version.report, 'recall-r3');
});

// Independent fixed targets and hand-compared position flags for the authored rounds.
const targets = ['649', '397', '5817', '75213', '86624'];
const roundIds = ['SMR-01', 'SMR-02', 'SMR-03', 'SMR-04', 'SMR-05'];
const vectors = [
  ['all positions correct', targets, ['111', '111', '1111', '11111', '11111'], [3, 3, 4, 5, 5], 20, 5],
  ['all positions wrong', ['111', '111', '2222', '88888', '11111'],
    ['000', '000', '0000', '00000', '00000'], [0, 0, 0, 0, 0], 0, 0],
  ['mixed order, partial positions and consecutive repeat', ['694', '397', '5816', '55555', '86624'],
    ['100', '111', '1110', '01000', '11111'], [1, 3, 3, 1, 5], 13, 2],
];

test('the authored candidate maps every stable digit ID and all 20 target positions', () => {
  assert.equal(memoryTest.id, 'sequence-memory');
  assert.equal(memoryTest.repeatPolicy, 'allow');
  assert.deepEqual(memoryTest.tokens.map(({ id, text }) => [id, text]), [...'123456789'].map(digit => [digit, digit]));
  assert.deepEqual(memoryTest.rounds.map(({ id, sequence }) => [id, sequence]),
    roundIds.map((id, index) => [id, [...targets[index]]]));
});

for (const [label, guesses, flags, counts, correctPositions, exactRounds] of vectors) {
  test(`complete five-round report: ${label}`, () => {
    let state = createMemoryAttempt(memoryTest, label);
    for (const guess of guesses) {
      const feedback = confirm(state, guess);
      assert.equal(getMemoryReport(feedback), null);
      state = act(feedback, 'next');
    }
    assert.equal(state.phase, 'summary');
    assert.equal(act(state, 'next'), state);
    assert.deepEqual(getMemoryReport(state), {
      kind: 'memory', testId: 'sequence-memory', version: memoryTest.versions,
      correctPositions, totalPositions: 20, exactRounds, totalRounds: 5,
      rounds: roundIds.map((id, index) => ({
        roundId: id, correctPositions: counts[index], totalPositions: targets[index].length,
        exactMatch: !flags[index].includes('0'),
        positions: [...targets[index]].map((expectedTokenId, position) => ({
          expectedTokenId, selectedTokenId: guesses[index][position], isCorrect: flags[index][position] === '1',
        })),
      })),
    });
  });
}


test('four material groups have independent key, unique versions and distinct fixed rounds', () => {
  assert.deepEqual(definitions.map(set => set.id), materialKeys.map(key => key.id));
  const contents = new Set();
  const sequences = new Set();
  for (const [index, set] of definitions.entries()) {
    const key = materialKeys[index];
    const { tokens, rounds, versions, id } = set.test;
    assert.equal(id, 'sequence-memory');
    assert.equal(versions.scoring, memoryTest.versions.scoring);
    assert.ok(!contents.has(versions.content));
    contents.add(versions.content);
    assert.deepEqual(tokens.map(token => token.id).join(''), '123456789');
    assert.deepEqual(rounds.map(round => round.id), key.roundIds);
    assert.deepEqual(rounds.map(round => round.sequence.length), [3, 3, 4, 5, 5]);
    assert.deepEqual(rounds.map(round => round.sequence.join('')), key.targets);
    for (const round of rounds) {
      const digits = round.sequence.join('');
      assert.match(digits, /^[1-9]{3,5}$/);
      assert.ok(!sequences.has(digits));
      sequences.add(digits);
      if (index > 0) {
        assert.ok(Object.isFrozen(set.test) && Object.isFrozen(round.sequence));
      }
    }
    assert.match(key.targets.at(-1), /(\d)\1/);
  }
  assert.equal(sequences.size, 20);
});

for (const [index, key] of materialKeys.entries()) {
  test(`independent positional and full-round outcomes, ${key.id}`, () => {
    const definition = definitions[index].test;
    let state = createMemoryAttempt(definition, 'rc12-' + key.id);
    for (const [roundIndex, answer] of key.answers.entries()) {
      const next = confirm(state, answer);
      const round = next.roundResults.at(-1);
      assert.equal(round.roundId, key.roundIds[roundIndex]);
      assert.equal(round.positions.map(position => position.expectedTokenId).join(''), key.targets[roundIndex]);
      assert.equal(round.correctPositions, key.positionCounts[roundIndex]);
      state = act(next, 'next');
    }
    const report = getMemoryReport(state);
    assert.equal(report.totalPositions, 20);
    assert.equal(report.totalRounds, 5);
    assert.equal(report.correctPositions, key.correctPositions);
    assert.equal(report.exactRounds, key.exactRounds);
    assert.deepEqual(report.version, definition.versions);
  });
}
