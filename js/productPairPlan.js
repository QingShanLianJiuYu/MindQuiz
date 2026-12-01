const detailsKey = Symbol('planSession');
const idleLimitMs = 300_000;
const empty = Object.freeze([]);
const emptySeat = Object.freeze({ consented: false, ready: false, offerId: null, permission: null });
const terminalPhases = new Set(['expired', 'withdrawn', 'closed']);

function isId(value) {
  return typeof value === 'string' && value.length > 0 && value === value.trim();
}

function validTime(nowMs) {
  return Number.isFinite(nowMs) && nowMs >= 0;
}

function readPrompt(prompt) {
  if (!isId(prompt?.id) || typeof prompt.text !== 'string' || !prompt.text.trim()) return null;
  return Object.freeze({ id: prompt.id, text: prompt.text });
}

function readDefinition(definition) {
  const neutralPrompt = readPrompt(definition?.neutralPrompt);
  if (definition?.mode !== 'pair-plan' || !isId(definition.id) || !neutralPrompt ||
      !['content', 'selection', 'report'].every(key => isId(definition.versions?.[key])) ||
      !Array.isArray(definition.questions) || definition.questions.length !== 4) return null;

  const questionIds = new Set();
  const optionIds = new Set();
  const promptIds = new Set([neutralPrompt.id]);
  const questions = [];
  for (const question of definition.questions) {
    if (!isId(question?.id) || questionIds.has(question.id) ||
        !Array.isArray(question.options) || question.options.length < 2) return null;
    questionIds.add(question.id);
    const options = [];
    for (const option of question.options) {
      if (!isId(option?.id) || optionIds.has(option.id) || typeof option.text !== 'string' || !option.text.trim()) return null;
      const sharedPrompt = option.sharedPrompt === null ? null : readPrompt(option.sharedPrompt);
      if (option.sharedPrompt !== null && (!sharedPrompt || promptIds.has(sharedPrompt.id))) return null;
      if (sharedPrompt) promptIds.add(sharedPrompt.id);
      optionIds.add(option.id);
      options.push(Object.freeze({ id: option.id, text: option.text, sharedPrompt }));
    }
    questions.push(Object.freeze({ id: question.id, options: Object.freeze(options) }));
  }
  return Object.freeze({ neutralPrompt, questions: Object.freeze(questions) });
}

function seal(view, details) {
  return Object.freeze(Object.defineProperty(view, detailsKey, { value: Object.freeze(details) }));
}

function update(state, nowMs, visible, changes = {}) {
  return seal({ ...state, ...visible, revision: state.revision + 1 }, {
    ...state[detailsKey], ...changes, lastActiveAt: nowMs,
  });
}

function finish(state, phase) {
  return seal({ attemptId: state.attemptId, revision: state.revision + 1, phase, seat: null }, {});
}

function expired(details, nowMs) {
  return !validTime(nowMs) || nowMs < details.lastActiveAt || nowMs - details.lastActiveAt >= idleLimitMs;
}

function findOption(details, selection) {
  return details.definition.questions.find(question => question.id === selection.questionId)
    ?.options.find(option => option.id === selection.optionId);
}

function withSeat(details, seat, changes) {
  return Object.freeze({ ...details.seats, [seat]: Object.freeze({ ...details.seats[seat], ...changes }) });
}

/** Start a new same-device handoff. The supplied clock has no side effects. */
export function createPlanSession(definition, attemptId, nowMs) {
  if ((!isId(attemptId) && !(Number.isSafeInteger(attemptId) && attemptId > 0)) || !validTime(nowMs)) return null;
  const config = readDefinition(definition);
  if (!config) return null;
  return seal({ attemptId, revision: 0, phase: 'handoff', seat: 'first' }, {
    definition: config, handoffFor: 'consent', lastActiveAt: nowMs,
    seats: Object.freeze({ first: emptySeat, second: emptySeat }), draft: empty,
  });
}

function acknowledge(state, details, type, nowMs) {
  const { first, second } = details.seats;
  if (state.phase !== 'confirm' || !first.consented || !second.consented || !first.ready || !second.ready) return state;

  const permission = type === 'ack-theme' ? 'theme' : 'neutral';
  if (state.seat === 'first') {
    if (first.permission) return state;
    return update(state, nowMs, { phase: 'handoff', seat: 'second' }, {
      seats: withSeat(details, 'first', { permission }), handoffFor: 'confirm',
    });
  }
  if (!first.permission || second.permission) return state;

  const { neutralPrompt, questions } = details.definition;
  let prompt = neutralPrompt;
  if (first.permission === 'theme' && permission === 'theme' && first.offerId !== null && first.offerId === second.offerId) {
    for (const question of questions) {
      const option = question.options.find(candidate => candidate.id === first.offerId);
      if (option) prompt = option.sharedPrompt;
    }
  }
  return seal({ attemptId: state.attemptId, revision: state.revision + 1, phase: 'shared', seat: null }, {
    prompt, lastActiveAt: nowMs,
  });
}

/** Reject stale/foreign actions; replace the whole session on expiration or withdrawal. */
export function reducePlanSession(state, action, nowMs) {
  const details = state?.[detailsKey];
  if (!details || terminalPhases.has(state.phase)) return state;
  if (expired(details, nowMs)) return finish(state, 'expired');
  if (!action || action.type === 'observe' || action.attemptId !== state.attemptId || action.revision !== state.revision) return state;

  if (action.type === 'withdraw') return finish(state, 'withdrawn');
  if (action.type === 'exit' || action.type === 'interrupt') return finish(state, 'closed');
  if (state.seat === null || action.seat !== state.seat) return state;

  switch (action.type) {
    case 'take-device':
      return state.phase === 'handoff' ? update(state, nowMs, { phase: details.handoffFor }) : state;
    case 'consent':
      if (state.phase !== 'consent') return state;
      return update(state, nowMs, { phase: 'answer' }, { seats: withSeat(details, state.seat, { consented: true }) });
    case 'answer': {
      if (state.phase !== 'answer' || !findOption(details, action)) return state;
      const previous = details.draft.find(selection => selection.questionId === action.questionId);
      if (previous?.optionId === action.optionId) return state;
      const selection = Object.freeze({ questionId: action.questionId, optionId: action.optionId });
      const draft = Object.freeze([...details.draft.filter(item => item.questionId !== action.questionId), selection]);
      return update(state, nowMs, {}, { draft });
    }
    case 'prepare-offer':
      return state.phase === 'answer' && details.draft.length === details.definition.questions.length
        ? update(state, nowMs, { phase: 'offer' }) : state;
    case 'edit':
      return state.phase === 'offer' ? update(state, nowMs, { phase: 'answer' }) : state;
    case 'lock': {
      if (state.phase !== 'offer') return state;
      const selection = details.draft.find(item => item.optionId === action.optionId);
      if (action.optionId !== null && (!selection || !findOption(details, selection).sharedPrompt)) return state;
      const firstFinishing = state.seat === 'first';
      return update(state, nowMs, { phase: 'handoff', seat: firstFinishing ? 'second' : 'first' }, {
        seats: withSeat(details, state.seat, { ready: true, offerId: action.optionId }),
        draft: empty, handoffFor: firstFinishing ? 'consent' : 'confirm',
      });
    }
    case 'ack-theme':
    case 'ack-neutral':
      return acknowledge(state, details, action.type, nowMs);
    default:
      return state;
  }
}

/** Expose only the current seat's draft or the single jointly allowed prompt. */
export function getPlanView(state, nowMs) {
  const details = state?.[detailsKey];
  if (!details) return { phase: 'intro' };
  if (terminalPhases.has(state.phase)) return { phase: state.phase };
  if (expired(details, nowMs)) return { phase: 'expired' };

  const view = { ...state, expiresAt: details.lastActiveAt + idleLimitMs };
  switch (state.phase) {
    case 'handoff':
      return { ...view, handoffFor: details.handoffFor };
    case 'answer':
      return { ...view, answers: details.draft, complete: details.draft.length === details.definition.questions.length };
    case 'offer': {
      const offers = [];
      for (const selection of details.draft) {
        const option = findOption(details, selection);
        if (option.sharedPrompt) offers.push({ id: option.id, text: option.text });
      }
      return { ...view, offers };
    }
    case 'shared':
      return { ...view, prompt: details.prompt };
    default:
      return view;
  }
}
