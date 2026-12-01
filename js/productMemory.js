const definitionKey = Symbol('memoryDefinition');
const empty = Object.freeze([]);

function isIdentifier(value) {
  return typeof value === 'string' && value.length > 0 && value === value.trim();
}

function readDefinition(test) {
  const version = test?.versions;
  if (test?.mode !== 'memory' || test.repeatPolicy !== 'allow' || !isIdentifier(test.id) ||
      !['content', 'scoring', 'report'].every(key => isIdentifier(version?.[key])) ||
      !Array.isArray(test.tokens) || !test.tokens.length ||
      !Array.isArray(test.rounds) || !test.rounds.length) {
    return null;
  }

  const tokenIds = new Set();
  for (const token of test.tokens) {
    if (!isIdentifier(token?.id) || tokenIds.has(token.id)) return null;
    tokenIds.add(token.id);
  }

  const roundIds = new Set();
  const rounds = [];
  for (const round of test.rounds) {
    const { id, sequence } = round ?? {};
    if (!isIdentifier(id) || roundIds.has(id) || !Array.isArray(sequence) || !sequence.length) return null;
    const target = [...sequence];
    if (target.some(tokenId => !tokenIds.has(tokenId))) return null;
    roundIds.add(id);
    rounds.push(Object.freeze({ id, sequence: Object.freeze(target) }));
  }

  return Object.freeze({
    testId: test.id,
    version: Object.freeze({ content: version.content, scoring: version.scoring, report: version.report }),
    tokenIds: Object.freeze([...tokenIds]),
    rounds: Object.freeze(rounds),
  });
}

function withDefinition(state, definition) {
  return Object.freeze(Object.defineProperty(state, definitionKey, { value: definition }));
}

function update(state, changes) {
  return withDefinition({ ...state, ...changes, revision: state.revision + 1 }, state[definitionKey]);
}

function evaluateRound(round, input) {
  let correctPositions = 0;
  const positions = round.sequence.map((expectedTokenId, index) => {
    const selectedTokenId = input[index];
    const isCorrect = expectedTokenId === selectedTokenId;
    if (isCorrect) correctPositions++;
    return Object.freeze({ expectedTokenId, selectedTokenId, isCorrect });
  });
  return Object.freeze({
    roundId: round.id,
    positions: Object.freeze(positions),
    correctPositions,
    totalPositions: positions.length,
    exactMatch: correctPositions === positions.length,
  });
}

/** Start the first study phase over a snapshot of the versioned exercise. */
export function createMemoryAttempt(test, attemptId) {
  if (!isIdentifier(attemptId) && !(Number.isSafeInteger(attemptId) && attemptId > 0)) return null;
  const definition = readDefinition(test);
  if (!definition) return null;
  return withDefinition({ attemptId, revision: 0, phase: 'study', roundIndex: 0, input: empty, roundResults: empty }, definition);
}

/** Apply exactly one action for the current attempt and revision. Invalid actions are no-ops. */
export function reduceMemoryAttempt(state, action) {
  const definition = state?.[definitionKey];
  if (!definition || action?.attemptId !== state.attemptId || action.revision !== state.revision) return state;

  const round = definition.rounds[state.roundIndex];
  switch (action.type) {
    case 'cover':
      return state.phase === 'study' ? update(state, { phase: 'recall' }) : state;
    case 'hide':
      return state.phase === 'study' ? update(state, { phase: 'covered' }) : state;
    case 'resume':
      return state.phase === 'covered' ? update(state, { phase: 'study' }) : state;
    case 'choose':
      if (state.phase !== 'recall' || state.input.length >= round.sequence.length ||
          !definition.tokenIds.includes(action.tokenId)) return state;
      return update(state, { input: Object.freeze([...state.input, action.tokenId]) });
    case 'backspace':
      if (state.phase !== 'recall' || !state.input.length) return state;
      return update(state, { input: Object.freeze(state.input.slice(0, -1)) });
    case 'clear':
      if (state.phase !== 'recall' || !state.input.length) return state;
      return update(state, { input: empty });
    case 'submit':
      if (state.phase !== 'recall' || state.input.length !== round.sequence.length) return state;
      return update(state, {
        phase: 'feedback', input: empty,
        roundResults: Object.freeze([...state.roundResults, evaluateRound(round, state.input)]),
      });
    case 'next':
      if (state.phase !== 'feedback') return state;
      if (state.roundIndex === definition.rounds.length - 1) return update(state, { phase: 'summary' });
      return update(state, { phase: 'study', roundIndex: state.roundIndex + 1 });
    case 'exit':
      return null;
    default:
      return state;
  }
}

/** Report the full exercise only after its final feedback phase. */
export function getMemoryReport(state) {
  const definition = state?.[definitionKey];
  if (!definition || state.phase !== 'summary') return null;

  let correctPositions = 0;
  let totalPositions = 0;
  let exactRounds = 0;
  for (const round of state.roundResults) {
    correctPositions += round.correctPositions;
    totalPositions += round.totalPositions;
    if (round.exactMatch) exactRounds++;
  }
  return {
    kind: 'memory', testId: definition.testId, version: { ...definition.version },
    correctPositions, totalPositions, exactRounds, totalRounds: state.roundResults.length,
    rounds: state.roundResults,
  };
}
