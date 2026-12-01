import assert from 'node:assert/strict';
import test from 'node:test';
import { animateMatchPercent } from '../../js/whimsy.js';

test('legacy percentage display increases to the actual result without overshooting', context => {
  const start = 1000;
  context.mock.method(performance, 'now', () => start);
  const frames = [];
  const original = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = callback => frames.push(callback);
  context.after(() => {
    if (original === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = original;
  });

  for (const target of [0, 45, 81, 98]) {
    const classes = new Set();
    let ringPercent = null;
    const ring = {
      classList: { add: value => classes.add(value), remove: value => classes.delete(value) },
      style: { setProperty: (_name, value) => { ringPercent = Number(value); } },
    };
    const label = { closest: () => ring, textContent: '' };
    animateMatchPercent(label, target, 1500);
    assert.ok(classes.has('counting'));
    assert.equal(ringPercent, 0);

    let previous = 0;
    for (let offset = -10; offset <= 1500; offset += 10) {
      assert.equal(frames.length, 1);
      frames.shift()(start + offset);
      assert.equal(label.textContent, `${ringPercent}%`);
      assert.ok(previous <= ringPercent && ringPercent <= target);
      previous = ringPercent;
    }

    assert.equal(label.textContent, `${target}%`);
    assert.equal(classes.has('counting'), false);
    assert.equal(frames.length, 0);
  }
});
