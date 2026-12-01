import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlanSession, getPlanView, reducePlanSession } from '../../js/productPairPlan.js';
import { pairPlanningContent } from '../../js/productPairPlanContent.js';

const startedAt = 1_000;
const questionIds = ['DPA-01', 'DPA-02', 'DPA-03', 'DPA-04'];
// Independently selected vectors distinguish own offers from any general overlap.
// See docs/evidence/p03-r06/independent-pair-plan.json.
const first = ['DPA-01-edges', 'DPA-02-turns', 'DPA-03-park', 'DPA-04-keep'];
const second = ['DPA-01-pattern', 'DPA-02-turns', 'DPA-03-inspect', 'DPA-04-sort'];
const firstEdited = ['DPA-01-fan', 'DPA-02-turns', 'DPA-03-switch', 'DPA-04-pack'];
const deferred = questionIds.map(id => id + '-defer');
const sharedTopic = 'shared-DPA-02-turns';
const neutral = 'pair-plan-neutral';

function action(state, type, extra = {}) {
  return { type, attemptId: state.attemptId, revision: state.revision, seat: state.seat, ...extra };
}

function send(state, type, extra, now = startedAt) {
  return reducePlanSession(state, action(state, type, extra), now);
}

function start(id = 1) {
  return createPlanSession(pairPlanningContent, id, startedAt);
}

function view(state, now = startedAt) {
  return getPlanView(state, now);
}

function rawPrivateState(state) {
  const keys = Object.getOwnPropertySymbols(state);
  assert.equal(keys.length, 1);
  return state[keys[0]];
}

function enter(state, seat) {
  assert.equal(view(state).phase, 'handoff');
  assert.equal(view(state).handoffFor, 'consent');
  assert.equal(view(state).seat, seat);
  state = send(state, 'take-device');
  assert.equal(view(state).phase, 'consent');
  state = send(state, 'consent');
  assert.equal(view(state).phase, 'answer');
  assert.deepEqual(view(state).answers, []);
  return state;
}

function answerAll(state, choices) {
  for (const [index, optionId] of choices.entries()) {
    const answer = send(state, 'answer', { questionId: questionIds[index], optionId });
    assert.notEqual(answer, state);
    state = answer;
  }
  return state;
}

function lock(state, choices, optionId) {
  state = send(answerAll(state, choices), 'prepare-offer');
  assert.equal(view(state).phase, 'offer');
  state = send(state, 'lock', { optionId });
  assert.equal(view(state).phase, 'handoff');
  return state;
}

function atFirstPermission(firstAnswers, secondAnswers, firstOffer, secondOffer) {
  const secondHandoff = lock(enter(start(), 'first'), firstAnswers, firstOffer);
  const firstHandoff = lock(enter(secondHandoff, 'second'), secondAnswers, secondOffer);
  assert.equal(view(firstHandoff).handoffFor, 'confirm');
  const confirm = send(firstHandoff, 'take-device');
  assert.equal(view(confirm).phase, 'confirm');
  assert.equal(view(confirm).seat, 'first');
  return confirm;
}

function show(firstConfirm, allowFirst, allowSecond) {
  const handoff = send(firstConfirm, allowFirst ? 'ack-theme' : 'ack-neutral');
  assert.equal(view(handoff).phase, 'handoff');
  assert.equal(view(handoff).seat, 'second');
  assert.equal(view(handoff).handoffFor, 'confirm');
  assert.equal(Object.hasOwn(view(handoff), 'prompt'), false);
  const secondConfirm = send(handoff, 'take-device');
  assert.equal(view(secondConfirm).phase, 'confirm');
  assert.equal(Object.hasOwn(view(secondConfirm), 'prompt'), false);
  const shared = send(secondConfirm, allowSecond ? 'ack-theme' : 'ack-neutral');
  assert.equal(view(shared).phase, 'shared');
  assert.equal(view(shared).seat, null);
  return shared;
}

test('the actual four prompts have scoped option IDs, a defer each and unique reviewed prompt IDs', () => {
  assert.equal(pairPlanningContent.id, 'pair-planning');
  assert.equal(pairPlanningContent.mode, 'pair-plan');
  assert.deepEqual(pairPlanningContent.questions.map(question => question.id), questionIds);
  const publicIds = new Set([pairPlanningContent.neutralPrompt.id]);
  for (const question of pairPlanningContent.questions) {
    assert.equal(question.options.length, 4);
    assert.equal(question.options.filter(option => option.sharedPrompt === null).length, 1);
    assert.equal(question.options.find(option => option.sharedPrompt === null).id, question.id + '-defer');
    for (const option of question.options) {
      assert.ok(option.id.startsWith(question.id + '-'));
      if (!option.sharedPrompt) continue;
      assert.equal(option.sharedPrompt.id, 'shared-' + option.id);
      assert.equal(publicIds.has(option.sharedPrompt.id), false);
      publicIds.add(option.sharedPrompt.id);
    }
  }
  assert.equal(publicIds.size, 13);
});

test('own consent and handoff gates prevent either seat from seeing or manipulating the other draft', () => {
  const handoff = start();
  assert.deepEqual(view(null), { phase: 'intro' });
  assert.deepEqual(view(handoff), {
    attemptId: 1, revision: 0, phase: 'handoff', seat: 'first', expiresAt: 301_000, handoffFor: 'consent',
  });
  assert.equal(send(handoff, 'consent'), handoff);
  const consent = send(handoff, 'take-device');
  assert.equal(send(consent, 'answer', { questionId: questionIds[0], optionId: first[0] }), consent);
  assert.equal(send(consent, 'consent', { seat: 'second' }), consent);
  const ownDraft = answerAll(send(consent, 'consent'), first);
  assert.deepEqual(view(ownDraft).answers.map(row => row.optionId), first);
  assert.equal(view(ownDraft).complete, true);
  assert.equal(send(ownDraft, 'answer', { seat: 'second', questionId: questionIds[0], optionId: second[0] }), ownDraft);
  const ownOffer = send(ownDraft, 'prepare-offer');
  assert.deepEqual(view(ownOffer).offers.map(option => option.id), first);
  assert.ok(view(ownOffer).offers.every(option => Object.keys(option).sort().join(',') === 'id,text'));
  assert.equal(Object.hasOwn(view(ownOffer), 'answers'), false);
  const completed = send(ownOffer, 'lock', { optionId: first[1] });
  const closedDraft = rawPrivateState(completed);
  assert.deepEqual(closedDraft.draft, []);
  assert.equal(closedDraft.seats.first.offerId, first[1]);
  assert.equal(closedDraft.seats.second.ready, false);
  assert.ok(!JSON.stringify(view(completed)).includes('DPA-'));
  const secondState = enter(completed, 'second');
  assert.equal(view(secondState).complete, false);
  assert.deepEqual(view(secondState).answers, []);
});

test('incomplete answers, wrong-question choices, non-owned offers and a selected defer cannot become shared', () => {
  const draft = enter(start(), 'first');
  assert.equal(send(draft, 'answer', { questionId: questionIds[0], optionId: first[1] }), draft);
  assert.equal(send(draft, 'answer', { questionId: questionIds[0], optionId: 'unknown' }), draft);
  const partial = answerAll(draft, first.slice(0, -1));
  assert.equal(view(partial).complete, false);
  assert.equal(send(partial, 'prepare-offer'), partial);
  const complete = send(answerAll(draft, first), 'prepare-offer');
  for (const optionId of [second[0], 'DPA-02-separate', 'DPA-05-nope', undefined, 0]) {
    assert.equal(send(complete, 'lock', { optionId }), complete);
  }
  const everyDeferred = send(answerAll(draft, deferred), 'prepare-offer');
  assert.deepEqual(view(everyDeferred).offers, []);
  assert.equal(send(everyDeferred, 'lock', { optionId: deferred[0] }), everyDeferred);
  assert.equal(view(send(everyDeferred, 'lock', { optionId: null })).seat, 'second');
});

test('returning to edit replaces a selected option and cannot reuse its former offer', () => {
  const old = send(answerAll(enter(start(), 'first'), first), 'prepare-offer');
  const edit = send(old, 'edit');
  assert.equal(view(edit).complete, true);
  const substitute = { questionId: questionIds[0], optionId: firstEdited[0] };
  const updated = send(edit, 'answer', substitute);
  assert.equal(send(updated, 'answer', substitute), updated);
  assert.equal(view(updated).answers.length, 4);
  const offer = send(updated, 'prepare-offer');
  assert.equal(send(offer, 'lock', { optionId: first[0] }), offer);
  assert.equal(view(send(offer, 'lock', { optionId: firstEdited[0] })).phase, 'handoff');
});

test('replayed or wrong-seat actions cannot supply either consent or second release permission', () => {
  const initial = start();
  const take = action(initial, 'take-device');
  const consent = reducePlanSession(initial, take, startedAt);
  assert.equal(reducePlanSession(consent, take, startedAt), consent);
  const otherAttempt = start('other');
  assert.equal(reducePlanSession(otherAttempt, take, startedAt), otherAttempt);
  const firstPermission = atFirstPermission(first, second, first[1], second[1]);
  const stampedAck = action(firstPermission, 'ack-theme');
  const handoff = reducePlanSession(firstPermission, stampedAck, startedAt);
  assert.equal(reducePlanSession(handoff, stampedAck, startedAt), handoff);
  assert.equal(send(handoff, 'ack-theme'), handoff);
  const secondPermission = send(handoff, 'take-device');
  assert.equal(view(secondPermission).seat, 'second');
  assert.equal(reducePlanSession(secondPermission, stampedAck, startedAt), secondPermission);
  assert.equal(send(secondPermission, 'ack-theme', { seat: 'first' }), secondPermission);
  assert.equal(send(secondPermission, 'ack-theme', { attemptId: 'other' }), secondPermission);
  assert.equal(Object.hasOwn(view(secondPermission), 'prompt'), false);
  assert.equal(view(send(secondPermission, 'ack-theme')).prompt.id, sharedTopic);
});

const scenarios = [
  ['same offered option and two theme permissions', first, second, first[1], second[1], true, true, sharedTopic],
  ['irrelevant private edits', firstEdited, second, firstEdited[1], second[1], true, true, sharedTopic],
  ['different offers despite a common unoffered answer', first, second, first[0], second[0], true, true, neutral],
  ['one seat withholds an offer', first, second, null, second[1], true, true, neutral],
  ['completed deferrals and no offers', deferred, second, null, null, true, true, neutral],
  ['first seat permits only neutral', first, second, first[1], second[1], false, true, neutral],
  ['second seat permits only neutral', first, second, first[1], second[1], true, false, neutral],
];
for (const [label, a, b, aOffer, bOffer, allowA, allowB, promptId] of scenarios) {
  test(`fixed shared projection: ${label}`, () => {
    const permission = atFirstPermission(a, b, aOffer, bOffer);
    assert.ok(!JSON.stringify(view(permission)).includes('DPA-'));
    const final = show(permission, allowA, allowB);
    const actual = view(final);
    assert.deepEqual(Object.keys(actual).sort(), ['attemptId', 'expiresAt', 'phase', 'prompt', 'revision', 'seat']);
    assert.equal(actual.prompt.id, promptId);
    if (promptId === neutral) assert.deepEqual(actual.prompt, pairPlanningContent.neutralPrompt);
    else assert.equal(actual.prompt.text, '要不要先约好放一块就轮到另一人？一人试放时，另一人可以把找到的备选块放在旁边。');
    assert.deepEqual(rawPrivateState(final), { prompt: actual.prompt, lastActiveAt: startedAt });
    assert.equal(Object.isFrozen(rawPrivateState(final).prompt), true);
  });
}

test('clock boundary expires before a valid action and removes all current private state', () => {
  const only = answerAll(enter(start(), 'first'), first.slice(0, 1));
  assert.equal(view(only, 300_999).phase, 'answer');
  assert.equal(view(only, 300_999).expiresAt, 301_000);
  assert.deepEqual(view(only, 301_000), { phase: 'expired' });
  assert.equal(send(only, 'prepare-offer', {}, 300_999), only);
  assert.equal(reducePlanSession(only, { type: 'observe' }, 300_999), only);
  const expired = send(only, 'answer', { questionId: questionIds[1], optionId: first[1] }, 301_000);
  assert.deepEqual(view(expired, 301_000), { phase: 'expired' });
  assert.deepEqual(rawPrivateState(expired), {});
  assert.equal(send(expired, 'take-device', {}, 301_001), expired);
});

test('only successful activity renews the deadline; invalid and backwards clocks clear', () => {
  const handoff = start();
  const consent = send(handoff, 'take-device', {}, 300_999);
  assert.equal(view(consent, 300_999).expiresAt, 600_999);
  assert.equal(reducePlanSession(consent, { type: 'observe' }, 600_998), consent);
  assert.equal(send(consent, 'ack-theme', {}, 600_998), consent);
  assert.deepEqual(view(reducePlanSession(consent, { type: 'observe' }, 600_999), 600_999), { phase: 'expired' });
  for (const now of [999, undefined, NaN, Infinity, -1]) {
    const ended = reducePlanSession(handoff, { type: 'observe' }, now);
    assert.deepEqual(view(ended, now), { phase: 'expired' });
    assert.deepEqual(rawPrivateState(ended), {});
  }
});

test('withdrawal and interruption erase both seats and any released prompt', () => {
  const initial = start();
  const consent = send(initial, 'take-device');
  const draft = answerAll(send(consent, 'consent'), first);
  const offer = send(draft, 'prepare-offer');
  const confirm = atFirstPermission(first, second, first[1], second[1]);
  const shared = show(confirm, true, true);
  for (const state of [initial, consent, draft, offer, confirm, shared]) {
    assert.equal(send(state, 'withdraw', { revision: state.revision + 1 }), state);
    assert.equal(send(state, 'interrupt', { attemptId: 'old' }), state);
    for (const [type, expected] of [['withdraw', 'withdrawn'], ['exit', 'closed'], ['interrupt', 'closed']]) {
      const ended = send(state, type);
      assert.deepEqual(view(ended), { phase: expected });
      assert.deepEqual(rawPrivateState(ended), {});
    }
  }
  assert.deepEqual(view(shared, 301_000), { phase: 'expired' });
  assert.deepEqual(rawPrivateState(reducePlanSession(shared, { type: 'observe' }, 301_000)), {});
  assert.equal(view(start('new')).seat, 'first');
});

test('malformed or ambiguous definitions cannot start and later config edits cannot change an active session', () => {
  const definition = pairPlanningContent;
  const [item, ...remaining] = definition.questions;
  const [option, ...options] = item.options;
  const invalid = [
    null, {}, { ...definition, mode: 'scale' }, { ...definition, id: '' },
    { ...definition, neutralPrompt: { id: 'neutral', text: '' } },
    { ...definition, versions: { ...definition.versions, report: undefined } },
    { ...definition, questions: [item] },
    { ...definition, questions: [item, item, ...remaining.slice(1)] },
    { ...definition, questions: [{ ...item, options: [option, option, ...options.slice(1)] }, ...remaining] },
    { ...definition, questions: [{ ...item, options: [{ ...option, sharedPrompt: undefined }, ...options] }, ...remaining] },
    { ...definition, questions: [{ ...item, options: [{ ...option, sharedPrompt: definition.neutralPrompt }, ...options] }, ...remaining] },
  ];
  for (const candidate of invalid) assert.equal(createPlanSession(candidate, 1, startedAt), null);
  for (const id of ['', ' ', 0, -1, NaN, null, {}]) assert.equal(createPlanSession(definition, id, startedAt), null);
  assert.equal(createPlanSession(definition, 1, NaN), null);

  const editable = structuredClone(definition);
  const state = createPlanSession(editable, 5, startedAt);
  editable.questions[0].options[0].id = 'changed-id';
  editable.neutralPrompt.text = 'changed neutral text';
  const secondHandoff = lock(enter(state, 'first'), first, null);
  const firstHandoff = lock(enter(secondHandoff, 'second'), second, null);
  const shared = show(send(firstHandoff, 'take-device'), true, false);
  assert.deepEqual(view(shared).prompt, definition.neutralPrompt);
});
