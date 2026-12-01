import assert from 'node:assert/strict';
import test from 'node:test';
import { createQuizAttemptLifecycle } from '../../js/quizAttemptLifecycle.js';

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
