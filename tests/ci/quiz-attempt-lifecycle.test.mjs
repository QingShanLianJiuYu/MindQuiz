import assert from 'node:assert/strict';
import test from 'node:test';
import { createQuizAttemptLifecycle } from '../../js/quizAttemptLifecycle.js';
import { guardQuizAdvanceTap } from '../../js/quizModal.js';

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
    const current = { textContent: '1' };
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
