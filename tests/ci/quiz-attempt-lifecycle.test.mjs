import assert from 'node:assert/strict';
import test from 'node:test';
import { createQuizAttemptLifecycle } from '../../js/quizAttemptLifecycle.js';
import { guardQuizAdvanceTap, consumeRepeatedClear, trackConfirmationPresses } from '../../js/quizModal.js';

function captureTimers(mock) {
  const scheduled = [];
  const cleared = [];
  mock.method(globalThis, 'setTimeout', (callback, delay) => {
    scheduled.push({ callback, delay });
    return scheduled.length - 1;
  });
  mock.method(globalThis, 'clearTimeout', id => cleared.push(id));
  return { scheduled, cleared };
}

test('start keeps the supplied attempt identity and cancel invalidates it', () => {
  const lifecycle = createQuizAttemptLifecycle();
  const first = { id: 'same', authRevision: 3 };
  const second = { ...first };
  assert.equal(lifecycle.current, null);
  assert.equal(lifecycle.isCurrent(null), false);
  assert.equal(lifecycle.start(first), first);
  assert.equal(lifecycle.isCurrent(first), true);
  assert.equal(lifecycle.isCurrent(second), false);
  assert.equal(lifecycle.start(second), second);
  assert.equal(lifecycle.isCurrent(first), false);
  assert.equal(lifecycle.isCurrent(second), true);
  assert.equal(second.authRevision, 3);
  lifecycle.cancel();
  assert.equal(lifecycle.current, null);
  assert.equal(lifecycle.isCurrent(second), false);
});

test('a newer selection replaces the scheduled advance and only fires once', ({ mock }) => {
  const { scheduled, cleared } = captureTimers(mock);
  const lifecycle = createQuizAttemptLifecycle();
  const attempt = lifecycle.start({ id: 'test' });
  const order = [];
  lifecycle.scheduleAdvance(attempt, 600, () => order.push('first'));
  lifecycle.scheduleAdvance(attempt, 600, () => order.push('second'));
  assert.deepEqual(scheduled.map(timer => timer.delay), [600, 600]);
  assert.ok(cleared.includes(0), 'also works for a scheduler whose first timer handle is zero');
  scheduled[0].callback();
  scheduled[1].callback();
  scheduled[1].callback();
  assert.deepEqual(order, ['second']);
});

test('question redraw and cancel prevent callbacks even if an old delivery still arrives', ({ mock }) => {
  const { scheduled, cleared } = captureTimers(mock);
  const lifecycle = createQuizAttemptLifecycle();
  const attempt = lifecycle.start({ id: 'first' });
  const unexpected = () => assert.fail('invalidated timer fired');
  lifecycle.scheduleAdvance(attempt, 600, unexpected);
  lifecycle.invalidateAdvance();
  scheduled[0].callback();
  lifecycle.scheduleAdvance(attempt, 600, unexpected);
  lifecycle.cancel();
  scheduled[1].callback();
  assert.ok(cleared.includes(0) && cleared.includes(1));
});

test('a stale attempt cannot replace a new attempt timer', ({ mock }) => {
  const { scheduled } = captureTimers(mock);
  const lifecycle = createQuizAttemptLifecycle();
  const unexpected = () => assert.fail('prior attempt timer fired');
  const previous = lifecycle.start({ id: 'same' });
  lifecycle.scheduleAdvance(previous, 600, unexpected);
  const active = lifecycle.start({ id: 'same' });
  let advanced = false;
  lifecycle.scheduleAdvance(active, 600, () => { advanced = true; });
  lifecycle.scheduleAdvance(previous, 600, unexpected);
  assert.equal(scheduled.length, 2);
  scheduled[0].callback();
  scheduled[1].callback();
  assert.equal(advanced, true);
});

test('a rapid repeat on Next compares raw touch positions even when the click is relocated', () => {
  function blocked({ down = {}, click = {}, cancel = false, question = '2', first = 'next-question', second = 'select-option' } = {}) {
    const listeners = {};
    const current = { textContent: '1', focus() {} };
    guardQuizAdvanceTap({
      addEventListener(name, handler) { listeners[name] = handler; },
      querySelector() { return current; },
    });
    const touch = { isTrusted: true, pointerType: 'touch', pointerId: 4, clientX: 328.5, clientY: 596.25 };
    const target = action => ({ closest: () => ({ dataset: { action } }) });
    listeners.pointerdown(touch);
    listeners.click({ ...touch, target: target(first), clientX: 329, clientY: 596, timeStamp: 100 });
    current.textContent = question;
    listeners.pointerdown({ ...touch, pointerId: 5, ...down });
    if (cancel) listeners.pointercancel();
    let prevented = false, stopped = false;
    listeners.click({
      ...touch, pointerId: 5, target: target(second), clientX: 328, clientY: 587, timeStamp: 120,
      preventDefault() { prevented = true; },
      stopImmediatePropagation() { stopped = true; },
      ...click,
    });
    assert.equal(prevented, stopped);
    return prevented;
  }

  assert.equal(blocked(), true);
  for (const first of ['next-question', 'go-back']) {
    for (const second of ['select-option', first, 'candidate-draft', null]) {
      assert.equal(blocked({ first, second }), true);
      assert.equal(blocked({ first, second, question: '1' }), false);
      assert.equal(blocked({ first, second, click: { timeStamp: 451 } }), false);
    }
  }
  assert.equal(blocked({ first: 'select-option' }), false);
  assert.equal(blocked({ down: { clientY: 590.25 } }), true);
  assert.equal(blocked({ down: { clientY: 589.25 }, click: { clientY: 591 } }), false);
  assert.equal(blocked({ click: { timeStamp: 450 } }), true);
  assert.equal(blocked({ click: { timeStamp: 451 } }), false);
  assert.equal(blocked({ click: { pointerType: 'mouse', pointerId: 1, clientY: 596, detail: 1 } }), true);
  assert.equal(blocked({ click: { pointerType: '', pointerId: -1, clientX: 0, clientY: 0, detail: 0 } }), false);
  assert.equal(blocked({ down: { pointerType: 'mouse' } }), false);
  assert.equal(blocked({ question: '1' }), false);
  assert.equal(blocked({ cancel: true }), false);
  assert.equal(blocked({ click: { pointerId: 6 } }), false);
  assert.equal(blocked({ down: { isTrusted: false } }), false);
  assert.equal(blocked({ click: { isTrusted: false } }), false);
});

test('an external opener cannot deliver the repeat of its pointer gesture to a new introduction', () => {
  function repeat({ type = 'touch', action = 'restart-test', detail = 1, delay = 130,
    shift = 0, key = false, cancel = false, clicked = true, trusted = true, webkit = false, within = false, queued = false } = {}) {
    const inside = {}, outside = {};
    let focusedHeading = false;
    const heading = { focus: () => { focusedHeading = true; } };
    const origin = { closest: selector => selector === '.opener' ? origin : null };
    guardQuizAdvanceTap({
      ownerDocument: { addEventListener: (name, fn) => { outside[name] = fn; } },
      addEventListener: (name, fn) => { inside[name] = fn; },
      querySelector: selector => selector === '[data-quiz-heading]' ? heading : null,
    }, '.opener');
    const initial = { isTrusted: trusted, pointerType: type, pointerId: 5, clientX: 189, clientY: 191,
      target: origin, timeStamp: 100, detail: 1 };
    if (within) initial.target = { closest: () => ({ dataset: { action: 'open-recommend' } }) };
    const opener = within ? inside : outside;
    opener.pointerdown(initial);
    if (queued) outside.pointerdown({ ...initial, pointerId: 6, clientY: 191 + shift });
    if (cancel) opener.pointercancel(initial);
    const fallback = webkit ? { pointerType: 'mouse', pointerId: 1 } : {};
    if (clicked) opener.click({ ...initial, ...fallback, clientY: webkit || type === 'mouse' ? 191 : 200 });
    if (key) inside.keydown({ key: 'Tab' });
    const down = { ...initial, isTrusted: true, pointerId: 6, clientY: 191 + shift,
      target: { closest: selector => selector === '.opener' ? null : ({ dataset: { action } }) }, timeStamp: 100 + delay };
    if (!queued) inside.pointerdown(down);
    let stopped = false;
    const click = { ...down, ...fallback, detail, preventDefault() {}, stopImmediatePropagation() { stopped = true; } };
    if (queued) outside.click(click);
    inside.click(click);
    assert.equal(focusedHeading, stopped, 'a blocked click must not leave Enter on a destructive action');
    return stopped;
  }
  assert.ok(repeat());
  assert.ok(repeat({ queued: true }), 'second click retargeted from catalog to Clear');
  assert.equal(repeat({ queued: true, cancel: true }), false);
  assert.equal(repeat({ queued: true, shift: 7 }), false);
  assert.ok(repeat({ type: 'mouse', delay: 449, detail: 2 }));
  assert.ok(repeat({ webkit: true, delay: 308 }), 'touch presses followed by mouse clicks');
  assert.ok(repeat({ webkit: true, delay: 406 }), 'observed second touch reaching Clear');
  assert.ok(repeat({ delay: 500 }));
  assert.ok(repeat({ within: true, webkit: true }), 'recommendation and history buttons inside the panel');
  assert.ok(repeat({ within: true, type: 'mouse', delay: 440, detail: 2 }));
  for (const action of ['resume-test', 'start-test', 'restart-test']) assert.ok(repeat({ action, shift: 6 }));
  for (const options of [{ key: true }, { cancel: true }, { clicked: false }, { trusted: false },
    { shift: 7 }, { delay: 351, action: 'resume-test' }, { delay: 501 }, { type: 'mouse', detail: 0 }, { action: 'close-modal' }]) {
    assert.equal(repeat(options), false, JSON.stringify(options));
  }
});

test('a confirmation scrolled under an opening press distinguishes repeated taps from a separate choice', () => {
  const listeners = {};
  const read = trackConfirmationPresses({
    addEventListener(name, listener) { listeners[name] = listener; },
  });
  function activated(x, timeStamp, { type = 'touch', detail = 1, fallback = false, interrupt } = {}) {
    const down = { clientX: x, clientY: 350, pointerId: timeStamp, pointerType: type, isTrusted: true };
    listeners.pointerdown(down);
    if (interrupt) listeners[interrupt]();
    return read({ ...down, detail, timeStamp, ...(fallback
      ? { pointerType: 'mouse', pointerId: 1 }
      : { clientY: type === 'touch' ? 340 : 350 }) });
  }
  const opening = activated(80, 100);
  assert.ok(opening);
  assert.ok(consumeRepeatedClear({ ...opening }, activated(86, 600, { fallback: true })));
  assert.ok(consumeRepeatedClear({ ...opening }, activated(80, 760, { type: 'mouse', detail: 2 })));
  assert.equal(consumeRepeatedClear({ ...opening }, activated(80, 601)), false);
  assert.equal(consumeRepeatedClear({ ...opening }, activated(87, 220)), false);
  for (const interrupt of ['keydown', 'pointercancel']) {
    assert.equal(activated(80, 200, { interrupt }), undefined);
  }
  assert.equal(read({ isTrusted: true, detail: 0 }), undefined);
  assert.equal(consumeRepeatedClear(undefined, opening), false);
  assert.equal(consumeRepeatedClear(opening, undefined), false);
});

test('a third press extends the protected time at the original location without drifting', () => {
  const point = (timeStamp, clientX) => ({ timeStamp, clientX, clientY: 762, detail: 1 });
  const opening = point(4061, 131);
  assert.ok(consumeRepeatedClear(opening, point(4341, 137)));
  assert.ok(consumeRepeatedClear(opening, point(4809, 131)));
  assert.equal(consumeRepeatedClear(opening, point(4810, 138)), false);
  assert.equal(consumeRepeatedClear(opening, point(5310, 131)), false);
});

test('a second press after locating a suggestion cannot copy, save or move focus away from its text', () => {
  function repeat(action, { delay = 100, dx = 0, detail = 1, from = 'candidate-find-action' } = {}) {
    const handlers = {};
    const text = { focus() { focused = 'text'; } };
    const tools = { focus() { focused = 'tools'; } };
    let stopped = false, focused;
    const entry = { dataset: { resultKey: 'freedom' }, querySelector: () => text };
    guardQuizAdvanceTap({
      addEventListener(name, fn) { handlers[name] = fn; },
      querySelectorAll: () => [entry],
      querySelector: selector => selector.includes('.mq-report-tools .mq-actions button') ? tools : null,
    });
    function press(name, timeStamp, clientX, count) {
      const control = { dataset: { action: name, winnerKey: name === 'candidate-find-action' ? 'freedom' : undefined } };
      const event = { target: { closest: () => control }, clientX, clientY: 346, timeStamp, detail: count,
        isTrusted: true, pointerType: 'mouse', preventDefault() {}, stopImmediatePropagation() { stopped = true; } };
      handlers.pointerdown(event);
      handlers.click(event);
    }
    press(from, 100, 130, 1);
    press(action, 100 + delay, 130 + dx, detail);
    return { stopped, focused };
  }
  for (const action of ['candidate-copy-action', 'candidate-save', 'candidate-share', 'open-recommend']) {
    assert.deepEqual(repeat(action), { stopped: true, focused: 'text' }, action);
  }
  assert.equal(repeat('candidate-save', { delay: 490 }).stopped, true);
  assert.equal(repeat('candidate-copy-action', { dx: 7 }).stopped, false);
  assert.equal(repeat('candidate-copy-action', { delay: 600 }).stopped, false);
  assert.equal(repeat('candidate-save', { delay: 600, detail: 2 }).stopped, true);
  assert.equal(repeat('candidate-save', { from: 'candidate-report-actions' }).focused, 'tools');
});

test('question repeat time slides, radius stays anchored and only native mouse multi-clicks count', () => {
  function series(pointerType, presses) {
    const listeners = {};
    const question = { textContent: '1' };
    let focuses = 0;
    guardQuizAdvanceTap({
      addEventListener(name, handler) { listeners[name] = handler; },
      querySelector(selector) {
        if (selector === '[data-quiz-heading]') return { focus() { focuses++; } };
        return question;
      },
    });
    const result = [[0, 0, 1], ...presses].map(([timeStamp, clientX, detail], index) => {
      let blocked = false;
      const event = { timeStamp, clientX, clientY: 30, pointerType, pointerId: 1, detail,
        isTrusted: true, preventDefault() {}, stopImmediatePropagation() { blocked = true; },
        target: { closest: () => ({ dataset: { action: index ? 'select-option' : 'next-question' } }) } };
      listeners.pointerdown(event);
      listeners.click(event);
      question.textContent = '2';
      return blocked;
    });
    assert.equal(focuses, result.filter(Boolean).length);
    return result.slice(1);
  }
  assert.deepEqual(series('touch', [[200, 3, 1], [400, 6, 1], [600, 7, 1]]), [true, true, false]);
  assert.deepEqual(series('touch', [[350, 6, 1], [701, 6, 1]]), [true, false]);
  assert.deepEqual(series('mouse', [[400, 6, 2], [600, 0, 3]]), [true, true]);
  assert.deepEqual(series('mouse', [[100, 0, 1]]), [false]);
  assert.deepEqual(series('mouse', [[100, 7, 2]]), [false]);
});

test('queued touch clicks keep their own press through a redraw', () => {
  const listeners = {};
  const question = { textContent: '1' };
  let focused = false;
  guardQuizAdvanceTap({
    addEventListener(name, listener) { listeners[name] = listener; },
    querySelector(selector) {
      return selector === '[data-quiz-heading]' ? { focus() { focused = true; } } : question;
    },
  });
  const touch = pointerId => ({ pointerId, pointerType: 'touch', isTrusted: true,
    clientX: 60, clientY: 434, timeStamp: 100 + pointerId });
  for (const id of [2, 3, 4]) listeners.pointerdown(touch(id));
  listeners.pointercancel(touch(4));
  const click = (id, action) => {
    let stopped = false;
    listeners.click({ ...touch(id), target: { closest: () => ({ dataset: { action } }) },
      preventDefault() {}, stopImmediatePropagation() { stopped = true; } });
    return stopped;
  };
  assert.equal(click(2, 'next-question'), false);
  question.textContent = '2';
  assert.equal(click(3, 'select-option'), true);
  assert.ok(focused);
  assert.equal(click(4, 'select-option'), false);
});

test('confirmation presses pair once by ID and discard cancelled and keyboard-interrupted input', () => {
  const handlers = {};
  const read = trackConfirmationPresses({
    addEventListener(name, listener) { handlers[name] = listener; },
  });
  const touch = pointerId => ({ isTrusted: true, pointerId, clientX: 100 + pointerId, clientY: 20,
    pointerType: 'touch', detail: 1, timeStamp: 200 });
  for (const id of [2, 3, 4, 5]) handlers.pointerdown(touch(id));
  handlers.pointercancel(touch(4));
  assert.equal(read(touch(2))?.clientX, 102);
  assert.equal(read(touch(3))?.clientX, 103);
  assert.equal(read(touch(3)), undefined);
  assert.equal(read(touch(4)), undefined);
  handlers.keydown();
  assert.equal(read(touch(5)), undefined);
});
